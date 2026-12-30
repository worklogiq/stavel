import path from 'node:path';
import {
  resolveDocumentMetadata,
  requireAuthority,
} from '../markdown/document-metadata.service.js';
import {
  Refused,
  fileBytes,
  fileHash,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { renameDocument, fixedFilenames } from '../naming/naming.service.js';
import { ownerReference } from './references.service.js';
import { parseMarkdownWork } from './markdown-record.service.js';
import type { WorkReport } from './work.types.js';
import type { WorkArchiveInput, WorkArchiveOptions } from './archive.types.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import type { FrameworkConfig } from '../framework.types.js';

export function archivePolicy(config: FrameworkConfig) {
  const archive = config.documentation?.archive;
  const rawRoot = archive?.root ?? 'docs/internal/_archive';
  if (typeof rawRoot !== 'string')
    throw new Refused('documentation.archive.root must be a relative path');
  const list = (value: unknown, fallback: string[], label: string): string[] => {
    const selected = value ?? fallback;
    if (
      !Array.isArray(selected) ||
      !selected.length ||
      selected.some((entry) => typeof entry !== 'string' || !entry.trim())
    )
      throw new Refused(`documentation.archive.${label} must be a nonempty text array`);
    return selected;
  };
  if (
    archive?.historicalHeading !== undefined &&
    (typeof archive.historicalHeading !== 'string' ||
      !archive.historicalHeading.trim() ||
      /[\r\n]/.test(archive.historicalHeading))
  )
    throw new Refused('documentation.archive.historicalHeading must be a single-line heading');
  return {
    root: relativeName(rawRoot),
    states: list(archive?.allowedStates, ['complete', 'deprecated'], 'allowedStates'),
    audiences: list(archive?.allowedAudiences, ['internal'], 'allowedAudiences'),
  };
}

export function selectArchiveWork(report: WorkReport, id: string, ownerId?: string) {
  if (typeof id !== 'string' || !id.trim())
    throw new Refused('work archive requires --id or input.id');
  const entries = report.items.filter(
    (entry) =>
      entry.item.id.toLowerCase() === id.toLowerCase() &&
      (!ownerId || entry.capabilityId === ownerId),
  );
  if (entries.length !== 1)
    throw new Refused(
      entries.length
        ? `ambiguous work identity ${id}; select --capability / input.ownerId`
        : `unknown work identity ${id}${ownerId ? ` under ${ownerId}` : ''}`,
    );
  return entries[0]!;
}

export function archiveRecordPath(report: WorkReport, entry: WorkReport['items'][number]): string {
  return report.backend === 'markdown' && !entry.item.historicalReadOnly
    ? entry.sourceFile
    : ownerReference(report.target, entry.sourceFile, entry.item.record);
}

export function archiveMapping(
  options: WorkArchiveOptions,
  record: string,
  originalCapture?: { id: string; path: string },
): Record<string, string> {
  const { config } = options.resolution;
  const archive = archivePolicy(config).root;
  const companions = options.input.companions ?? [];
  if (!Array.isArray(companions))
    throw new Refused('archive companions must be an array of explicit Markdown paths');
  const sources = [record, ...companions.map(relativeName)];
  validateDestinations(sources);
  const roots = [
    ...new Set([
      ...(config.documentation?.roots ?? ['docs/internal']),
      ...(workOptionsForConfiguration(options.root, config).roots ?? []),
    ]),
  ]
    .map(relativeName)
    .sort((a, b) => b.length - a.length);
  const mapping: Record<string, string> = {};
  for (const name of sources) {
    if (!name.endsWith('.md') || fixedFilenames.has(path.posix.basename(name)))
      throw new Refused(
        `archive selects individual Markdown work/companion documents, not host authority: ${name}`,
      );
    if (name === archive || name.startsWith(`${archive}/`))
      throw new Refused(
        `already in archive without a matching checked work archive event: ${name}`,
      );
    const root = roots.find((root) => name.startsWith(`${root}/`));
    if (!root) throw new Refused(`archive source has no configured documentation root: ${name}`);
    const original = fileBytes(options.root, name);
    if (!original) throw new Refused(`archive source unavailable: ${name}`);
    if (
      name !== record &&
      (parseMarkdownWork(original.toString('utf8'), name) ||
        (name !== originalCapture?.path &&
          /<!-- stavel:(?:idea|task|defect)\b/.test(original.toString('utf8'))))
    )
      throw new Refused(
        `companion has its own work/capture identity; archive it separately: ${name}`,
      );
    const destination = `${archive}/${name.slice(root.length + 1)}`;
    const naming = config.documentation?.naming;
    if (
      naming &&
      renameDocument(destination, naming, config.documentation?.kinds, true) !== destination
    )
      throw new Refused(
        `archive preserves filenames; align configured naming before moving ${name}`,
      );
    if (fileHash(options.root, destination) !== null)
      throw new Refused(`archive collision: ${destination}`);
    mapping[name] = destination;
  }
  validateDestinations(Object.values(mapping));
  return mapping;
}

export function archiveDocumentState(
  options: WorkArchiveOptions,
  text: string,
  name: string,
): string | undefined {
  const config = options.resolution.config.documentation;
  const parsed = resolveDocumentMetadata(text, name, config);
  requireAuthority(parsed);

  const current = parsed.data.state;
  const policy = archivePolicy(options.resolution.config);
  const audience = parsed.data.audience ?? 'internal';
  if (!policy.audiences.includes(String(audience)))
    throw new Refused(`${name}: audience is not allowed in the selected archive`);
  if (current === undefined) return;
  if (typeof current !== 'string') throw new Refused(`${name}: lifecycle state must be text`);
  const allowed = policy.states;
  const vocabulary = config?.states ?? ['draft', 'accepted', 'active', 'complete', 'deprecated'];
  const candidates = allowed.filter((state) => state !== 'complete' && vocabulary.includes(state));
  const selected =
    options.input.documentState ??
    (current === 'complete' && allowed.includes('complete')
      ? 'complete'
      : candidates.includes('deprecated')
        ? 'deprecated'
        : candidates.length === 1
          ? candidates[0]
          : undefined);
  if (!selected || !allowed.includes(selected) || !vocabulary.includes(selected))
    throw new Refused(
      `${name}: select input.documentState from configured historical states: ${candidates.join(', ')}`,
    );
  if (selected === 'complete' && current !== 'complete')
    throw new Refused(`${name}: physical archival cannot assert completion`);
  return selected;
}

export function validateArchiveInput(input: WorkArchiveInput): void {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (key) =>
        !['id', 'ownerId', 'companions', 'replacement', 'documentState', 'instruction'].includes(
          key,
        ),
    )
  )
    throw new Refused(
      'unsupported work archive input; use id, ownerId, companions, replacement, documentState, instruction',
    );
  if (typeof input.instruction !== 'string' || !input.instruction.trim())
    throw new Refused(
      'archive requires an explicit instruction/source; use --instruction or input.instruction',
    );
  if (input.ownerId !== undefined && (typeof input.ownerId !== 'string' || !input.ownerId.trim()))
    throw new Refused('archive ownerId must be nonempty text');
  if (
    input.companions !== undefined &&
    (!Array.isArray(input.companions) || input.companions.some((name) => typeof name !== 'string'))
  )
    throw new Refused('archive companions must be an array of explicit Markdown paths');
  if (
    input.documentState !== undefined &&
    (typeof input.documentState !== 'string' || !input.documentState.trim())
  )
    throw new Refused('archive documentState must be nonempty text');
  if (
    input.replacement !== undefined &&
    (!input.replacement ||
      typeof input.replacement !== 'object' ||
      Array.isArray(input.replacement) ||
      typeof input.replacement.id !== 'string' ||
      !input.replacement.id.trim() ||
      (input.replacement.ownerId !== undefined &&
        (typeof input.replacement.ownerId !== 'string' || !input.replacement.ownerId.trim())) ||
      Object.keys(input.replacement).some((key) => !['id', 'ownerId'].includes(key)))
  )
    throw new Refused('replacement must select an existing id and optional ownerId');
}
