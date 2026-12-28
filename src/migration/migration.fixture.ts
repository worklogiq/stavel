import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { MigrationPlan, OperationKind } from '../framework.types.js';
import { planDigest } from '../planning/plan-digest.service.js';

export const hash = (value: Uint8Array): string => createHash('sha256').update(value).digest('hex');

export const write = (root: string, name: string, value: string | Uint8Array): void => {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
};

export const rootFixture = (): string =>
  path.join(
    fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-migration-contract-'))),
    'target',
  );

export const read = (root: string, name: string): Buffer | null =>
  fs.existsSync(path.join(root, name)) ? fs.readFileSync(path.join(root, name)) : null;

export function snapshot(root: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(file);
      else
        files[path.relative(root, file).replace(/\\/g, '/')] = fs
          .readFileSync(file)
          .toString('base64');
    }
  };
  if (fs.existsSync(root)) walk(root);
  return files;
}

export type Change = {
  kind: OperationKind;
  path: string;
  from?: string;
  value?: string | Uint8Array;
};

export function fixturePlan(
  root: string,
  changes: Change[],
  untouched: string[] = [],
): MigrationPlan {
  const inputs: Record<string, string | null> = {};
  const beforeHash = (name: string) => {
    const bytes = read(root, name);
    return bytes === null ? null : hash(bytes);
  };
  const operations = changes.map((change, index) => {
    const source = change.from ?? change.path;
    for (const name of [source, change.path]) inputs[name] = beforeHash(name);
    const bytes = Buffer.from(change.value ?? '');
    return {
      id: `operation-${index + 1}`,
      kind: change.kind,
      path: change.path,
      ...(change.from ? { from: change.from } : {}),
      beforeHash: inputs[source],
      afterHash: change.kind === 'delete' ? null : hash(bytes),
      ...(change.kind === 'delete'
        ? {}
        : { content: bytes.toString('base64'), encoding: 'base64' as const }),
      reason: 'Explicit migration contract fixture',
    };
  });
  for (const name of untouched) inputs[name] = beforeHash(name);
  const plan: MigrationPlan = {
    authoringVersion: 2,
    product: 'stavel',
    schemaVersion: 2,
    id: '',
    root,
    frameworkVersion: '0.1.0',
    profileVersion: 'default@1',
    mode: 'migrate',
    track: 'existing',
    projectName: 'Contract fixture',
    alignment: {
      confirmed: true,
      instruction: 'Fixture owner authorizes exactly the described byte transitions.',
    },
    decisions: {},
    inputs,
    operations,
    diagnostics: [],
    createdAt: '2026-11-26T00:00:00.000Z',
  };
  plan.id = planDigest(plan);
  return plan;
}
