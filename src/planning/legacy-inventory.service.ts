import { extractMarkdownLinks } from '@worklogiq/mdcomposer';
import { placeholder } from '../artifact/role-observation.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
  repositoryFiles,
  targetRoot,
  validateDestinations,
  walkFiles,
} from '../filesystem/filesystem.service.js';
import { visibleMarkdown } from '../lifecycle/source-reference.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { documentText, resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { verifyInventory } from '../work/inventory.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { retainedWorkLocation } from '../work/retained-locations.service.js';
import { readWork } from '../work/reader.service.js';
import { ownerReference } from '../work/references.service.js';
import { parse, plain } from '../work/work.schema.js';
import {
  referenceCollector,
  storyName,
  uniqueHeading,
  headingContent,
} from './legacy-references.service.js';
import { legacyIdentities, prepareInterpretations } from './legacy-interpretations.service.js';
import type {
  LegacyBinding,
  LegacyGroup,
  LegacyInventory,
  LegacyInventoryOptions,
  LegacyMappingOptions,
  LegacyMappingPreview,
  LegacyWork,
} from './legacy-inventory.types.js';

const sha = (v: unknown) => digest(jsonText(v));
const archive = (name: string, base: string) =>
  name.startsWith(base + '/') || /(?:^|\/)_archive\//.test(name);
const inventoryKeys = ['root', 'sourceRoot', 'scope'];
function validate(options: LegacyInventoryOptions, extra: string[] = []) {
  if (
    !plain(options) ||
    Object.keys(options).some((k) => ![...inventoryKeys, ...extra].includes(k))
  )
    throw new Refused('unsupported legacy inventory input; read-only inspection and preview only');
}

export function inspectLegacyReferences(options: LegacyInventoryOptions): LegacyInventory {
  return projectLegacyReferences(options);
}

export function projectLegacyReferences(
  options: LegacyInventoryOptions,
  tentative?: { carrier: string; binding: LegacyBinding },
): LegacyInventory {
  validate(options);
  const root = targetRoot(options.root);
  const distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    scope: options.scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const docs = resolved.config.documentation;
  const workOptions = workOptionsForConfiguration(root, resolved.config);
  const roots = [
    ...new Set([
      ...(docs?.roots ?? []),
      ...(workOptions.roots ?? []),
      workOptions.archiveRoot ?? 'docs/internal/_archive',
    ]),
  ];
  for (const home of roots) contained(root, home);
  verifyInventory(root, roots, true);
  const report = readWork(workOptions);
  const findings: string[] =
    report.state === 'invalid' || report.state === 'missing' || report.state === 'migration-needed'
      ? [...report.issues]
      : [];
  const inputs: LegacyInventory['inputs'] = { ...resolved.inputs };
  function bind(name: string, hash: string | null) {
    if (Object.hasOwn(inputs, name) && inputs[name] !== hash)
      throw new Refused('legacy source changed during inspection: ' + name);
    inputs[name] = hash;
  }
  for (const { path, sha256 } of report.sources) bind(path, sha256);
  function read(name: string) {
    const bytes = fileBytes(root, name);
    bind(name, bytes ? digest(bytes) : null);
    if (!bytes) throw new Refused('legacy source unavailable: ' + name);
    return bytes;
  }
  const interpret =
    !!tentative || report.items.some(({ item }) => Object.hasOwn(item, 'legacyInterpretation'));
  const scan = referenceCollector(roots, findings, interpret);
  const work: LegacyWork[] = [];
  const byRecord = new Map<string, string[]>();
  const ids = new Set<string>();
  for (const { item, sourceFile, capabilityId } of report.items) {
    const record = ownerReference(root, sourceFile, item.record);
    const key = item.id.toLowerCase();
    if (ids.has(key)) findings.push('ambiguous work identity or duplicate record ' + item.id);
    ids.add(key);
    byRecord.set(record, [...(byRecord.get(record) ?? []), item.id]);
    work.push({ id: item.id, owner: capabilityId, sourceFile, record, item });
    const legacy = sourceFile.endsWith('.json');
    const origin =
      plain(item.legacyOrigin) && typeof item.legacyOrigin.statusFile === 'string'
        ? item.legacyOrigin.statusFile
        : undefined;
    if (
      origin &&
      plain(item.legacyOrigin) &&
      (!Object.hasOwn(inputs, origin) || inputs[origin] !== item.legacyOrigin.sha256)
    )
      findings.push('unverified historical status base ' + origin);
    const from = origin ?? sourceFile;
    const schema = legacy
      ? 'status-v' + report.sources.find((s) => s.path === sourceFile)?.schemaVersion
      : 'markdown-work-v1';
    scan.inspect(
      item,
      { from, schema, field: 'items.' + item.id, workId: item.id },
      origin || legacy ? 'status' : 'repository',
    );
  }
  const files = repositoryFiles(root, undefined, true, (name) =>
    /(?:\.md$|(?:^|\/)packet\.manifest\.json$|^\.stavel\.json$)/i.test(name),
  );
  const receipts: LegacyInventory['receipts'] = [];
  const receiptFiles = walkFiles(root, '.stavel/issues').filter((n) => n.endsWith('.json'));
  validateDestinations([...files, ...receiptFiles]);
  for (const from of receiptFiles) {
    const receipt = parse(read(from), from);
    const state = String(receipt.state);
    receipts.push({
      path: from,
      sha256: inputs[from]!,
      state,
      fingerprint: typeof receipt.fingerprint === 'string' ? receipt.fingerprint : undefined,
    });
    if (
      receipt.schemaVersion !== 1 ||
      state !== 'complete' ||
      !receipt.reference ||
      typeof receipt.fingerprint !== 'string' ||
      !/^[a-f0-9]{64}$/.test(receipt.fingerprint)
    )
      findings.push('unresolved legacy receipt ' + from);
    if (receipt.reference)
      scan.issue({ from, schema: 'receipt-v1', field: 'reference' }, receipt.reference, true);
  }
  const texts = new Map<string, string>();
  const unresolvedLinks = new Map<string, string[]>();
  const metadata = new Map<string, ReturnType<typeof resolveDocumentMetadata>>();
  const template = resolved.config.workflow?.stories?.template;
  const templates = new Set<string>();
  if (template && resolved.kind !== 'absent') templates.add(relativeName(template));
  const manifest = '.stavel.json';
  bind(manifest, fileHash(root, manifest));
  if (inputs[manifest]) {
    const ownership = loadManifest(root)?.repository_templates;
    if (plain(ownership))
      for (const [file, entry] of Object.entries(ownership)) {
        if (plain(entry) && typeof entry.source === 'string' && storyName(entry.source)) {
          templates.add(file);
          scan.add(
            { from: manifest, field: 'repository_templates.' + file, schema: 'manifest-v3' },
            file,
            'repository',
            true,
          );
        }
      }
  }
  for (const name of templates) scan.selected.add(name);
  for (const from of files) {
    if (/(?:^|\/)packet\.manifest\.json$/.test(from)) {
      const packet = parse(read(from), from);
      if (!Array.isArray(packet.stories)) findings.push('unreadable packet membership ' + from);
      else if (packet.stories.length) {
        scan.inspect(
          { stories: packet.stories },
          {
            from,
            schema: 'packet-v' + packet.schemaVersion,
            field: '',
            workId: plain(packet.selection) ? String(packet.selection.itemId) : undefined,
          },
          'repository',
        );
        try {
          const checked = readExecutionPacket(root, from);
          for (const [name, hash] of Object.entries(checked.inputs)) bind(name, hash);
        } catch (error) {
          findings.push(from + ': ' + (error as Error).message);
        }
      }
    }
    if (!/\.md$/i.test(from)) continue;
    const text = documentText(read(from), from);
    texts.set(from, text);
    const info = resolveDocumentMetadata(text, from, docs);
    metadata.set(from, info);
    if (storyName(from) || info.data.kind === 'story') scan.selected.add(from);
    const owners = byRecord.get(from) ?? [];
    const origin = {
      from,
      schema: 'markdown',
      workId: owners.length === 1 ? owners[0] : undefined,
      field: 'metadata',
    };
    scan.inspect(info.data, origin, 'unknown');
    const linked = new Set<string>();
    for (const link of extractMarkdownLinks(text)) {
      if (link.unresolvedReference) {
        const problems = unresolvedLinks.get(from) ?? [];
        problems.push('unresolved Markdown reference ' + link.unresolvedReference);
        unresolvedLinks.set(from, problems);
      }
      const raw = link.destination;
      if (!raw || /^(?!https?:)[a-z][\w+.-]*:/i.test(raw)) continue;
      linked.add(raw);
      scan.add({ ...origin, field: 'link@' + link.start }, raw, 'document');
    }
    if (text.includes('github.com/')) {
      const prose = visibleMarkdown(text).replace(/<!--[\s\S]*?-->|`[^`]*`/g, (s) =>
        ' '.repeat(s.length),
      );
      for (const hit of prose.matchAll(
        /https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/issues\/[1-9]\d*\b/gi,
      ))
        if (!linked.has(hit[0])) scan.issue({ ...origin, field: 'prose@' + hit.index }, hit[0]);
    }
  }
  const marker = '.stavel-config/work-migration.json';
  if (inputs[marker]) {
    const migration = parse(read(marker), marker);
    for (const edge of scan.edges) {
      if (
        !edge.target ||
        edge.base === 'external' ||
        !plain(migration.locationAliases) ||
        !Object.hasOwn(migration.locationAliases, edge.target)
      )
        continue;
      const prior = edge.target;
      const location = retainedWorkLocation(root, migration, prior);
      edge.originalTarget = prior;
      edge.target = location.path;
      bind(prior, fileHash(root, prior));
      if (inputs[prior]) findings.push('ambiguous retained location ' + prior);
      if (scan.selected.delete(prior)) scan.selected.add(location.path);
    }
  }
  for (const claim of scan.claims) {
    const name = relativeName(claim.path);
    const hash = fileHash(root, name);
    bind(name, hash);
    if (hash !== claim.sha256)
      findings.push(claim.from + ': qualification proof missing or changed ' + name);
  }
  const reviewed = prepareInterpretations({
    scan,
    scope: options.scope,
    work,
    byRecord,
    metadata,
    inputs,
    texts,
    tentative,
  });
  if (interpret)
    for (const edge of scan.ambiguous)
      if (scan.rejected.has(edge.id)) findings.push(scan.rejected.get(edge.id)!);
  const issues = [...scan.issues.values()].sort((a, b) => a.key.localeCompare(b.key, 'en'));
  const groups: LegacyGroup[] = [];
  for (const source of [...scan.selected].sort()) {
    const references = scan.edges.filter((e) => e.target === source);
    const outgoing = scan.edges.filter((e) => e.from === source);
    const external = /^https?:\/\//i.test(source);
    const info = metadata.get(source);
    const data = info?.data;
    const problems = [...(info?.issues ?? []), ...(unresolvedLinks.get(source) ?? [])];
    for (const field of ['owner', 'workId', 'requestId']) {
      if (
        data &&
        Object.hasOwn(data, field) &&
        (typeof data[field] !== 'string' || !data[field].trim())
      )
        problems.push('malformed identity ' + field);
    }
    const classification = external
      ? 'external'
      : templates.has(source) || data?.kind === 'template'
        ? 'template'
        : ['requirements', 'req'].includes(String(data?.kind))
          ? 'requirements'
          : data?.kind === 'story'
            ? 'story'
            : references.some((e) => e.schema.startsWith('packet-'))
              ? 'packet-member'
              : 'unclassified';
    if (!external && !texts.has(source)) {
      bind(source, fileHash(root, source));
      problems.push('missing or excluded legacy source');
    }
    if (classification === 'unclassified')
      problems.push('unclassified source; filename cannot establish authority');
    if (info?.acceptanceMissing) problems.push('document acceptance unresolved');
    if (texts.has(source) && placeholder(texts.get(source)!))
      problems.push('empty legacy narrative');
    for (const edge of [...references, ...outgoing]) {
      if (scan.rejected.has(edge.id)) problems.push(scan.rejected.get(edge.id)!);
      if (!edge.target || edge.base === 'external') continue;
      if (!texts.has(edge.target)) {
        const hash = fileHash(root, edge.target);
        bind(edge.target, hash);
        if (!hash || /\.md$/i.test(edge.target))
          problems.push('missing or inaccessible linked source ' + edge.target);
      }
      if (edge.anchor && !uniqueHeading(texts.get(edge.target) ?? '', edge.anchor))
        problems.push('missing or ambiguous heading ' + edge.raw);
    }
    const workIds = legacyIdentities(source, references, outgoing, data, byRecord, work, problems);
    if (!workIds.length && !['template', 'external'].includes(classification))
      problems.push('sole or unmatched narrative; preserve source for owner review');
    if (workIds.length > 1)
      problems.push('multiple work identities; separate dispositions required');
    const owners = work.filter((e) => workIds.includes(e.id));
    if (owners.length !== workIds.length) problems.push('unresolved or duplicate work identity');
    const owner = typeof data?.owner === 'string' ? data.owner : undefined;
    let interpretedOwner: string | undefined;
    if (
      owner &&
      owners.some(
        (e) =>
          e.owner !== owner &&
          report.capabilities.find((c) => c.record.capabilityId === e.owner)?.record.owner !==
            owner,
      )
    ) {
      if (workIds.length === 1 && !problems.length)
        interpretedOwner = reviewed.reconcileOwner(source, owner, owners);
      if (!interpretedOwner) problems.push('conflicting document and work owners');
    }
    const issueKeys = issues
      .filter((i) =>
        i.locations.some((l) => l.from === source || (l.workId && workIds.includes(l.workId))),
      )
      .map((i) => i.key);
    groups.push({
      source,
      classification,
      sha256: inputs[source] ?? null,
      references,
      outgoing,
      workIds,
      issueKeys,
      archived: archive(source, workOptions.archiveRoot ?? 'docs/internal/_archive'),
      owner,
      ...(interpretedOwner ? { interpretedOwner } : {}),
      state: typeof data?.state === 'string' ? data.state : undefined,
      findings: [...new Set(problems)],
    });
    for (const problem of new Set(problems)) findings.push(source + ': ' + problem);
  }
  const unresolved = scan.edges.filter(
    (e) =>
      !e.target &&
      scan.rejected.has(e.id) &&
      (e.base === 'unknown' || storyName(e.raw.split('#')[0]) || scan.selected.has(e.from)),
  );
  const result = {
    ...reviewed.finish(findings),
    groups,
    unresolved,
    issues,
    work,
    workState: report.state,
    receipts,
    inputs,
    findings,
  };
  return {
    schemaVersion: 1,
    ok: !findings.length,
    ...result,
    digest: sha({ root, scope: options.scope, ...result }),
  };
}

export function previewLegacyMapping(options: LegacyMappingOptions): LegacyMappingPreview {
  validate(options, ['at', 'source', 'workId', 'decision', 'references', 'destinations']);
  const { root, scope, sourceRoot, source, workId, decision, references } = options;
  const report = inspectLegacyReferences({ root, scope, sourceRoot });
  if (report.digest !== options.at) throw new Refused('stale legacy inventory; inspect again');
  if (!report.ok)
    throw new Refused('resolve legacy inventory findings first: ' + report.findings.join('; '));
  const group = report.groups.find((g) => g.source === source);
  const work = report.work.find((w) => w.id === workId);
  if (
    !group ||
    !work ||
    group.workIds.length !== 1 ||
    group.workIds[0] !== workId ||
    ['external', 'template'].includes(group.classification)
  )
    throw new Refused('require a unique existing native identity and local legacy source');
  if (
    !Array.isArray(references) ||
    sha([...references].sort()) !== sha(group.references.map((e) => e.id).sort())
  )
    throw new Refused('preview must preserve every incoming reference');
  if (
    !plain(decision) ||
    typeof decision.ref !== 'string' ||
    Object.keys(decision).some((k) => !['ref', 'sha256'].includes(k))
  )
    throw new Refused('reviewed mapping decision required');
  const [file, anchor, ...extra] = decision.ref.split('#');
  const bytes = fileBytes(root, file);
  if (
    !bytes ||
    digest(bytes) !== decision.sha256 ||
    report.inputs[file] !== decision.sha256 ||
    !/\.md$/i.test(file) ||
    extra.length ||
    anchor === '' ||
    [source, work.record].some(
      (name) => name.normalize('NFC').toLowerCase() === file.normalize('NFC').toLowerCase(),
    )
  )
    throw new Refused('missing, stale or circular mapping decision');
  const text = documentText(bytes, file);
  if (placeholder(anchor ? (headingContent(text, anchor) ?? '') : text))
    throw new Refused('unresolved mapping decision');
  const names = options.destinations ?? [];
  if (!Array.isArray(names)) throw new Refused('expected a destination list');
  validateDestinations(names);
  validateDestinations([...new Set([...Object.keys(report.inputs), ...names])]);
  const destinations = Object.fromEntries(names.map((name) => [name, fileHash(root, name)]));
  const retained = (name: string) => {
    const bytes = fileBytes(root, name);
    if (!bytes || digest(bytes) !== report.inputs[name])
      throw new Refused('legacy source changed during preview ' + name);
    return documentText(bytes, name);
  };
  const sourceText = retained(source),
    recordText = retained(work.record);
  if (
    inspectLegacyReferences({ root, scope, sourceRoot }).digest !== report.digest ||
    fileHash(root, file) !== decision.sha256 ||
    names.some((name) => fileHash(root, name) !== destinations[name])
  )
    throw new Refused('legacy inventory changed during mapping preview');
  const preview = {
    at: report.digest,
    sourceText,
    recordText,
    group,
    work,
    decision,
    destinations,
    issues: report.issues.filter((i) => group.issueKeys.includes(i.key)),
  };
  return {
    ok: true,
    kind: 'legacy-reference-preview',
    ...preview,
    digest: sha(preview),
    disposition: 'retain-in-place',
    warning:
      'Semantic mapping requires owner review. AI judgments are nondeterministic. ' +
      'No conversion, closure, publication or provider action is authorized.',
    recovery:
      'Discard this preview. Keep original sources, work identities, criteria, receipts and evidence unchanged.',
  };
}
