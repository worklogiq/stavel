import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { FileTransition, MigrationPlan } from '../framework.types.js';
import type { Journal } from './migration.types.js';

export const filesystemKey = (name: string): string =>
  process.platform === 'win32' ? name.normalize('NFC').toLowerCase() : name;

export function plannedAfter(
  plan: Pick<MigrationPlan, 'operations' | 'successorSelection'>,
): Array<{ path: string; content: string | null; beforePath?: string }> {
  const after = new Map<string, { path: string; content: string | null; beforePath?: string }>();
  for (const operation of plan.operations)
    if (operation.kind === 'move')
      after.set(filesystemKey(operation.from!), { path: operation.from!, content: null });
  for (const operation of plan.operations) {
    const caseOnly =
      operation.kind === 'move' &&
      operation.from !== operation.path &&
      filesystemKey(operation.from!) === filesystemKey(operation.path);
    after.set(filesystemKey(operation.path), {
      path: operation.path,
      content: operation.kind === 'delete' ? null : operation.content!,
      ...(caseOnly ? { beforePath: operation.from } : {}),
    });
  }
  const tracker = plan.successorSelection?.trackerPath;
  // Publish a pack lock only after the exact content it identifies. Keep the
  // successor tracker last. Recovery replays the original journal's file order.
  const priority = (item: { path: string; content: string | null }) => {
    if (item.path === tracker) return 2;
    return item.path === '.stavel-config/philosophies.lock.json' && item.content !== null ? 1 : 0;
  };
  return [...after.values()].sort(
    (a, b) => priority(a) - priority(b) || a.path.localeCompare(b.path, 'en'),
  );
}

export function transitionsFor(plan: MigrationPlan): FileTransition[] {
  return plannedAfter(plan).map((item) => {
    const source = item.beforePath ?? item.path,
      bytes = fileBytes(plan.root, source);
    if ((bytes === null ? null : digest(bytes)) !== plan.inputs[source])
      throw new Refused(`snapshot source changed after preflight: ${source}`);
    return {
      path: item.path,
      ...(item.beforePath ? { beforePath: item.beforePath } : {}),
      before: bytes?.toString('base64') ?? null,
      after: item.content,
    };
  });
}

export const encodedHash = (content: string | null): string | null =>
  content === null ? null : digest(Buffer.from(content, 'base64'));

export function exactFilename(root: string, name: string): boolean {
  const absolute = contained(root, name);
  return (
    fs.existsSync(path.dirname(absolute)) &&
    fs.readdirSync(path.dirname(absolute)).includes(path.basename(absolute))
  );
}

export function snapshotHash(journal: Journal): string {
  return digest(
    jsonText({
      planId: journal.plan.id,
      files: journal.files,
      directoryInputs: journal.directoryInputs,
      ...(journal.recoveryContext === undefined
        ? {}
        : { recoveryContext: journal.recoveryContext }),
    }),
  );
}

export function recoveryContext(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused('migration recovery context must be a JSON object');
  try {
    const normalized: unknown = JSON.parse(jsonText(value));
    if (!normalized || typeof normalized !== 'object' || Array.isArray(normalized))
      throw new Error('not an object');
    return normalized as Record<string, unknown>;
  } catch {
    throw new Refused('migration recovery context must be serializable JSON');
  }
}

export function directoryInputs(root: string, files: FileTransition[]): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  for (const file of files)
    for (const filename of [file.path, ...(file.beforePath ? [file.beforePath] : [])]) {
      let directory = path.posix.dirname(filename);
      while (directory !== '.') {
        result[directory] = fs.existsSync(contained(root, directory));
        directory = path.posix.dirname(directory);
      }
    }
  return result;
}
