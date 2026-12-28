import path from 'node:path';
import { Refused, contained, fileHash, posix } from '../filesystem/filesystem.service.js';
import { text } from './work.schema.js';
import type { ProjectedWorkFiles, WorkItem } from './work.types.js';

export function resolveReference(target: string, sourceFile: string, reference: string): string {
  return ownerReference(target, sourceFile, reference);
}

export function ownerReference(target: string, sourceFile: string, reference: string): string {
  text(reference, `${sourceFile} reference`);
  const file = reference.split('#')[0]!;
  if (!file || path.win32.isAbsolute(file) || /^[\\/]/.test(file) || /[:\0\r\n]/.test(file))
    throw new Refused(`${sourceFile}: invalid owning-record reference: ${reference}`);
  const result = posix(
    path.relative(target, path.resolve(path.dirname(contained(target, sourceFile)), file)),
  );
  contained(target, result);
  return result;
}

export function validateReferences(
  target: string,
  sourceFile: string,
  item: WorkItem,
  projected?: ProjectedWorkFiles,
): Record<string, string | null> {
  const inputs: Record<string, string | null> = {};
  for (const field of ['record', 'tracker', 'sourceIdea'])
    if (item[field] !== undefined) {
      const name = ownerReference(target, sourceFile, item[field] as string);
      inputs[name] = fileHash(target, name);
      if ((!projected || !Object.hasOwn(projected, name)) && inputs[name] === null)
        throw new Refused(`${sourceFile}: ${field} source is unavailable`);
    }
  return inputs;
}
