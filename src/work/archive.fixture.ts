import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type test from 'node:test';
import type { FrameworkConfig } from '../framework.types.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';

export const executable = path.resolve('dist/stavel.cli.cjs');
export function put(root: string, name: string, value: unknown): void {
  const filename = path.join(root, name);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(
    filename,
    typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2),
  );
}
export const read = (root: string, name: string): string =>
  fs.readFileSync(path.join(root, name), 'utf8');
export const json = (root: string, name: string): any => JSON.parse(read(root, name));
export function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (name: string) => {
    for (const item of fs.readdirSync(path.join(root, name), { withFileTypes: true })) {
      const file = name ? `${name}/${item.name}` : item.name;
      if (item.isDirectory()) visit(file);
      else result[file] = fs.readFileSync(path.join(root, file)).toString('base64');
    }
  };
  visit('');
  return result;
}

export function fixture(
  t: test.TestContext,
  backend: 'legacy-json' | 'markdown' = 'legacy-json',
  custom = false,
  configure?: (config: FrameworkConfig) => void,
) {
  // The CLI resolves native path casing before the subprocess hooks compare paths.
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-work-archive-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const config: FrameworkConfig = JSON.parse(
    fs.readFileSync('config/default.profile.json', 'utf8'),
  );
  // These archival fixtures retain authored typed companion filenames.
  config.documentation!.naming = { shape: 'typed', identifierCase: 'kebab' };
  config.documentation!.owners = [
    { id: 'product', role: 'product', path: 'docs/internal/product' },
    {
      id: 'research',
      role: 'capability',
      parent: 'product',
      path: 'docs/internal/product/research',
    },
  ];
  config.workflow!.work = {
    backend,
    registryFile: '.stavel-config/work/index.json',
    ...(backend === 'markdown' ? { roots: ['docs/internal'] } : {}),
  };
  config.workflow!.ideas = {
    statusFiles: { research: '.stavel-config/work/research.status.json' },
  };
  config.documentation!.archive = {
    root: custom ? 'history' : 'docs/internal/_archive',
    historicalHeading: 'Earlier evidence',
    allowedStates: ['deprecated'],
    allowedAudiences: ['internal'],
  };
  configure?.(config);
  put(root, 'stavel.config.json', config);
  if (backend === 'legacy-json')
    put(root, '.stavel-config/work/index.json', { schemaVersion: 2, capabilities: [] });
  const invoke = (args: string[], extra: string[] = []) =>
    spawnSync(process.execPath, [...extra, executable, ...args, '--target', root, '--json'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 30000,
    });
  const success = (args: string[]) => {
    const result = invoke(args);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    return JSON.parse(result.stdout);
  };
  const captureArgs = (requestId = 'archive-original') => [
    'idea',
    'Retain [literal](relative.md) original intent. \u2603',
    '--owner',
    'research',
    '--request-id',
    requestId,
    '--instruction',
    'user:archive-fixture',
  ];
  const captured = success(captureArgs());
  assert.equal(captured.state, 'captured');
  const archiveArgs = [
    'work',
    'archive',
    '--id',
    captured.id,
    '--instruction',
    'user:archive-duplicate',
  ];
  const destination = (name: string) =>
    `${custom ? 'history' : 'docs/internal/_archive'}/${name.slice('docs/internal/'.length)}`;
  return { root, config, invoke, success, captureArgs, captured, archiveArgs, destination };
}

export const document = (title: string, body = '') =>
  `# ${title}\n\n<!-- mdcomposer:meta\nkind: recon\nstate: draft\naudience: internal\n-->\n\n${body}\n`;

export function archiveOptions(f: ReturnType<typeof fixture>) {
  const distribution = locateDistribution();
  return {
    root: f.root,
    resolution: resolveRepositoryConfiguration({
      root: f.root,
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
    }),
    input: { id: f.captured.id, instruction: 'user:direct-archive-contract' },
  };
}
