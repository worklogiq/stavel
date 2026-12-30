import { documentText } from '../markdown/document-metadata.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { sourceInventory } from '../effects/source-inventory.service.js';
import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import {
  archiveReferenceChanges,
  archivedMetadata,
} from '../lifecycle/archive-documents.service.js';
import { archiveOwnerReferences } from '../lifecycle/archive-owners.service.js';
import { renderArchiveReferences } from '../lifecycle/archive-references.service.js';
import { transformOutsideEvidence } from '../lifecycle/source-reference.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { archiveRetainedWorkLocations } from './retained-locations.service.js';
import {
  parseMarkdownWork,
  replaceMarkdownWork,
  rebaseMarkdownWorkReferences,
} from './markdown-record.service.js';
import { readWork } from './reader.service.js';
import {
  archiveDocumentState,
  archiveMapping,
  archivePolicy,
  archiveRecordPath,
  selectArchiveWork,
  validateArchiveInput,
} from './archive-selection.service.js';
import { outsideCaptureIdentity } from './archive-text.service.js';
import type { WorkArchiveFacts, WorkArchiveOptions } from './archive.types.js';
import { plain } from './work.schema.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { archiveDiscoveryInputs } from './archive-discovery.service.js';
import { archiveCaptureSource } from './archive-capture.service.js';

/** Standalone work archival uses the same checked writer/recovery contract as packet archival. */
export function planWorkArchive(options: WorkArchiveOptions): MigrationPlan {
  validateArchiveInput(options.input);
  const { root, resolution, input } = options;
  if (targetRoot(resolution.root) !== targetRoot(root))
    throw new Refused('archive configuration belongs to a different repository');
  const work = workOptionsForConfiguration(root, resolution.config);
  const archiveRoot = archivePolicy(resolution.config).root;
  if (fileBytes(root, '.stavel/runtime/writer.lock'))
    throw new Refused(
      'archive has an active or uncertain writer; inspect its journal and ' +
        'use migrate resume/rollback --journal before retrying',
    );
  // Capture discovery before any readers/renderers; additions during planning
  // must refuse, rather than enter a later inventory without being rewritten.
  const inventory = { roots: ['.'], files: sourceInventory(root, ['.']) };
  const report = readWork(work);
  if (!['ready', 'empty'].includes(report.state))
    throw new Refused(
      `work archive needs valid canonical work; recover any interrupted journal first: ${report.issues.join('; ')}`,
    );
  const entry = selectArchiveWork(report, input.id, input.ownerId);
  if (entry.item.historicalReadOnly)
    throw new Refused(
      'retained historical work is immutable; archive its live canonical identity, ' +
        'or use an explicitly preserving migration',
    );
  const record = archiveRecordPath(report, entry);
  if (report.items.some((other) => other !== entry && archiveRecordPath(report, other) === record))
    throw new Refused(
      `shared canonical record has ambiguous work ownership: ${record}; resolve the identities before archival`,
    );
  const inputs = {
    ...resolution.inputs,
    ...Object.fromEntries(report.sources.map((source) => [source.path, source.sha256])),
  };
  const alignment = { confirmed: true, instruction: input.instruction };
  const sourceReferences = [...(report.sourceReferences ?? [])];
  const originalCapture = archiveCaptureSource(report, entry, inputs);
  const previous = entry.item.archive;
  if (previous !== undefined) {
    if (
      !plain(previous) ||
      previous.schemaVersion !== 1 ||
      previous.id !== entry.item.id ||
      previous.ownerId !== entry.capabilityId ||
      !plain(previous.mapping) ||
      !Object.values(previous.mapping).includes(record)
    )
      throw new Refused(
        'unsupported work archive event; an explicit preserving repair is required',
      );
    const previousMapping = previous.mapping;
    for (const [from, to] of Object.entries(previousMapping)) {
      if (
        typeof to !== 'string' ||
        !to.startsWith(`${archiveRoot}/`) ||
        fileHash(root, from) !== null ||
        fileHash(root, to) === null
      )
        throw new Refused(
          'archive retry found incomplete/conflicting placement; use migrate resume/rollback with the original journal',
        );
      inputs[to] = fileHash(root, to);
    }
    if (
      input.companions &&
      jsonText([...input.companions].sort()) !==
        jsonText(
          Object.keys(previousMapping)
            .filter((name) => previousMapping[name] !== record)
            .sort(),
        )
    )
      throw new Refused(
        'archive retry changes companions; restore/rehome requires a separate supported operation',
      );
    if (input.replacement) {
      const replacement = selectArchiveWork(
        report,
        input.replacement.id,
        input.replacement.ownerId,
      );
      if (
        !plain(previous.replacement) ||
        previous.replacement.id !== replacement.item.id ||
        previous.replacement.ownerId !== replacement.capabilityId
      )
        throw new Refused(
          'archive retry changes replacement; use a separate explicit relationship update',
        );
    }
    return mutationPlan({
      root,
      alignment,
      inputs,
      changes: [],
      ...(sourceReferences.length ? { sourceReferences } : {}),
    });
  }
  if (
    entry.item.packetFile ||
    /<!-- stavel:execution\b/.test(documentText(fileBytes(root, record)!, record))
  )
    throw new Refused(
      'packet-backed work must use packet archive; standalone archival does not split delivery authority',
    );
  const mapping = archiveMapping(options, record, originalCapture);
  const occupied = new Set(inventory.files.map((name) => name.normalize('NFC').toLowerCase()));
  for (const destination of Object.values(mapping))
    if (occupied.has(destination.normalize('NFC').toLowerCase()))
      throw new Refused(`archive collision (including case aliases): ${destination}`);
  Object.assign(inputs, archiveDiscoveryInputs(root, Object.values(mapping)));
  for (const other of report.items)
    if (other !== entry && mapping[archiveRecordPath(report, other)])
      throw new Refused('companion is another work authority; archive it through its own identity');
  const replacement = input.replacement
    ? selectArchiveWork(report, input.replacement.id, input.replacement.ownerId)
    : undefined;
  if (
    replacement &&
    replacement.item.id === entry.item.id &&
    replacement.capabilityId === entry.capabilityId
  )
    throw new Refused('replacement must be a distinct existing work identity');
  const replacementPath = replacement ? archiveRecordPath(report, replacement) : undefined;
  if (replacementPath && mapping[replacementPath])
    throw new Refused('replacement cannot be selected for archival');
  const contents = new Map<string, Buffer>();
  for (const name of Object.keys(mapping)) {
    const bytes = fileBytes(root, name)!;
    inputs[name] = digest(bytes);
    const original = documentText(bytes, name);
    const state = archiveDocumentState(options, original, name);
    contents.set(
      name,
      Buffer.from(
        transformOutsideEvidence(original, (text) =>
          outsideCaptureIdentity(text, (body) =>
            archivedMetadata(
              rebaseMarkdownWorkReferences(
                rewriteMarkdownLinks(body, name, mapping[name]!, mapping),
                mapping,
                name,
              ),
              state,
              options.resolution.config.documentation,
            ),
          ),
        ),
      ),
    );
  }
  for (const change of archiveReferenceChanges(
    root,
    record,
    archiveRoot,
    mapping,
    resolution.config,
    inputs,
    new Set(Object.keys(mapping)),
  ))
    contents.set(change.path, Buffer.from(change.content));
  const origin = { workId: entry.item.id, workOwnerId: entry.capabilityId };
  archiveOwnerReferences(
    root,
    resolution.config,
    mapping,
    contents,
    inputs,
    origin,
    options.sourceRoot,
    sourceReferences,
  );
  const facts: WorkArchiveFacts = {
    schemaVersion: 1,
    id: entry.item.id,
    ownerId: entry.capabilityId,
    mapping,
    instruction: input.instruction,
    at: new Date().toISOString(),
    ...(replacement
      ? {
          replacement: {
            id: replacement.item.id,
            ownerId: replacement.capabilityId,
            path: replacementPath!,
          },
        }
      : {}),
  };
  const event = {
    operation: 'archive',
    ...facts,
    performedBy: 'stavel work archive',
    sourceHashes: Object.fromEntries(Object.keys(mapping).map((name) => [name, inputs[name]])),
    note: 'Physical archive only; work lifecycle and implementation status are unchanged.',
  };
  if (report.backend === 'markdown') {
    const text = documentText(contents.get(record)!, record);
    const parsed = parseMarkdownWork(text, record)!;
    parsed.value.archive = facts;
    parsed.value.history.push(event);
    contents.set(record, Buffer.from(replaceMarkdownWork(text, parsed.value, record)));
  } else {
    const bytes = contents.get(entry.sourceFile) ?? fileBytes(root, entry.sourceFile)!;
    const cap = JSON.parse(
      documentText(bytes, entry.sourceFile),
    ) as (typeof report.capabilities)[number]['record'];
    const item = cap.items.find((item) => item.id === entry.item.id)!;
    item.archive = facts;
    item.history = [...(item.history ?? []), event];
    contents.set(entry.sourceFile, Buffer.from(jsonText(cap)));
  }
  renderArchiveReferences(
    root,
    undefined,
    undefined,
    mapping,
    contents,
    inputs,
    sourceReferences,
    origin,
  );
  archiveRetainedWorkLocations(root, resolution.config, mapping, contents, inputs, origin);
  if (
    replacementPath &&
    contents.has(replacementPath) &&
    !contents.get(replacementPath)!.equals(fileBytes(root, replacementPath)!)
  )
    throw new Refused(
      `archive would change the explicitly preserved replacement ${replacementPath}; ` +
        'resolve its incoming links separately first',
    );
  const changes = Object.entries(mapping).flatMap(([from, to]) => [
    {
      path: to,
      content: contents.get(from)!,
      reason:
        'archive standalone record with original capture identity and unchanged work lifecycle',
    },
    {
      path: from,
      content: null,
      reason:
        'remove original only through journaled archive; preserve identity at selected archive path',
    },
  ]);
  for (const [name, content] of contents)
    if (!mapping[name] && !content.equals(fileBytes(root, name)!))
      changes.push({
        path: name,
        content,
        reason: 'rebase current work/references and retain historical proof identities',
      });
  return mutationPlan({
    root,
    alignment,
    inputs,
    changes,
    sourceInventories: [inventory],
    ...(sourceReferences.length ? { sourceReferences } : {}),
  });
}
