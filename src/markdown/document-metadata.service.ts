import { headings, parseMetadata } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { digest, Refused } from '../filesystem/filesystem.service.js';
import { splitDocumentStem } from '../naming/document-kinds.service.js';

type Documentation = {
  roots?: string[];
  metadata?: Record<string, unknown>;
  kinds?: string[];
  defaultAudience?: unknown;
  audiences?: unknown;
};

export function documentText(bytes: Buffer, name: string): string {
  const text = bytes.toString('utf8');
  if (!Buffer.from(text).equals(bytes))
    throw new Refused(name + ': document requires exact UTF-8 bytes. Read only.');
  return text;
}

function mappedState(source: string, docs: Documentation | undefined, issues: string[]) {
  const mapping = docs?.metadata?.statusMappings as
    { version: number; states?: Record<string, string> } | undefined;
  const states = mapping?.version === 1 ? mapping.states : undefined;
  const original = source.toLowerCase();
  const mapped = states && Object.hasOwn(states, source) ? states[source] : original;
  const protectedClaim =
    original === 'accepted' ||
    (original === 'active' && docs?.metadata?.activeRequires !== undefined);
  if (protectedClaim && mapped !== original)
    issues.push('Cannot discard a legacy acceptance claim by status mapping.');
  return mapped;
}

const exchange = ['title', 'kind', 'state', 'audience', 'owner', 'updated'];
export function metadataAt(data: Record<string, unknown>, field: string): unknown {
  return field
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === 'object' && Object.hasOwn(value, key)
          ? (value as Record<string, unknown>)[key]
          : undefined,
      data,
    );
}

export function documentAudience(name: string, docs?: Documentation) {
  const publicRoot = docs?.roots ? docs.roots[1] : 'docs/public';
  if (Array.isArray(docs?.audiences) && docs.audiences.length === 1)
    return String(docs.audiences[0]);
  if (publicRoot && name.startsWith(publicRoot + '/')) return 'public';
  return String(docs?.defaultAudience ?? 'internal');
}

export function documentKind(name: string, docs?: Documentation) {
  const suffix = splitDocumentStem(path.posix.basename(name, '.md')).kind;
  const aliases = docs?.metadata?.kindAliases as Record<string, string> | undefined;
  return aliases && Object.hasOwn(aliases, suffix) ? aliases[suffix] : suffix;
}

// Confirm legacy lines are Markdown, outside fenced examples and HTML blocks.
// Preserve source offsets while asking mdcomposer to classify possible controls.
function legacyStatus(text: string, issues: string[]) {
  const lines = [
    ...text.matchAll(/^Status:[ \t]*([a-z][a-z0-9_-]*)(?:\/([a-z][a-z0-9_-]*))?\b.*$/gim),
  ];
  if (!lines.length) return;
  const projection = text.replace(/^Status:/gim, '###### ');
  const active = new Set(headings(projection).map((h) => h.start));
  const claims = lines.filter((line) => active.has(line.index!));
  if (claims.length > 1) issues.push('Ambiguous legacy Status declarations.');
  return claims[0];
}

function statusFields(text: string, docs: Documentation | undefined, issues: string[]) {
  const result: Record<string, unknown> = Object.create(null);
  if (!/^##[ \t]+Status[ \t]*\r?$/im.test(text)) return result;
  const sections = headings(text).filter(
    (h) => h.depth === 2 && /^##[ \t]+Status[ \t]*$/i.test(text.slice(h.start, h.end)),
  );
  if (!sections.length) return result;
  if (sections.length > 1) issues.push('Ambiguous legacy Status blocks.');
  const block = parseMetadata(text.slice(sections[0].start));
  if (!block.hasMetadata) return result;
  issues.push(...block.issues);
  const mapping = docs?.metadata?.statusMappings as
    | {
        version: number;
        fields: Record<string, string>;
        states?: Record<string, string>;
      }
    | undefined;
  if (mapping?.version !== 1 || !mapping.fields) {
    issues.push('Legacy Status needs a version 1 statusMappings selection. Read only.');
    return result;
  }
  for (const [field, key] of Object.entries(mapping.fields)) {
    if (!Object.hasOwn(block.data, field)) continue;
    if (Object.hasOwn(result, key)) issues.push('Ambiguous legacy field: ' + key);
    const value = block.data[field];
    result[key] =
      key === 'state' && typeof value === 'string' ? mappedState(value, docs, issues) : value;
  }
  return result;
}

export function resolveDocumentMetadata(text: string, name: string, documentation?: Documentation) {
  const content = text.replace(/^\uFEFF/, '');
  const parsed = parseMetadata(content);
  const issues = [...parsed.issues];
  const front = /^---\r?\n/.test(content);
  const comment = parsed.hasMetadata && /<!-- mdcomposer:meta/.test(content);
  if (front && comment) issues.push('Ambiguous metadata. Choose one header representation.');
  const data: Record<string, unknown> = front || comment ? { ...parsed.data } : {};
  const legacy = statusFields(content, documentation, issues);
  const declaration = legacyStatus(content, issues);
  const status = declaration?.[1] && mappedState(declaration[1], documentation, issues);
  // Execution progress is orthogonal to draft/accepted document authority.
  const executionStatus =
    status && ['planned', 'in-progress', 'blocked', 'partial', 'not-started'].includes(status)
      ? status
      : undefined;
  const implementationStatus = executionStatus ? declaration?.[2]?.toLowerCase() : undefined;
  const history = documentation?.metadata?.historicalPlanning as
    Record<string, { sha256: string; source: string }> | undefined;
  const decision = history && Object.hasOwn(history, name) ? history[name] : undefined;
  const historicalPlanning =
    decision &&
    declaration?.[1]?.toLowerCase() === 'draft' &&
    status === 'draft' &&
    data.state === 'complete' &&
    data.kind === 'execution-plan' &&
    decision.source?.trim() &&
    decision.sha256 === digest(text)
      ? { state: status, source: decision.source, sha256: decision.sha256 }
      : undefined;
  if (decision && !historicalPlanning)
    issues.push('Historical planning decision no longer matches this source.');
  const claim = executionStatus || historicalPlanning ? undefined : status;
  if (claim && legacy.state !== undefined && claim !== legacy.state)
    issues.push('Conflicting legacy Status claims.');
  if (claim) legacy.state = claim;
  const format = front
    ? 'frontmatter'
    : comment
      ? 'comment'
      : Object.keys(legacy).length || parsed.hasMetadata
        ? 'legacy'
        : 'absent';
  const provenance: Record<string, string> = Object.fromEntries(
    Object.keys(data).map((k) => [k, format]),
  );
  for (const [key, value] of Object.entries(legacy)) {
    if (Object.hasOwn(data, key) && data[key] !== value)
      issues.push('Conflicting Status and metadata: ' + key);
    else if (!Object.hasOwn(data, key)) {
      data[key] = value;
      provenance[key] = 'legacy';
    }
  }
  const policy = documentation?.metadata;
  const aliases = policy?.kindAliases as Record<string, string> | undefined;
  if (aliases) {
    const key = String(data.kind ?? splitDocumentStem(path.posix.basename(name, '.md')).kind);
    if (Object.hasOwn(aliases, key)) {
      data.kind = aliases[key];
      provenance.kind = (provenance.kind ?? 'filename') + ' via ' + key;
    }
  }
  const required = policy?.requiredFields ?? policy?.required ?? exchange;
  if (!Array.isArray(required) || required.some((k) => typeof k !== 'string' || !k.trim()))
    throw new Refused('configured document metadata requirements must be an array of field paths');
  const missing = (field: string) => {
    const value = metadataAt(data, field);
    return value == null || (typeof value === 'string' && !value.trim());
  };
  const acceptanceField =
    data.state === 'active' && policy?.activeRequires !== undefined
      ? policy.activeRequires
      : (policy?.acceptedRequires ?? 'acceptance');
  if (typeof acceptanceField !== 'string' || !acceptanceField.trim())
    throw new Refused(
      'documentation.metadata.acceptedRequires or activeRequires must name a nonempty authority field',
    );
  const acceptanceRequired =
    data.state === 'accepted' || (data.state === 'active' && policy?.activeRequires !== undefined);
  const authority = metadataAt(data, acceptanceField);
  const acceptanceMissing =
    acceptanceRequired &&
    (typeof authority !== 'string' ||
      !authority.trim() ||
      /^(?:pending\b|unknown\b|tbd\b|n\/a$|none$|accepted$|true$|false$|\{\{)/i.test(
        authority.trim(),
      ));
  const suggestedAudience = documentAudience(name, documentation);
  if (
    name &&
    data.audience &&
    documentation?.roots?.[1] &&
    name.startsWith(documentation.roots[1] + '/') &&
    data.audience !== suggestedAudience
  )
    issues.push('Declared audience conflicts with the configured public root.');
  return {
    data,
    raw: parsed.data,
    legacy,
    executionStatus,
    implementationStatus,
    historicalPlanning,
    statusOffset: !claim
      ? undefined
      : declaration?.index === undefined
        ? undefined
        : declaration.index + text.length - content.length,
    format,
    hasMetadata: parsed.hasMetadata,
    issues,
    provenance,
    localMissing: (required as string[]).filter(missing),
    exchangeMissing: exchange.filter(missing),
    acceptanceField,
    acceptanceRequired,
    acceptanceMissing,
    suggestedAudience,
  };
}

export function requireAuthority(record: ReturnType<typeof resolveDocumentMetadata>) {
  if (record.issues.length)
    throw new Refused('Invalid or ambiguous metadata: ' + record.issues.join('; '));
  if (record.acceptanceMissing)
    throw new Refused('An actual acceptance record is required in ' + record.acceptanceField);
}
