import {
  Refused,
  fileBytes,
  targetRoot,
  writeExclusive,
} from '../filesystem/filesystem.service.js';
import { assembleSkillExport } from './assembly.service.js';
import type { ExportSkillOptions, SkillExportResult } from './export.types.js';

export function exportSkill(options: ExportSkillOptions): SkillExportResult {
  const { files } = assembleSkillExport(options);
  const output = targetRoot(options.output);
  const created: string[] = [];
  const reused: string[] = [];
  for (const [name, content] of files) {
    const existing = fileBytes(output, name);
    if (existing) {
      if (!existing.equals(content))
        throw new Refused(
          `no files written; differing export destination requires review: ${name}`,
        );
      reused.push(name);
    } else created.push(name);
  }
  if (!options.dryRun) {
    for (const name of created) {
      try {
        writeExclusive(output, name, files.get(name)!);
      } catch (error) {
        throw new Refused(
          'export stopped at ' +
            name +
            '; earlier writes may remain, inspect before retrying: ' +
            (error as Error).message,
        );
      }
    }
  }
  return { ok: true, output, created, reused };
}

export { assembleSkillExport } from './assembly.service.js';
export { assembleManagedSkillExport } from './managed-export.service.js';
