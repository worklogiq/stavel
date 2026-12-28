import { inspectRole, placeholder } from '../artifact/role-observation.service.js';
import path from 'node:path';
import { validateCapabilityOwners } from '../artifact/capability-declaration.service.js';
import type {
  CapabilityDiscovery,
  DiscoveryCandidate,
  OwnerBinding,
} from '../artifact/capability.types.js';
import type {
  ConfigurationScope,
  ResolvedRepositoryConfiguration,
} from '../configuration/configuration.types.js';
import { Refused, digest, fileBytes } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig, RepositoryFile } from '../framework.types.js';
import { documentText, resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { globToRegExp } from '../rules/shared.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import { ownerReference } from '../work/references.service.js';
import type { WorkReport } from '../work/work.types.js';

// Use the inventory bytes before releasing them. Candidate evidence never creates a binding.
export function capabilityCandidate(
  file: RepositoryFile,
  bytes: Buffer,
  documentation: FrameworkConfig['documentation'],
): DiscoveryCandidate | undefined {
  const name = file.path,
    base = path.posix.basename(name);
  const archive = String(documentation?.archive?.root ?? 'docs/internal/_archive');
  if (name.startsWith(archive + '/') || /(?:^|\/)(?:_archive|templates)\//.test(name)) return;
  const item = { path: name, sha256: file.hash, owners: [] };
  if (base === 'package.json') return { ...item, kind: 'package' };
  if (base === 'capability.manifest.json') {
    try {
      const value = JSON.parse(documentText(bytes, name).replace(/^\uFEFF/, ''));
      if (
        value.schemaVersion === 1 &&
        typeof value.id === 'string' &&
        ['active', 'proposal'].includes(value.maturity)
      ) {
        return { ...item, kind: 'manifest', id: value.id, maturity: value.maturity };
      }
    } catch {
      /* Unselected document. No authority follows from its contents. */
    }
    return { ...item, kind: 'invalid-manifest' };
  }
  if (!base.endsWith('.md')) return;
  const text = bytes.toString('utf8');
  const inferred = base.match(
    /(?:^|\.)(design|product|requirements|test-plan|contract|index)\.md$/,
  )?.[1];
  const kind = /(?:^|\n)kind:[ \t]/.test(text)
    ? resolveDocumentMetadata(text, name, documentation).data.kind
    : undefined;
  const selected =
    typeof kind === 'string' &&
    ['design', 'product', 'requirements', 'test-plan', 'contract'].includes(kind)
      ? kind
      : inferred;
  if (!selected) return;
  return { ...item, kind: selected, placeholder: placeholder(text) };
}

function backlinks(
  owner: OwnerBinding,
  report: WorkReport,
  findings: string[],
  inputs: Record<string, string | null>,
) {
  const work: string[] = [],
    deliveries: string[] = [];
  if (report.state === 'ready' || report.state === 'empty') {
    for (const entry of report.items.filter((e) => e.capabilityId === owner.id)) {
      work.push(entry.item.id);
      if (typeof entry.item.tracker !== 'string') continue;
      const tracker = ownerReference(report.target, entry.sourceFile, entry.item.tracker);
      const manifest =
        typeof entry.item.packetFile === 'string'
          ? entry.item.packetFile
          : path.posix.join(path.posix.dirname(tracker), 'packet.manifest.json');
      const bytes = fileBytes(report.target, manifest);
      inputs[manifest] = bytes ? digest(bytes) : null;
      if (!bytes) continue;
      try {
        // Only join the exact backlink. Packet semantics and proof belong to the strict reader.
        const value = JSON.parse(documentText(bytes, manifest));
        if (
          ![1, 2].includes(value.schemaVersion) ||
          typeof value.id !== 'string' ||
          value.macro !== tracker ||
          (value.selection &&
            (value.selection.capabilityId !== owner.id || value.selection.itemId !== entry.item.id))
        )
          throw new Error();
        deliveries.push(value.id);
      } catch {
        findings.push('unverifiable delivery backlink ' + manifest);
      }
    }
  }
  for (const ref of owner.declaration?.workRefs ?? []) {
    const matches = report.items.filter(
      (e) => e.item.id === ref || e.capabilityId + ':' + e.item.id === ref,
    );
    if (
      matches.length !== 1 ||
      matches[0].capabilityId !== owner.id ||
      !work.includes(matches[0].item.id)
    )
      findings.push('stale or ambiguous work hint ' + ref);
  }
  for (const ref of owner.declaration?.deliveries ?? [])
    if (deliveries.filter((d) => d === ref).length !== 1)
      findings.push('stale or ambiguous delivery hint ' + ref);
  return { work, deliveries };
}

const core = ['product', 'requirements', 'design', 'test-plan'];

export function discoverCapabilities(
  configuration: ResolvedRepositoryConfiguration,
  files: RepositoryFile[],
  candidates: DiscoveryCandidate[],
  scope?: string,
): CapabilityDiscovery {
  const { root, config } = configuration;
  const inputs = { ...configuration.inputs };
  // A packaged baseline is a suggestion until the adopter actually selects it.
  const bindings =
    configuration.kind === 'absent'
      ? []
      : validateCapabilityOwners(root, configuration.owners, config, inputs);
  const findings: string[] = [];
  const activeGaps: string[] = [],
    proposals: string[] = [];
  const report: WorkReport =
    configuration.kind === 'absent'
      ? {
          state: 'missing',
          target: root,
          registryFile: '',
          capabilities: [],
          items: [],
          sources: [],
          issues: [],
        }
      : readWork(workOptionsForConfiguration(root, config));
  if (report.state === 'invalid' || report.state === 'migration-needed')
    findings.push(...report.issues);
  for (const source of report.sources) inputs[source.path] = source.sha256;
  for (const entry of report.items) {
    if (!bindings.some((o) => o.id === entry.capabilityId) && entry.item.status === 'active')
      findings.push('active work has unregistered owner ' + entry.capabilityId);
  }
  const matches = new Map<string, string[]>();
  const owners = bindings.map((owner) => {
    const { declaration } = owner;
    const findings: string[] = [];
    if (owner.role === 'feature' && !owner.parent) findings.push('unresolved feature parent');
    if (declaration?.maturity === 'active' && !declaration.activation)
      findings.push('unverified activation decision');
    const behavior = owner.role === 'capability' || owner.role === 'feature';
    const obligations = [...new Set([...(behavior ? core : []), ...Object.keys(owner.roles)])];
    const roles = Object.fromEntries(
      obligations.map((role) => [
        role,
        inspectRole(configuration, inputs, owner, owner.roles[role]),
      ]),
    );
    for (const [role, observation] of Object.entries(roles)) {
      const provider = observation.binding?.owner;
      if (
        provider &&
        provider !== owner.id &&
        !bindings.find((o) => o.id === provider)?.roles[role]
      ) {
        observation.location = 'missing';
        observation.findings.push('unbound upstream role ' + provider + '.' + role);
      }
    }
    const gaps = obligations.filter((role) => roles[role].findings.length);
    const patterns = (declaration?.owns ?? []).map((pattern) => ({
      pattern,
      glob: globToRegExp(pattern),
    }));
    const observed = files
      .filter((f) =>
        patterns.some((p) => p.glob.test(f.path) || f.path.startsWith(p.pattern + '/')),
      )
      .map((f) => f.path);
    for (const name of observed) matches.set(name, [...(matches.get(name) ?? []), owner.id]);
    if (declaration?.maturity === 'proposal') {
      proposals.push(owner.id);
      if (observed.length) findings.push('proposal has observed sources; review activation');
    }
    return {
      ...owner,
      roles,
      gaps,
      findings,
      observed,
      ...backlinks(owner, report, findings, inputs),
    };
  });
  for (const owner of owners) {
    if (owner.declaration?.maturity !== 'active') continue;
    if (owner.role === 'feature' && owner.parent && (owner.gaps.length || owner.findings.length)) {
      owners.find((o) => o.id === owner.parent)!.findings.push('unresolved feature ' + owner.id);
    }
  }
  for (const owner of owners)
    if (owner.declaration?.maturity === 'active' && (owner.gaps.length || owner.findings.length))
      activeGaps.push(owner.id);
  const source = configuration.provenance['documentation.owners']?.source;
  const prefix = (config.workflow?.scopes as ConfigurationScope[] | undefined)?.find(
    (s) => 'scope:' + s.id === source,
  )?.path;
  const selected = candidates.filter(
    (c) =>
      !prefix ||
      c.path.startsWith(prefix + '/') ||
      bindings.some((o) => c.path.startsWith(o.path + '/')),
  );
  for (const candidate of selected) {
    candidate.owners = bindings
      .filter(
        (o) =>
          o.source === candidate.path ||
          Object.values(o.roles).some((r) => r.ref.split('#')[0] === candidate.path),
      )
      .map((o) => o.id);
    if (candidate.kind === 'manifest' && !candidate.owners.length) {
      if (bindings.some((o) => o.id === candidate.id && o.declaration))
        throw new Refused('competing manifest authority ' + candidate.id);
      findings.push('unregistered ' + candidate.maturity + ' candidate ' + candidate.path);
    }
    if (candidate.kind === 'invalid-manifest')
      findings.push('unverifiable candidate ' + candidate.path);
  }
  const overlaps = [...matches]
    .filter(([, ids]) => ids.length > 1)
    .map(([path, owners]) => ({ path, owners }));
  return {
    schemaVersion: 1,
    scope,
    owners,
    candidates: selected,
    inputs,
    activeGaps,
    proposals,
    overlaps,
    workState: report.state,
    findings: [...new Set(findings)],
  };
}
