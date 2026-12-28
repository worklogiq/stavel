import {
  requireAuthority,
  resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import path from 'node:path';

import { extractMarkdownLinks } from '@worklogiq/mdcomposer';

import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan, NamingConvention } from '../framework.types.js';
import { headingSlugs } from '../markdown/markdown.service.js';
import { documentFilename } from '../naming/naming.service.js';
import { matchesDocumentKind } from '../naming/document-kinds.service.js';
import { planDigest } from '../planning/plan-digest.service.js';

import { artifactContext, obligationReport } from './artifact-obligations.service.js';
import { roleOf } from './role-closure.service.js';
import { queryArtifacts } from './artifact-catalog.service.js';
import { ownerMap, suggestArtifactOwners } from './artifact-ownership.service.js';
import {
  artifactTemplateContent,
  effectiveKind,
  guardPublicLink,
} from './artifact-rendering.service.js';
import { artifactTemplateSource } from './artifact-template-source.service.js';
import type {
  ArtifactOwner,
  ArtifactPreview,
  ArtifactPreviewOptions,
  ArtifactQuestion,
} from './artifact.types.js';

export function previewArtifacts(options: ArtifactPreviewOptions): ArtifactPreview {
  const context = artifactContext(options);
  const { root, config, catalog, owners, definitions } = context;
  const obligations = obligationReport(options, context);
  const mapped = ownerMap(owners, true);
  const products = owners.filter((owner) => owner.role === 'product');
  const product = context.productId
    ? mapped.get(context.productId)
    : products.length === 1
      ? products[0]
      : undefined;
  const owner = context.ownerId ? mapped.get(context.ownerId) : product;
  const selection = queryArtifacts({ ...options, catalog, definitions });
  for (const item of selection.artifacts) item.kind = effectiveKind(item, config);
  const result: ArtifactPreview = {
    obligations,
    ready: false,
    unresolved: [...selection.unresolved],
    questions: [],
    suggestions: suggestArtifactOwners(root, owners),
    artifacts: [],
    omitted: selection.omitted,
  };
  if (!product || product.role !== 'product')
    result.unresolved.push(
      'Select one actual product owner (productId) and map its repository-relative documentation path.',
    );
  if (!owner)
    result.unresolved.push(
      'Select the actual capability, feature, contract or product owner (ownerId) before rendering.',
    );
  if (
    !options.discoveryOnly &&
    (options.alignment?.confirmed !== true || !options.alignment.instruction?.trim())
  )
    result.unresolved.push(
      'Align the selected artifact definitions, ownership paths and facts before generating files.',
    );
  if (result.unresolved.length || !owner || !product) return result;
  let ancestor: ArtifactOwner | undefined = owner;
  while (ancestor && ancestor.id !== product.id)
    ancestor = ancestor.parent ? mapped.get(ancestor.parent) : undefined;
  if (!ancestor) throw new Refused('selected owner is not within the selected product');
  const distribution = locateDistribution(options.sourceRoot);
  const naming: NamingConvention =
    config.documentation?.naming ?? distribution.config.documentation!.naming!;
  const knownKinds = config.documentation?.kinds;
  if (
    !naming ||
    !['plain', 'typed'].includes(naming.shape) ||
    !['camel', 'snake', 'kebab', 'pascal', 'any'].includes(naming.identifierCase)
  )
    throw new Refused(
      'artifact rendering requires a valid selected documentation naming convention',
    );
  for (const artifact of selection.artifacts)
    if (knownKinds && !matchesDocumentKind(artifact.kind, knownKinds, naming.typePatterns))
      result.unresolved.push(
        `${artifact.id} requires registering document kind ${artifact.kind} in the selected configuration.`,
      );
  if (result.unresolved.length) return result;
  const inputs: Record<string, string | null> = { ...obligations.inputs };
  const operations: MigrationPlan['operations'] = [];
  const canonical = { ...owner.canonical, ...options.canonical };
  const bound = new Set<string>();
  const destinations = new Map<string, string>();
  for (const artifact of selection.artifacts) {
    const targetOwner = artifact.id === 'artifact.product-overview' ? product : owner;
    const roles = context.bindings.find((o) => o.id === targetOwner.id)!.roles;
    const role = roleOf(artifact);
    const binding = artifact.id === 'artifact.product-overview' ? undefined : roles[role];
    const existing =
      canonical[artifact.id] ?? targetOwner.canonical?.[artifact.id] ?? binding?.ref.split('#')[0];
    if (binding) {
      if (binding.authority || binding.ref.split('#')[0] !== existing)
        throw new Refused('cannot replace existing role authority ' + role);
      bound.add(artifact.id);
    }
    const baseId =
      artifact.id === 'artifact.product-overview' ? 'product' : (options.identifier ?? owner.id);
    const id = artifact.identifierSuffix ? `${baseId}-${artifact.identifierSuffix}` : baseId;
    const filename = documentFilename(
      naming.shape === 'plain' && artifact.id !== 'artifact.product-overview'
        ? `${id}-${artifact.kind}`
        : id,
      artifact.kind,
      naming,
    );
    const home =
      artifact.id === 'artifact.public-docs'
        ? (config.documentation?.roots?.[1] ?? 'docs/public')
        : targetOwner.path;
    const destination = existing ? relativeName(existing) : home + '/' + filename;
    contained(root, destination);
    destinations.set(artifact.id, destination);
  }
  validateDestinations([...new Set(destinations.values())]);
  const linkTo = (from: string, to: string): string =>
    path.posix.relative(path.posix.dirname(from), to);
  for (const artifact of selection.artifacts) {
    const destination = destinations.get(artifact.id)!;
    const previous = fileBytes(root, destination);
    inputs[destination] = previous ? digest(previous) : null;
    if (previous) {
      result.artifacts.push({ id: artifact.id, path: destination, action: 'preserve' });
      continue;
    }
    if (
      bound.has(artifact.id) ||
      canonical[artifact.id] ||
      (artifact.id === 'artifact.product-overview' ? product : owner).canonical?.[artifact.id]
    ) {
      result.unresolved.push(
        `Mapped canonical artifact does not exist: ${artifact.id} -> ${destination}`,
      );
      continue;
    }
    const missing = artifact.requiredFacts.filter(
      (key) => typeof options.facts[key] !== 'string' || !options.facts[key].trim(),
    );
    if (missing.length) {
      result.unresolved.push(`${artifact.id} needs aligned facts: ${missing.join(', ')}`);
      for (const fact of missing) {
        const effectiveQuestions = definitions?.questions;
        const question = effectiveQuestions
          ? (Object.values(effectiveQuestions).find((item) => item.fact === fact) as
              ArtifactQuestion | undefined)
          : catalog.questions?.find((item) => item.fact === fact);
        if (!result.questions.some((item) => item.fact === fact))
          result.questions.push({
            id: question?.id ?? `question.artifact.fact.${fact}`,
            fact,
            prompt: question?.prompt ?? `Provide the aligned ${fact} for ${artifact.title}.`,
          });
      }
      continue;
    }
    const ownerSummary =
      owners
        .filter((item) => {
          if (!['capability', 'contract-topic'].includes(item.role)) return false;
          let ancestor: ArtifactOwner | undefined = item;
          while (ancestor && ancestor.id !== product.id)
            ancestor = ancestor.parent ? mapped.get(ancestor.parent) : undefined;
          return Boolean(ancestor);
        })
        .map((item) => {
          const canonicalDocument =
            Object.values(item.canonical ?? {}).find((name) => fileBytes(root, name)) ??
            (fileBytes(root, `${item.path}/index.md`) ? `${item.path}/index.md` : undefined);
          return canonicalDocument
            ? `- [${item.id}](${linkTo(destination, canonicalDocument)}) (${item.role})`
            : `- ${item.id} (${item.role}); mapped documentation home: \`${item.path}\`.`;
        })
        .join('\n') ||
      'No capability or shared-contract owner mappings are aligned for this product yet.';
    let content: string;
    try {
      const template = artifactTemplateSource(root, distribution.root, config, artifact);
      Object.assign(inputs, template.inputs);
      content = artifactTemplateContent({
        template,
        artifact,
        sections: selection.sections,
        catalog,
        config,
        destination,
        facts: {
          ...options.facts,
          capabilities: options.facts.capabilities ?? ownerSummary,
          slice: options.identifier ?? owner.id,
          decision_id: options.identifier ?? owner.id,
        },
        alignment: options.alignment,
      }).trimEnd();
    } catch (error) {
      if (error instanceof Refused && /unanswered template fields/.test(error.message)) {
        result.unresolved.push(error.message);
        continue;
      }
      throw error;
    }
    const references = [...destinations]
      .filter(([id]) => id !== artifact.id && artifact.id !== 'artifact.public-docs')
      .map(
        ([id, name]) =>
          `- [${selection.artifacts.find((item) => item.id === id)!.title}](${linkTo(destination, name)})`,
      );
    if (references.length) content += `\n\n## Related artifacts\n\n${references.join('\n')}`;
    content += '\n';
    result.artifacts.push({ id: artifact.id, path: destination, action: 'create', content });
    operations.push({
      id: `artifact-${operations.length + 1}`,
      kind: 'create',
      path: destination,
      beforeHash: null,
      afterHash: digest(content),
      content: Buffer.from(content).toString('base64'),
      encoding: 'base64',
      reason: `render aligned ${artifact.id}; preserve existing canonical documents`,
    });
  }
  if (result.unresolved.length) return result;
  const overview = destinations.get('artifact.product-overview');
  if (overview) {
    const index = `${product.path}/index.md`,
      previous = fileBytes(root, index);
    inputs[index] = previous ? digest(previous) : null;
    if (!previous) {
      if (!options.facts.title?.trim() || !options.facts.owner?.trim()) {
        result.unresolved.push('Product navigation needs aligned facts: title, owner');
        return result;
      }
      const content =
        `# ${options.facts.title}\n\n<!-- mdcomposer:meta\n` +
        `title: ${JSON.stringify(options.facts.title)}\nkind: overview\nstate: draft\n` +
        `audience: internal\nowner: ${JSON.stringify(options.facts.owner)}\n` +
        `updated: ${new Date().toISOString().slice(0, 10)}\n-->\n\n` +
        `[Product overview](${linkTo(index, overview)})\n`;
      requireAuthority(resolveDocumentMetadata(content, index, config.documentation));
      operations.push({
        id: `artifact-${operations.length + 1}`,
        kind: 'create',
        path: index,
        beforeHash: null,
        afterHash: digest(content),
        content: Buffer.from(content).toString('base64'),
        encoding: 'base64',
        reason: 'route product navigation to its canonical overview',
      });
    } else {
      const original = previous.toString('utf8');
      requireAuthority(resolveDocumentMetadata(original, index, config.documentation));
      const linked = extractMarkdownLinks(original).some(
        (link) =>
          path.posix.normalize(path.posix.join(product.path, link.destination.split(/[?#]/)[0])) ===
          overview,
      );
      if (!linked) {
        const content =
          `${original}${original.endsWith('\n') ? '' : '\n'}\n` +
          `[Product overview](${linkTo(index, overview)})\n`;
        operations.push({
          id: `artifact-${operations.length + 1}`,
          kind: 'update',
          path: index,
          beforeHash: digest(previous),
          afterHash: digest(content),
          content: Buffer.from(content).toString('base64'),
          encoding: 'base64',
          reason: 'append overview routing while preserving existing product navigation',
        });
      }
    }
  }
  validateDestinations(operations.map((operation) => operation.path));
  const planned = new Map(
    operations.map((operation) => [
      operation.path,
      Buffer.from(operation.content!, 'base64').toString('utf8'),
    ]),
  );
  for (const [name, content] of planned)
    for (const link of extractMarkdownLinks(content)) {
      if (link.unresolvedReference) {
        result.unresolved.push(
          `${name}: unresolved Markdown reference ${link.unresolvedReference}`,
        );
        continue;
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(link.destination) || link.destination.startsWith('//'))
        continue;
      const boundary = link.destination.search(/[?#]/),
        raw = boundary < 0 ? link.destination : link.destination.slice(0, boundary),
        suffix = boundary < 0 ? '' : link.destination.slice(boundary);
      let decoded: string;
      try {
        decoded = decodeURIComponent(raw);
      } catch {
        throw new Refused(`invalid encoded artifact link: ${link.destination}`);
      }
      const destination = !decoded
        ? name
        : decoded.startsWith('/')
          ? path.posix.normalize(decoded.slice(1))
          : path.posix.normalize(path.posix.join(path.posix.dirname(name), decoded));
      relativeName(destination);
      if (name === destinations.get('artifact.public-docs')) guardPublicLink(destination, config);
      const existing = fileBytes(root, destination),
        target = planned.get(destination) ?? existing?.toString('utf8');
      if (target === undefined) {
        result.unresolved.push(`${name}: missing local link ${link.destination}`);
        continue;
      }
      if (!planned.has(destination)) inputs[destination] = digest(existing!);
      const fragment = suffix.match(/#(.*)$/)?.[1];
      if (fragment && !headingSlugs(target).has(decodeURIComponent(fragment)))
        result.unresolved.push(`${name}: missing heading fragment ${link.destination}`);
    }
  if (result.unresolved.length) return result;
  if (options.discoveryOnly) {
    result.ready = true;
    return result;
  }
  const plan: MigrationPlan = {
    authoringVersion: 2,
    product: 'stavel',
    schemaVersion: 2,
    id: '',
    root,
    frameworkVersion: distribution.version,
    profileVersion: `${config.id ?? 'default'}@${config.version ?? 1}`,
    mode: 'adopt',
    track: 'existing',
    projectName: options.facts.title || product.id,
    alignment: options.alignment,
    decisions: {
      artifacts: selection.artifacts.map((artifact) => artifact.id),
      obligations,
      owner: owner.id,
      product: product.id,
    },
    inputs,
    operations,
    diagnostics: [],
    createdAt: new Date().toISOString(),
  };
  plan.id = planDigest(plan);
  result.plan = plan;
  result.ready = true;
  return result;
}

export function createArtifactPlan(options: ArtifactPreviewOptions): MigrationPlan {
  const preview = previewArtifacts(options);
  if (preview.ready && options.discoveryOnly)
    throw new Refused(
      'artifact inputs unresolved for application: read-only discovery issues no plan; ' +
        'align the selected decisions and request a regular preview',
    );
  if (!preview.ready || !preview.plan)
    throw new Refused(`artifact inputs unresolved: ${preview.unresolved.join('; ')}`);
  return preview.plan;
}
