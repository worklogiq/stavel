import path from 'node:path';
import {
  Refused,
  digest,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import {
  decodeExecution,
  plain,
  safeId,
  sha256,
  validateExecution,
} from './execution-validation.service.js';
import { validateDependencies, validateManifest } from './manifest-validation.service.js';
import { readPacketGraph } from './packet-graph.service.js';
import { evidenceLocator, validateSourceReference } from './source-reference.service.js';
import { compareBytes, diagnosticSources, inventory } from './diagnostic-sources.service.js';
import type { PacketManifest, SliceExecution, SourceReference } from './lifecycle.types.js';
import type {
  PacketDiagnosticOptions,
  PacketDiagnostics,
  PacketStatus,
} from './packet-diagnostics.types.js';

function id(value: string) {
  if (value.length > 128) throw new Refused('identity too long');
  return safeId(value);
}

function location(value: string) {
  const name = relativeName(value);
  // Only the protocol's typed evidence fragment belongs in a diagnostic locator.
  // Reject query strings and other assignments before reading or echoing their values.
  const file = name.replace(/#stavel-evidence=[A-Za-z0-9][A-Za-z0-9_-]*$/, '');
  if (name.length > 1024 || /[\x00-\x1f?#=]|%(?:3f|3d|23)/i.test(file))
    throw new Refused('unsafe locator');
  return name;
}

function identifier(value: string) {
  return typeof value === 'string' &&
    /^[\w.-]+(?:\/[\w.-]+)?$/.test(value) &&
    value.length <= 128 &&
    !value.includes('..')
    ? value
    : '[redacted]';
}

/** Read-only comparison. Neither a complete graph nor a matching digest grants readiness. */
export function diagnoseExecutionPacket(
  root: string,
  manifestFile: string,
  options: PacketDiagnosticOptions = {},
): PacketDiagnostics {
  const limit = options.limit ?? 100;
  if (!Number.isInteger(limit) || limit < 1 || limit > 200)
    throw new Refused('diagnostic limit must be 1 through 200');
  const base = targetRoot(root);
  const sources = diagnosticSources(base);
  const { record, entries } = inventory();
  let packetId: string | null = null;
  let edges = 0;
  const all: string[] = [];
  const reverse = new Map<string, string[]>();
  const states = new Map<string, SliceExecution>();
  const invalid = (
    role: string,
    producer: string,
    status: PacketStatus = 'unsupported',
    locator = '[invalid]',
    scope: 'packet' | 'slice' = 'packet',
  ) => record({ producer, role, status, locator, scope, reference: 'boundary' });
  const guard = () => {
    if (++edges > 4096) throw new Refused('diagnostic edge limit');
  };
  function local(name: string, role: string) {
    const locator = location(name);
    if (!locator.startsWith(path.posix.dirname(manifestFile) + '/') || locator === manifestFile)
      throw new Refused('outside packet');
    const source = sources.file(locator);
    record({
      role,
      producer: packetId!,
      reference: 'file',
      locator,
      ...compareBytes(source, null),
    });
    return 'bytes' in source ? source.bytes : null;
  }

  function pin(
    producer: string,
    role: string,
    name: string,
    expected: string | null,
    ref?: SourceReference,
    versioned = false,
    scope: 'packet' | 'slice' = 'packet',
    consumer?: string,
  ) {
    guard();
    try {
      const locator = location(name);
      const edge = { producer, role, locator, scope, consumer };
      if (expected !== null && !sha256(expected)) throw new Refused('invalid digest');
      const loc = versioned ? evidenceLocator(locator) : { path: locator, section: undefined };
      if (ref) {
        validateSourceReference(ref);
        if (
          !versioned ||
          ref.path !== loc.path ||
          ref.sha256 !== expected ||
          (ref.kind === 'section' ? ref.section : undefined) !== loc.section
        )
          throw new Refused('pin and reference disagree');
      } else if (versioned && expected !== null) invalid(role, producer, 'unknown', locator, scope);
      const current = loc.section ? sources.section(loc.path, loc.section) : sources.file(loc.path);
      if (ref?.kind === 'git' || ref?.kind === 'object') {
        const history = ref.kind === 'git' ? sources.historical(ref) : sources.file(ref.object);
        const fallback = ref.kind === 'git' && 'status' in history && ref.fallback;
        const historical = fallback ? sources.file(fallback) : history;
        record({
          ...edge,
          reference: fallback ? 'git-fallback' : ref.kind,
          ...compareBytes(historical, expected),
        });
        if (ref.kind === 'git' && ref.fallback && !fallback)
          record({
            ...edge,
            reference: 'retained-fallback',
            ...compareBytes(sources.file(ref.fallback), expected),
          });
        record({ ...edge, reference: 'current', ...compareBytes(current, expected) });
      } else
        record({
          ...edge,
          reference: loc.section ? 'section' : 'file',
          ...compareBytes(current, expected),
        });
    } catch {
      invalid(role, producer, 'unsafe', undefined, scope);
    }
  }

  function proofs(producer: string, state: SliceExecution) {
    const complete = state.status === 'complete';
    const used = new Set<string>();
    function inspect(name: string, role: string, consumer?: string) {
      used.add(name);
      const expected = state.sourceHashes?.[name] ?? null;
      if (complete && !expected) invalid(role, producer, 'unknown', undefined, 'slice');
      pin(
        producer,
        role,
        name,
        expected,
        state.sourceReferences?.[name],
        state.schemaVersion === 2,
        'slice',
        consumer,
      );
    }
    for (const name of state.evidence) inspect(name, 'proof');
    for (const check of state.checks)
      if (check.state === 'passed') inspect(check.evidence, 'check', identifier(check.id));
    if (state.review?.state === 'passed') inspect(state.review.source, 'review');
    for (const name of [
      ...Object.keys(state.sourceHashes ?? {}),
      ...Object.keys(state.sourceReferences ?? {}),
    ])
      if (!used.has(name)) inspect(name, 'source');
  }

  function slice(
    producer: string,
    name: string,
    external?: PacketManifest['prerequisiteEvidence'][string],
  ) {
    guard();
    const role = external ? 'prerequisite' : 'slice';
    let locator = '[invalid]';
    try {
      locator = location(name);
      if (
        locator.startsWith(path.posix.dirname(manifestFile) + '/') === !!external ||
        locator === manifestFile
      )
        throw new Refused('invalid slice owner');
      if (
        external &&
        (!sha256(external.sha256) ||
          (external.scope !== undefined && external.scope !== 'execution-state'))
      )
        throw new Refused('invalid prerequisite scope');
      const source = sources.file(locator);
      const edge = {
        producer,
        role,
        locator,
        scope: 'slice' as const,
        reference: external?.scope ?? 'file',
      };
      if (!external?.scope || 'status' in source)
        record({ ...edge, ...compareBytes(source, external?.sha256 ?? null) });
      if ('status' in source) return;
      const state = decodeExecution(source.bytes.toString('utf8'));
      const [packet, child] = external ? producer.split('/') : [packetId!, producer];
      // Validate the envelope first, then inspect each pin even if a sibling is malformed.
      validateExecution(
        { ...state, sourceReferences: undefined, sourceHashes: undefined },
        packet,
        child,
      );
      if (external?.scope) {
        const bytes = Buffer.from(jsonText(state));
        record({ ...edge, ...compareBytes({ bytes, hash: digest(bytes) }, external.sha256) });
      }
      try {
        validateExecution(state, packet, child);
      } catch {
        invalid(role, producer, 'unsupported', locator, 'slice');
      }
      states.set(producer, state);
      proofs(producer, state);
    } catch {
      invalid(role, producer, locator === '[invalid]' ? 'unsafe' : 'unsupported', locator, 'slice');
    }
  }

  function collect(manifest: PacketManifest) {
    const v2 = manifest.schemaVersion === 2;
    let plan: Buffer | null = null;
    try {
      if (manifest.plan) plan = local(manifest.plan, 'plan');
    } catch {
      invalid('plan', packetId!, 'unsafe');
    }
    if (v2) {
      if (Object.hasOwn(manifest, 'slices') || !plan) invalid('graph', packetId!);
      try {
        manifest.slices = plan ? readPacketGraph(plan.toString('utf8'), manifest.plan!) : [];
      } catch {
        invalid('graph', packetId!);
        manifest.slices = [];
      }
    }
    const graph =
      Array.isArray(manifest.slices) &&
      manifest.slices.length <= 512 &&
      manifest.slices.reduce(
        (sum, row) => sum + (Array.isArray(row?.dependencies) ? row.dependencies.length : 0),
        0,
      ) <= 4096
        ? manifest.slices
        : [];
    if (!graph.length) invalid('graph', packetId!);
    const designs = Array.isArray(manifest.designs) ? manifest.designs : [];
    if (
      designs.length > 4096 ||
      (manifest.stories?.length ?? 0) > 4096 ||
      Object.keys(manifest.prerequisiteEvidence ?? {}).length > 4096
    )
      throw new Refused('manifest inventory limit');
    try {
      if (graph.length) validateManifest(base, manifestFile, manifest);
    } catch (error) {
      const isCycle = (e: unknown) =>
        e instanceof Refused && e.message === 'execution dependency cycle';
      if (!isCycle(error)) invalid('manifest', packetId!, 'unsupported', manifestFile);
      // A bad source pin can mask an independent cycle in strict validation.
      try {
        validateDependencies(manifest, new Set(graph.map((row) => id(row.id))));
      } catch (graphError) {
        if (isCycle(graphError)) invalid('cycle', packetId!, 'unsupported', manifestFile);
      }
    }
    for (const source of designs) {
      const ref = source?.reference;
      const name =
        ref?.kind === 'section' ? source?.path + '#stavel-evidence=' + ref.section : source?.path;
      pin(packetId!, 'design', name, source?.sha256, ref, v2);
    }
    const review = manifest.review;
    if (review?.sha256)
      pin(packetId!, 'review', review.source, review.sha256, review.reference, v2);
    else invalid('exception', packetId!, 'unknown', '[external decision]');
    for (const [role, name] of [
      ['macro', manifest.macro],
      ...(Array.isArray(manifest.stories) ? manifest.stories.map((s) => ['story', s]) : []),
    ]) {
      guard();
      try {
        local(name, role);
      } catch {
        invalid(role, packetId!, 'unsafe');
      }
    }
    for (const row of graph) {
      guard();
      try {
        const key = id(row.id);
        if (all.includes(key)) throw new Refused('duplicate');
        all.push(key);
        slice(key, row.path);
        if (!Array.isArray(row.dependencies)) throw new Refused('dependencies');
        for (const dep of row.dependencies) {
          guard();
          if (typeof dep !== 'string' || dep.length > 257) throw new Refused('invalid dependency');
          reverse.set(dep, [...(reverse.get(dep) ?? []), key]);
        }
      } catch {
        invalid('graph', packetId!);
      }
    }
    if (plain(manifest.prerequisiteEvidence))
      for (const [key, item] of Object.entries(manifest.prerequisiteEvidence)) {
        guard();
        try {
          if (key.split('/').map(id).length !== 2) throw new Refused('invalid prerequisite');
          slice(key, item.path, item);
        } catch {
          invalid('prerequisite', packetId!);
        }
      }
    for (const [dependency, children] of reverse) {
      const state = states.get(dependency);
      for (const child of children) {
        const active = ['complete', 'in-progress'].includes(states.get(child)?.status ?? '');
        if (!state || (active && state.status !== 'complete'))
          invalid('dependency', child, 'unknown', identifier(dependency), 'slice');
      }
    }
  }

  try {
    manifestFile = location(manifestFile);
    const source = sources.file(manifestFile);
    if ('status' in source) invalid('manifest', 'packet', source.status, manifestFile);
    else {
      const manifest = JSON.parse(source.bytes.toString('utf8')) as PacketManifest;
      if (
        ![1, 2].includes(manifest.schemaVersion) ||
        !('/' + manifestFile).endsWith('/execution/' + id(manifest.id) + '/packet.manifest.json')
      )
        throw new Refused('invalid manifest identity');
      packetId = manifest.id;
      record({
        producer: packetId,
        role: 'manifest',
        reference: 'file',
        locator: manifestFile,
        ...compareBytes(source, null),
      });
      collect(manifest);
    }
  } catch {
    invalid('manifest', packetId ?? 'packet', edges > 4096 ? 'unsupported' : 'unsafe');
  }
  const kinds = ['governing', 'pack', 'policy', 'question'];
  for (const revision of options.revisions ?? []) {
    if (!packetId || !all.length || ++edges > 4096) {
      invalid('revision', packetId ?? 'packet', 'unknown');
      break;
    }
    const { kind, id: key, consumers = all, expected, observed } = revision;
    if (
      !kinds.includes(kind) ||
      identifier(key) !== key ||
      !Array.isArray(consumers) ||
      !consumers.length ||
      consumers.length > 512 ||
      consumers.some((s) => !all.includes(s)) ||
      ![expected, observed].every(
        (v) => v === null || (typeof v === 'string' && v.length > 0 && v.length <= 4096),
      )
    )
      throw new Refused('invalid diagnostic revision');
    const item = record({
      producer: packetId!,
      role: kind,
      locator: key,
      reference: 'revision',
      expected: expected === null ? null : digest(expected),
      observed: observed === null ? null : digest(observed),
      status: observed === null ? 'unknown' : expected === observed ? 'verified' : 'different',
    });
    item.consumers = [...new Set([...item.consumers, ...consumers])];
  }
  let failures = 0;
  const rows = Array.from(entries.values());
  for (const row of rows) {
    row.consumers.sort();
    row.roles.sort();
    if (row.status === 'verified' || row.status === 'observed') continue;
    failures++;
    const owners =
      row.reference === 'revision' ? row.consumers : row.scope === 'packet' ? all : [row.producer];
    row.direct = [...owners].sort();
    if (owners === all) continue;
    const seen = new Set(owners);
    for (const key of seen) for (const child of reverse.get(key) ?? []) seen.add(child);
    row.transitive = [...seen].filter((key) => !owners.includes(key)).sort();
  }
  const key = (item: (typeof rows)[number]) =>
    [
      item.producer,
      item.scope,
      item.role,
      item.locator,
      item.reference,
      item.consumers.join(','),
    ].join('\0');
  rows.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  const fingerprint = digest(rows.map((row) => digest(JSON.stringify(row))).join(''));
  let offset = 0;
  if (options.cursor !== undefined) {
    const match = /^([a-f0-9]{64})\.([1-9]\d*)$/.exec(options.cursor);
    if (!match || match[1] !== fingerprint || Number(match[2]) >= rows.length)
      throw new Refused('stale or invalid diagnostic cursor');
    offset = Number(match[2]);
  }
  return {
    ok: failures === 0,
    packetId,
    inventory: fingerprint,
    total: rows.length,
    failures,
    ...(offset + limit < rows.length ? { nextCursor: fingerprint + '.' + (offset + limit) } : {}),
    findings: rows.slice(offset, offset + limit),
  };
}
