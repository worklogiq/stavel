import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';
import {
  requireAuthority,
  resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { documentFilename } from '../naming/naming.service.js';
import type {
  CreateTrackedIssueOptions,
  ExternalIssueReference,
  ExternalReferencesOptions,
  IssueReceiptReconciliationOptions,
  IssueTrackingPolicy,
  PrepareIssueDraftOptions,
} from './issue-tracking.types.js';

export type {
  ExternalIssueReference,
  IssueDraft,
  IssueTrackingPolicy,
} from './issue-tracking.types.js';

import { normalizeReference } from './association-identity.service.js';
import { projectAssociations } from './association-projection.service.js';

export function validateExternalReferences(value: unknown): ExternalIssueReference[] {
  if (!Array.isArray(value)) throw new Refused('external references must be an array');
  const identities = new Set<string>();
  return value.map((entry) => {
    if (
      !entry ||
      typeof entry !== 'object' ||
      Object.keys(entry).some((key) => !['provider', 'id', 'url', 'relationship'].includes(key))
    )
      throw new Refused('invalid external reference fields');
    for (const key of ['provider', 'id', 'url'])
      if (typeof entry[key] !== 'string' || !entry[key].trim() || /[\0\r\n]/.test(entry[key]))
        throw new Refused(`external reference ${key} must be nonempty single-line text`);
    if (
      entry.relationship !== undefined &&
      (typeof entry.relationship !== 'string' || !entry.relationship.trim())
    )
      throw new Refused('external reference relationship must be text');
    let url: URL;
    try {
      url = new URL(entry.url);
    } catch {
      throw new Refused('external reference URL is invalid');
    }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
      throw new Refused('external references require HTTP(S) URLs without credentials');
    const { relationship: _relationship, ...ref } = entry;
    const identity =
      entry.provider === 'github' || /github\.com/i.test(entry.url)
        ? normalizeReference(ref).key
        : jsonText([entry.provider, url.origin, entry.id]);
    if (identities.has(identity)) throw new Refused('duplicate external issue identity');
    identities.add(identity);
    return { ...entry };
  });
}

/** No network, target writes or invented provider selection. Unanswered differs from disabled. */
export function prepareIssueDraft(options: PrepareIssueDraftOptions) {
  const root = targetRoot(options.root);
  if (!['idea', 'task'].includes(options.workflow))
    throw new Refused('issue workflow must be idea or task');
  for (const key of ['title', 'text', 'requestId'] as const)
    if (typeof options[key] !== 'string' || !options[key].trim() || options[key].includes('\0'))
      throw new Refused(`issue ${key} is required`);
  if (
    /[\r\n]/.test(options.title) ||
    options.requestId.length > 256 ||
    /[\r\n]/.test(options.requestId)
  )
    throw new Refused('issue title/requestId must be bounded single-line text');
  const distribution = locateDistribution(options.sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    explicitConfig: options.config,
  });
  const configured = resolution.config.workflow?.issueTracking as
    Record<string, IssueTrackingPolicy> | undefined;
  // Named bindings do not turn the legacy draft operation into dispatch authority.
  const policy = configured?.[options.workflow];
  if (!policy || policy.enabled === undefined)
    return {
      state: 'input-required' as const,
      enabled: false,
      questions: [
        {
          id: `workflow.issueTracking.${options.workflow}`,
          prompt:
            'Enable external issue tracking for ' +
            options.workflow.toUpperCase() +
            '? Default effect is disabled. Select a provider/project/template ' +
            'only if enabled.',
        },
      ],
    };
  if (
    typeof policy.enabled !== 'boolean' ||
    Object.keys(policy).some(
      (key) => !['enabled', 'provider', 'project', 'template', 'destinations'].includes(key),
    )
  )
    throw new Refused('invalid issue tracking policy');
  if (!policy.enabled) return { state: 'disabled' as const, enabled: false, questions: [] };
  if (!policy.provider?.trim() || !policy.project?.trim())
    return {
      state: 'input-required' as const,
      enabled: true,
      questions: [
        {
          id: 'issueTracking.destination',
          prompt:
            'Select the external provider and project; credentials stay outside repository documents.',
        },
      ],
    };
  const packagedTemplate = `docs/internal/templates/execution/${options.workflow}-issue.template.md`;
  const manifest = policy.template ? null : loadManifest(root);
  const internalRoot = String(
    manifest?.framework_path ?? resolution.config.documentation?.roots?.[0] ?? 'docs/internal',
  );
  const naming = resolution.config.documentation?.naming;
  const defaultFilename = naming
    ? documentFilename(`${options.workflow}-issue`, 'template', naming)
    : `${options.workflow}-issue.template.md`;
  const templateName = policy.template
    ? relativeName(policy.template)
    : relativeName(`${internalRoot}/templates/execution/${defaultFilename}`);
  const repositoryBytes = fileBytes(root, templateName);
  if (!policy.template && manifest && !repositoryBytes)
    throw new Refused(`installed editable issue template is missing: ${templateName}`);
  const bytes =
    repositoryBytes ?? (policy.template ? null : fileBytes(distribution.root, packagedTemplate));
  if (!bytes?.length) throw new Refused(`issue template missing or empty: ${templateName}`);
  const values: Record<string, string> = {
    TITLE: options.title,
    TEXT: options.text,
    REQUEST_ID: options.requestId,
    PROJECT: policy.project,
  };
  const template = bytes.toString('utf8');
  const metadata = resolveDocumentMetadata(template, templateName, resolution.config.documentation);
  requireAuthority(metadata);
  const body = (
    metadata.format === 'comment'
      ? template.replace(/<!-- mdcomposer:meta[\s\S]*?-->\s*/, '')
      : template
  ).replace(/\{\{([A-Z_]+)\}\}/g, (token, key) => values[key] ?? token);
  if (/\{\{[^}]+\}\}/.test(body)) throw new Refused('issue template has unresolved fields');
  return {
    state: 'ready' as const,
    workflow: options.workflow,
    provider: policy.provider,
    project: policy.project,
    title: options.title,
    body,
    requestId: options.requestId,
  };
}

/** Read historical receipts. This callback contract cannot attest a durable dispatch claim. */
export async function createTrackedIssue(options: CreateTrackedIssueOptions) {
  const root = targetRoot(options.root);
  if (options.authorization.confirmed !== true || !options.authorization.source?.trim())
    throw new Refused('external creation requires explicit scoped authorization');
  if (options.draft.state !== 'ready') throw new Refused('external issue draft is not ready');
  const identity = digest(
    jsonText({
      workflow: options.draft.workflow,
      provider: options.draft.provider,
      project: options.draft.project,
      requestId: options.draft.requestId,
    }),
  );
  const name = `.stavel/issues/${identity}.json`;
  const fingerprint = digest(jsonText(options.draft));
  const existing = fileBytes(root, name);
  if (existing) {
    let receipt;
    try {
      receipt = JSON.parse(existing.toString('utf8'));
    } catch {
      throw new Refused('issue receipt is invalid; reconcile it before retry');
    }
    if (receipt.fingerprint !== fingerprint)
      throw new Refused('issue request ID conflicts with its recorded draft');
    if (receipt.state !== 'complete')
      throw new Refused(
        'issue creation outcome is uncertain; reconcile provider evidence ' +
          'instead of retrying creation',
      );
    return validateExternalReferences([receipt.reference])[0];
  }
  throw new Refused(
    'new issue creation requires a designated protected writer; use tracking export',
  );
}

/** Resolve an uncertain request only from explicitly supplied provider evidence. No create/retry. */
export function planIssueReceiptReconciliation(options: IssueReceiptReconciliationOptions) {
  const root = targetRoot(options.root);
  if (!options.source?.trim())
    throw new Refused('issue reconciliation requires actual provider evidence/source');
  const reference = validateExternalReferences([options.reference])[0];
  if (reference.provider !== options.draft.provider)
    throw new Refused('reconciliation provider differs from the pending draft');
  const identity = digest(
    jsonText({
      workflow: options.draft.workflow,
      provider: options.draft.provider,
      project: options.draft.project,
      requestId: options.draft.requestId,
    }),
  );
  const name = `.stavel/issues/${identity}.json`;
  const fingerprint = digest(jsonText(options.draft));
  const bytes = fileBytes(root, name);
  if (!bytes) throw new Refused('pending issue receipt is missing');
  let receipt;
  try {
    receipt = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused('issue receipt is invalid');
  }
  if (
    receipt.schemaVersion !== 1 ||
    receipt.state !== 'pending' ||
    receipt.fingerprint !== fingerprint
  )
    throw new Refused('select the exact pending draft for reconciliation');
  return mutationPlan({
    root,
    alignment: { confirmed: true, instruction: options.source },
    inputs: { [name]: digest(bytes) },
    changes: [
      {
        path: name,
        content: jsonText({
          schemaVersion: 1,
          state: 'complete',
          fingerprint,
          reference,
          reconciliationSource: options.source,
        }),
        reason: 'Reconcile uncertain issue creation from reviewed provider evidence without replay',
      },
    ],
  });
}

/** Plan a preserving metadata amendment; work.tracker keeps its local-path meaning. */
export function planExternalReferences(options: ExternalReferencesOptions) {
  const root = targetRoot(options.root),
    name = relativeName(options.path);
  contained(root, name);
  const field = options.field ?? 'externalIssues';
  if (
    !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field) ||
    [
      'title',
      'kind',
      'state',
      'audience',
      'owner',
      'updated',
      'acceptance',
      'tracker',
      'associationReview',
      'associations',
      'tombstones',
      '__proto__',
      'prototype',
      'constructor',
    ].includes(field)
  )
    throw new Refused(
      'external reference field must be distinct from lifecycle/local tracker metadata',
    );
  const references = validateExternalReferences(options.references);
  const bytes = fileBytes(root, name);
  if (!bytes || !name.endsWith('.md')) throw new Refused('select an existing Markdown document');
  const content = bytes.toString('utf8');
  if (!Buffer.from(content).equals(bytes))
    throw new Refused('Metadata amendment requires valid UTF-8.');
  const distribution = locateDistribution();
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const docs = resolution.config.documentation;
  const record = resolveDocumentMetadata(content, name, docs);
  if (record.format !== 'comment' || record.issues.some((m) => m.startsWith('Multiple mdcomposer')))
    throw new Refused('external reference amendment requires exactly one comment metadata block');
  if (record.issues.some((m) => /unique/i.test(m))) throw new Refused('duplicate metadata field');
  requireAuthority(record);
  if (
    [record.acceptanceField, docs?.metadata?.acceptedRequires, docs?.metadata?.activeRequires].some(
      (key) => typeof key === 'string' && key.split('.')[0] === field,
    )
  )
    throw new Refused('External references cannot replace authority.');
  const { native, managedSources, context } = projectAssociations({ root });
  if (managedSources.has(name) && context.fields.includes(field))
    throw new Refused('managed association source requires reviewed work association operation');
  const after = editDocumentMetadata(content, { [field]: references }, docs);
  return mutationPlan({
    root,
    alignment: { confirmed: true, instruction: options.source },
    inputs: {
      ...resolution.inputs,
      ...Object.fromEntries(native.sources.map((entry) => [entry.path, entry.sha256])),
      [name]: digest(bytes),
    },
    changes: [
      {
        path: name,
        content: after,
        reason:
          'Attach caller-reviewed external issue references while preserving ' +
          'unrelated metadata and body',
      },
    ],
  });
}
