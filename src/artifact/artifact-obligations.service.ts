import { extractMarkdownLinks, headings } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  digest,
  fileHash,
  fileBytes,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { meaningful, plain } from '../lifecycle/execution-validation.service.js';
import { protectedReviewAuthority } from '../lifecycle/review-policy.service.js';
import { documentText } from '../markdown/document-metadata.service.js';
import { readEngineeringIntent } from '../philosophies/engineering-intent.service.js';
import { matchesAny } from '../rules/shared.service.js';
import { loadArtifactCatalog, queryArtifacts } from './artifact-catalog.service.js';
import type {
  ArtifactObligation,
  ArtifactObligations,
  ArtifactObligationOptions,
  ArtifactOwner,
  ArtifactSection,
} from './artifact.types.js';
import { validateCapabilityOwners } from './capability-declaration.service.js';
import type { OwnerBinding } from './capability.types.js';
import { coreRoles, roleClosure, strings } from './role-closure.service.js';
import { inspectRole, placeholder } from './role-observation.service.js';

type Inputs = Record<string, string | null>;
const sha = (value: unknown) => digest(jsonText(value));
const protectedRoles = [...coreRoles, 'authorization', 'security', 'privacy', 'public-docs'];
const meaningfulReview = (value: unknown) =>
  meaningful(value) &&
  !placeholder(value) &&
  !/^(?:tbd|none|true|false|pending|n\/a|approved|ok)$/i.test(value.trim());

function instant(value: unknown) {
  if (!meaningful(value) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value))
    return NaN;
  const result = Date.parse(value);
  return Number.isFinite(result) &&
    new Date(result).toISOString() === value.replace(/(?<!\.\d{3})Z$/, '.000Z')
    ? result
    : NaN;
}

function qualify(
  root: string,
  owner: string,
  row: ArtifactObligation,
  inputs: Inputs,
  sections: ArtifactSection[],
  surfaces: string[],
  authority: ReturnType<typeof protectedReviewAuthority>,
) {
  if (!authority) return;
  const { grants, grantors, policy } = authority;
  const decisions = grants.filter(
    (g) => plain(g) && g.rule === 'artifact-coverage' && g.owner === owner && g.role === row.role,
  );
  const current = decisions.filter((g) => g.subject === row.subject);
  if (!current.length) {
    if (decisions.length) row.freshness = 'stale';
    return;
  }
  const now = Date.now();
  const valid = (grant: Record<string, unknown>) => {
    if (
      !meaningful(grant.id) ||
      grants.filter((g) => g?.id === grant.id).length !== 1 ||
      grant.stage !== 'DESIGN' ||
      grant.policy !== authority.digest ||
      !meaningful(grant.grantor) ||
      !grantors.includes(grant.grantor) ||
      grant.revoked !== false ||
      !(instant(grant.from) <= now && now < instant(grant.until)) ||
      !meaningful(grant.source) ||
      !meaningful(grant.sha256)
    )
      return false;
    const file = relativeName(grant.source);
    const bytes = fileBytes(root, file);
    const hash = bytes ? digest(bytes) : null;
    if (Object.hasOwn(inputs, file) && hash !== inputs[file])
      throw new Refused('changed coverage decision ' + file);
    inputs[file] = hash;
    return !!bytes && hash === grant.sha256 && meaningfulReview(documentText(bytes, file));
  };
  const reviews = current.filter((g) => g.kind === 'coverage');
  const review = reviews[0];
  if (
    reviews.length !== 1 ||
    !valid(review) ||
    !meaningfulReview(review.substance) ||
    !meaningfulReview(review.negativeCases)
  ) {
    row.freshness = 'stale';
    row.findings.push('ambiguous, incomplete or stale coverage review');
    return;
  }
  row.freshness = 'current';
  row.review = review.id;
  const equivalents = strings(review.coveredSections, 'equivalent reviewed sections');
  for (const section of row.sections) {
    if (equivalents.includes(section.id)) section.covered = true;
    if (section.covered) continue;
    const waivers = current.filter((g) => g.kind === 'waiver' && g.section === section.id);
    const waiver = waivers[0];
    const definition = sections.find((s) => s.id === section.id);
    if (
      waivers.length === 1 &&
      definition?.waivable === true &&
      !definition.required &&
      !protectedRoles.includes(row.role) &&
      !surfaces.some((s) => ['public', 'published', 'public-api', 'public-cli'].includes(s)) &&
      Array.isArray(policy.waivableSections) &&
      policy.waivableSections.includes(section.id) &&
      valid(waiver) &&
      meaningfulReview(waiver.equivalentControl)
    ) {
      section.waiver = waiver.id;
    }
  }
}

function diagramEvidence(root: string, ref: string, body: string, inputs: Inputs) {
  const inline = /^ {0,3}(\x60{3,}|~{3,})(?:mermaid|plantuml|dot)\s*\r?\n([\s\S]*?)^\1\s*$/m;
  const match = inline.exec(body);
  if (match?.[2].trim() && !placeholder(body.replace(match[0], ''))) return true;
  for (const link of extractMarkdownLinks(body)) {
    if (!link.destination || /^(?:[a-z]+:|\/)/i.test(link.destination)) continue;
    const name = path.posix.join(
      path.posix.dirname(ref.split('#')[0]),
      link.destination.split(/[?#]/)[0],
    );
    if (!/\.(?:svg|png|jpg|webp|mmd|puml)$/i.test(name)) continue;
    if (placeholder(body.slice(0, link.start) + body.slice(link.end))) continue;
    const hash = fileHash(root, name);
    inputs[name] = hash;
    if (hash && hash !== digest('')) return hash;
  }
  return false;
}

function sectionEvidence(
  name: string,
  body: string,
  sections: ArtifactSection[],
  baseline: ArtifactSection[],
  all: ReturnType<typeof headings>,
) {
  const current = sections.find((item) => item.id === name),
    prior = baseline.find((item) => item.id === name);
  const aliases = [current, prior].flatMap((s) =>
    s ? [s.title, ...strings(s.aliases, 'section aliases')] : [],
  );
  const matches = all.filter((h) =>
    aliases.includes(
      body
        .slice(h.start, h.end)
        .replace(/^#+\s*/, '')
        .trim(),
    ),
  );
  const match = matches[0];
  if (matches.length !== 1) return { id: name, covered: false };
  const end = all.find((h) => h.start > match.start && h.depth <= match.depth)?.start;
  return { id: name, heading: match.slug, covered: !placeholder(body.slice(match.end, end)) };
}

function changedSurfaces(paths: string[]) {
  const result: string[] = [];
  for (const p of paths) {
    if (/\.(?:jsx|tsx|vue|svelte)$|(?:^|\/)(?:ui|client|frontend|screens|components)\//i.test(p))
      result.push('ui');
    if (/(?:^|\/)(?:api|backend|server|routes)\//i.test(p)) result.push('backend');
    if (/(?:^|[./_-])(?:auth|authorization|permissions|access-control)(?:[./_-]|$)/i.test(p))
      result.push('authorization');
    if (/(?:^|\/)migrations\/|\.sql$/i.test(p)) result.push('persistence', 'migration');
    if (/(?:^|\/)cli\/|\.cli\./i.test(p)) result.push('cli');
  }
  return result;
}

export function artifactContext(options: ArtifactObligationOptions) {
  const root = targetRoot(options.root);
  if (options.resolution && (options.catalog || options.definitions))
    throw new Refused('cannot override resolved artifact authority during rendering');
  if (options.intentRef !== undefined && !meaningful(options.intentRef))
    throw new Refused('invalid intent reference');
  const catalog = options.catalog ?? loadArtifactCatalog(options.sourceRoot);
  const distribution = locateDistribution(options.sourceRoot);
  const resolution =
    options.resolution ??
    resolveRepositoryConfiguration({
      root,
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
      explicitConfig: options.config,
    });
  const absent = 'kind' in resolution && resolution.kind === 'absent';
  const config = absent ? { schemaVersion: 1 as const } : resolution.config;
  const inputs = { ...resolution.inputs };
  const configured = absent
    ? []
    : (resolution.owners ?? (config.documentation?.owners as ArtifactOwner[] | undefined) ?? []);
  const owners = options.owners ?? configured;
  if (
    options.owners &&
    configured.some((o) => o.declaration || o.manifest) &&
    sha(options.owners) !== sha(configured)
  )
    throw new Refused('cannot replace declared capability authority during rendering');
  const bindings = validateCapabilityOwners(root, owners, config, inputs);
  const definitions =
    options.definitions ??
    (options.catalog && !options.resolution ? undefined : resolution.definitions);
  const full = queryArtifacts({ catalog, definitions });
  const allOwners = bindings.map(
    (o) =>
      owners.find((a) => a.id === o.id) ?? {
        id: o.id,
        path: o.path,
        role: o.role,
        parent: o.parent,
        declaration: o.declaration,
      },
  );
  const { intent, historyDigest } =
    readEngineeringIntent(root, { intentRef: options.intentRef }) ?? {};
  const ownerId = options.ownerId ?? intent?.owner;
  const productId = options.productId ?? intent?.project;
  if (intent) {
    let owner = bindings.find((o) => o.id === ownerId);
    while (owner?.parent && owner.role !== 'product')
      owner = bindings.find((o) => o.id === owner!.parent);
    if (
      ownerId !== intent.owner ||
      owner?.role !== 'product' ||
      owner.id !== intent.project ||
      owner.id !== productId
    )
      throw new Refused('engineering intent does not match the artifact owner and product');
  }
  return {
    root,
    catalog,
    config,
    inputs,
    owners: allOwners,
    bindings,
    definitions,
    full,
    intent,
    historyDigest,
    ownerId,
    productId,
  };
}

export function resolveArtifactObligations(
  options: ArtifactObligationOptions,
): ArtifactObligations {
  return obligationReport(options, artifactContext(options));
}

export function obligationReport(
  options: ArtifactObligationOptions,
  context: ReturnType<typeof artifactContext>,
): ArtifactObligations {
  const { root, catalog, config, full, bindings, inputs } = context;
  const findings: string[] = [];
  const changed = strings(options.changedPaths, 'changed paths').map(relativeName).sort();
  const owns = (o: OwnerBinding, name: string) =>
    o.declaration?.owns?.some((p) => name.startsWith(p + '/') || matchesAny(name, [p])) ||
    Object.values(o.roles).some((b) => b.ref.split('#')[0] === name);
  for (const name of changed) inputs[name] = fileHash(root, name);
  const { intent, historyDigest } = context;
  const selected = bindings.find((o) => o.id === context.ownerId);
  const authority = protectedReviewAuthority(root);
  const output: ArtifactObligations['owners'] = [];
  const declared = new Map(bindings.map((o) => [o.id, o]));
  const affected = bindings.filter(
    (o) =>
      o === selected ||
      o.declaration?.maturity === 'active' ||
      (!selected && ['capability', 'feature'].includes(o.role)) ||
      changed.some((name) => owns(o, name)),
  );
  if (!affected.length) findings.push('Identify the affected capability or feature owner.');
  if (options.ownerId && !selected) findings.push('Unknown owner ' + options.ownerId);
  for (const owner of affected) {
    const scope: OwnerBinding[] = [owner];
    while (scope.at(-1)?.parent) scope.push(declared.get(scope.at(-1)!.parent!)!);
    for (const role of Object.values(owner.roles)) {
      const provider = role.owner && declared.get(role.owner);
      if (provider && !scope.includes(provider)) scope.push(provider);
    }
    const targeted = !selected || owner === selected;
    const paths = targeted ? changed : changed.filter((name) => scope.some((o) => owns(o, name)));
    const changes = Object.fromEntries(paths.map((name) => [name, inputs[name]]));
    const proposed = targeted
      ? [
          ...strings(options.proposedSurfaces, 'proposed surfaces'),
          ...(intent?.proposedSurfaces ?? []),
        ]
      : [];
    const supplied = targeted ? strings(options.surfaces, 'surfaces') : [];
    const observed = changedSurfaces(paths);
    const surfaces = [
      ...new Set([
        ...supplied,
        ...proposed,
        ...observed,
        ...scope.flatMap((o) => o.declaration?.surfaces ?? []),
        ...(paths.length || proposed.length || supplied.length ? ['change'] : []),
      ]),
    ].sort();
    const choices = scope.flatMap((o) => Object.entries(o.declaration?.applicability ?? {}));
    const triggered = choices.filter(([, v]) => v.state === 'triggered').map(([key]) => key);
    const editorial =
      options.editorial === true &&
      paths.length > 0 &&
      paths.every((p) => p.endsWith('.md')) &&
      !proposed.length &&
      !supplied.length &&
      !observed.length;
    const guidance = editorial
      ? ['Verify the corrected wording and affected links. Reuse existing design.']
      : [
          'Preserve governing intent and the selected mechanism. Verify observable outcomes and failures.',
        ];
    const rich = [...surfaces, ...triggered].some((s) =>
      [
        'authorization',
        'protected-endpoint',
        'protected-operation',
        'access-control',
        'permissions',
        'protected-data',
        'security',
        'trust-boundary',
        'personal-data',
        'migration',
      ].includes(s),
    );
    if (rich && !editorial)
      guidance.push(
        'Compare alternatives and ongoing cost. Trace trust boundaries, denied operations and recovery.',
      );
    const closure = roleClosure(
      catalog,
      full.artifacts,
      full.sections,
      surfaces,
      triggered,
      owner.role !== 'product' && (!editorial || owner.declaration?.maturity === 'active'),
    );
    const sources = Object.fromEntries(
      scope
        .flatMap((o) => Object.values(o.roles))
        .filter((b) => !b.authority)
        .map((b) => {
          const name = b.ref.split('#')[0];
          return [name, fileHash(root, name)];
        }),
    );
    Object.assign(inputs, sources);
    const revision = sha({
      owner: owner.id,
      scope: scope.map((o) => o.revision),
      sources,
      changes,
      surfaces,
      historyDigest: targeted || paths.length ? historyDigest : undefined,
      editorial,
      documentation: config.documentation?.metadata,
      registration: catalog.version,
      policy: authority?.digest,
      obligations: closure.map((r) => [r.role, r.reasons, r.sections]),
      guidance,
    });
    const roles: ArtifactObligation[] = [];
    for (const { role, reasons, sections, route } of closure) {
      const decision = choices
        .filter(([key, v]) => key === role && v.state === 'inapplicable')
        .map(([, v]) => v);
      let applicability: ArtifactObligation['applicability'] = reasons.length
        ? 'triggered'
        : 'unresolved';
      for (const choice of decision) {
        if (reasons.length) {
          applicability = 'conflicting';
          break;
        }
        const source = choice.source.split('#')[0];
        if (!/^[a-z]+:/i.test(source)) {
          const evidence = inspectRole({ root, config }, inputs, owner, { ref: choice.source });
          if (!evidence.findings.length && evidence.state === 'accepted')
            applicability = 'inapplicable';
        }
      }
      const binding = owner.roles[role];
      let body = '',
        accepted = false;
      const observation = inspectRole({ root, config }, inputs, owner, binding, (text, meta) => {
        body = text;
        accepted =
          meta.acceptanceRequired &&
          !meta.acceptanceMissing &&
          !meta.issues.length &&
          meta.data.kind !== 'template';
      });
      if (binding?.owner && binding.owner !== owner.id && !declared.get(binding.owner)?.roles[role])
        observation.findings.push('missing upstream authority ' + binding.owner);
      const diagram =
        role === 'architecture' && body && binding
          ? diagramEvidence(root, binding.ref, body, inputs)
          : undefined;
      if (diagram === false) observation.findings.push('diagram or accessible explanation missing');
      const all = headings(body);
      const required: ArtifactObligation['sections'] = sections.map((id) =>
        sectionEvidence(id, body, full.sections, catalog.sections, all),
      );
      const subject = sha({
        revision,
        role,
        route,
        diagram,
        observation,
        applicability,
        required,
        definitions: full.sections.filter((s) => sections.includes(s.id)),
      });
      const row: ArtifactObligation = {
        role,
        applicability,
        reasons: [...reasons, ...decision.map((c) => c.reason + ' (' + c.source + ')')],
        route: route?.id,
        observation,
        sections: required,
        subject,
        quality: 'unverifiable',
        disposition: accepted ? 'accepted' : observation.state === 'draft' ? 'draft' : 'unresolved',
        freshness: 'unknown',
        findings: [],
      };
      if (applicability === 'triggered') {
        row.findings.push(...observation.findings);
        if (!accepted) row.findings.push('document acceptance unresolved');
        qualify(root, owner.id, row, inputs, full.sections, surfaces, authority);
        if (!row.review) row.findings.push('current substantive and negative-case review required');
        if (required.some((s) => !s.covered && !s.waiver)) row.findings.push('uncovered sections');
        if (!row.findings.length) row.quality = 'substantiated';
        if (row.findings.includes('placeholder')) row.quality = 'placeholder';
      }
      if (applicability === 'conflicting') {
        row.findings.push('declared exclusion contradicts observed or required scope');
        row.quality = 'contradictory';
      }
      if (applicability === 'unresolved') row.findings.push('applicability needs evidence');
      roles.push(row);
    }
    output.push({
      id: owner.id,
      surfaces,
      roles,
      gaps: roles.filter((r) => r.findings.length).map((r) => r.role),
      guidance,
    });
  }
  return {
    owners: output,
    findings,
    inputs,
    historyDigest,
    intentRef: intent?.source,
    digest: sha({ output, findings, inputs, historyDigest }),
  };
}
