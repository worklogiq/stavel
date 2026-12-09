import type { DocsAttestation, ImpactOptions } from './documentation-impact.types.js';
import { matchesAny, posix } from './shared.service.js';
import { parseMetadata } from '@worklogiq/mdcomposer';

export function parseChangesetAttestation(filePath: string, contents: string): DocsAttestation {
  const fields: Record<string, string> = {};
  const errors: string[] = [];
  const body = contents
    .replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*/, '')
    .replace(/<!--\s*mdcomposer:meta\b[\s\S]*?-->/g, '');
  const native = parseMetadata(contents).data.docsImpact;
  if (native && typeof native === 'object' && !Array.isArray(native)) {
    const record = native as Record<string, unknown>;
    for (const [key, value] of Object.entries(record)) {
      const field = (
        {
          domains: 'docs-reviewed',
          needed: 'docs-needed',
          updated: 'docs-updated',
          reason: 'reason',
          tracking: 'tracking',
        } as Record<string, string>
      )[key];
      if (field && (typeof value === 'string' || Array.isArray(value)))
        fields[field] = Array.isArray(value) ? value.join(', ') : value;
    }
  }
  for (const line of body.split(/\r?\n/)) {
    const match = line.match(
      /^\s*(Docs-reviewed|Docs-needed|Docs-updated|Reason|Tracking):\s*(.*?)\s*$/i,
    );
    if (!match) continue;
    const key = match[1].toLowerCase();
    if (Object.hasOwn(fields, key))
      errors.push(`${filePath}: duplicate ${match[1]} attestation field.`);
    fields[key] = match[2];
  }
  const domains = (fields['docs-reviewed'] ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (Object.keys(fields).length) {
    if (!domains.length)
      errors.push(`${filePath}: Docs-reviewed must list at least one docs-impact domain.`);
    const needed = fields['docs-needed']?.toLowerCase();
    if (needed && !['yes', 'no', 'deferred'].includes(needed))
      errors.push(`${filePath}: Docs-needed must be yes, no, or deferred.`);
    if (needed === 'yes' && !fields['docs-updated'])
      errors.push(`${filePath}: Docs-updated is required when Docs-needed is yes.`);
    if (['no', 'deferred'].includes(needed ?? '') && !fields.reason)
      errors.push(`${filePath}: Reason is required when documentation is not updated.`);
    if (needed === 'deferred' && !fields.tracking)
      errors.push(`${filePath}: Tracking is required when documentation is deferred.`);
  }
  return { filePath, domains, fields, errors };
}

export function analyzeDocumentationImpact(changedFiles: string[], options: ImpactOptions = {}) {
  const changed = changedFiles
    .map(posix)
    .filter((file) => !matchesAny(file, options.ignored ?? []));
  const attestations = options.attestations ?? [];
  const errors = attestations.flatMap((attestation) => attestation.errors);
  const warnings: string[] = [];
  const servedDocChanges = changed.filter((file) => matchesAny(file, options.servedDocs ?? []));
  if (
    options.requireChangesetForServedDocs &&
    servedDocChanges.length &&
    !changed.some(
      (file) =>
        file.startsWith('.changeset/') && file.endsWith('.md') && file !== '.changeset/README.md',
    )
  ) {
    warnings.push(
      'Served documentation changed without a Changeset: ' +
        servedDocChanges.join(', ') +
        '. Add a Changeset because docs are a publishable artifact.',
    );
  }
  for (const mapping of options.mappings ?? []) {
    const sources = changed.filter((file) => matchesAny(file, mapping.source));
    const attested = attestations.some(
      (item) =>
        item.domains.includes(mapping.domain) &&
        item.errors.length === 0 &&
        (item.fields['docs-needed']?.toLowerCase() === 'yes'
          ? Boolean(item.fields['docs-updated'])
          : ['no', 'deferred'].includes(item.fields['docs-needed']?.toLowerCase() ?? '')
            ? Boolean(item.fields.reason)
            : false),
    );
    if (sources.length && !changed.some((file) => matchesAny(file, mapping.docs)) && !attested) {
      warnings.push(
        'Docs impact review needed for ' +
          mapping.domain +
          ': changed ' +
          sources.join(', ') +
          ' but no mapped docs changed and no valid documentation-impact attestation was ' +
          'found.',
      );
    }
  }
  return {
    warnings,
    errors: options.strict ? [...errors, ...warnings] : errors,
    attestations,
    servedDocChanges,
  };
}

export type {
  DocsAttestation,
  ImpactMapping,
  ImpactOptions,
} from './documentation-impact.types.js';
