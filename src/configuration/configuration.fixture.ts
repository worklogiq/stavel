import type { AnswersDocument } from '../framework.types.js';
import { createPlan } from '../planning/planning.service.js';
import crypto from 'node:crypto';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';

/** A complete isolated distribution for accepted-baseline upgrade scenarios. */
export function copiedSource(directory: string, sourceRoot = process.cwd()): string {
  const source = path.join(directory, 'policy-source');
  const catalog = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, 'config/assets.catalog.json'), 'utf8'),
  );
  const names = new Set<string>([
    'config/assets.catalog.json',
    'config/decisions.catalog.json',
    'config/default.profile.json',
    'LICENSE',
    ...catalog.assets.map((asset: { source: string }) => asset.source),
  ]);
  for (const name of names) {
    const destination = path.join(source, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(sourceRoot, name), destination);
  }
  fs.writeFileSync(path.join(source, 'VERSION'), '0.2.0');
  return source;
}

export const fixture = () => {
  const directory = fs.mkdtempSync(
    path.join(fs.realpathSync.native(os.tmpdir()), 'stavel-config-'),
  );
  return { directory, root: path.join(directory, 'target') };
};
export const sha = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');
export function write(root: string, name: string, value: unknown): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    Buffer.isBuffer(value) || typeof value === 'string' ? value : JSON.stringify(value),
  );
}
export function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!fs.existsSync(root)) return result;
  const visit = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      const name = path.relative(root, file).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        result[`${name}/`] = 'directory';
        visit(file);
      } else if (!entry.isSymbolicLink()) result[name] = fs.readFileSync(file).toString('base64');
    }
  };
  visit(root);
  return result;
}

export const answers = (): AnswersDocument => ({
  configuration: {
    schemaVersion: 1,
    documentation: { selectedTemplates: ['docs/internal/templates/design/story.template.md'] },
    workflow: { gitProtection: { enabled: false } },
    rules: { 'doc-naming': true },
  },
  useDefaults: true,
  alignment: {
    confirmed: true,
    instruction: 'Fixture owner aligns the concrete repository configuration and migration.',
  },
  answers: {
    'documentation.naming.style': 'typed',
    'configuration.workflow.gitProtection': { enabled: false },
    'project.name': 'Config fixture',
    'project.intent': 'Preserve accepted configuration through adoption and migration.',
    'source.languages': ['typescript'],
    'verification.commands': 'npm test',
  },
});
export const plan = (root: string, extra: Partial<Parameters<typeof createPlan>[0]> = {}) =>
  createPlan({
    root,
    name: 'Config fixture',
    track: 'existing',
    sourceRoot: process.cwd(),
    answers: answers(),
    ...extra,
  });
