import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { digest, jsonText } from '../filesystem/filesystem.service.js';

export const sourceRoot = process.cwd();
export const asset = 'docs/internal/dev/change-provenance.guide.md';
export const alignment = { confirmed: true, instruction: 'user:fixture:reviewed-repair' };

export function write(root: string, name: string, text: string | Buffer): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** These cases exercise a real legacy-policy repair contract, independent of newer defaults. */
export function fixture(expected?: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-doctor-'));
  write(
    root,
    'stavel.config.json',
    jsonText({
      schemaVersion: 1,
      id: 'doctor-legacy-fixture',
      version: 1,
      documentation: { naming: { shape: 'typed', identifierCase: 'kebab' }, delivery: 'legacy' },
      workflow: {
        gitProtection: { enabled: false },
        work: { backend: 'legacy-json', registryFile: 'docs/internal/work-index.json' },
      },
    }),
  );
  write(
    root,
    '.stavel.json',
    jsonText({
      product: 'stavel',
      format: 2,
      framework_path: 'docs/internal',
      track: 'greenfield',
      entrypoint: 'AGENTS.md',
      files: { [asset]: expected ?? digest(fs.readFileSync(path.join(sourceRoot, asset))) },
    }),
  );
  return root;
}

export function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (directory: string): void => {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, item.name);
      if (item.isDirectory()) visit(file);
      else result[path.relative(root, file)] = fs.readFileSync(file).toString('base64');
    }
  };
  if (fs.existsSync(root)) visit(root);
  return result;
}
