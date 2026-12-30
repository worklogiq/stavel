import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { directoryConfigurationFiles } from '../configuration/configuration-serialization.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { captureIdea } from './application.service.js';

const sourceRoot = process.cwd();
const registryFile = '.stavel-config/work/index.json';
const statusFile = '.stavel-config/work/research.status.json';
const ownerPath = 'docs/internal/product/capabilities/research';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-configured-capture-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const baseline: FrameworkConfig = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, '.stavel-config/baseline.profile.json'), 'utf8'),
  );
  delete (baseline.documentation!.ownershipRoots as Record<string, unknown>).ideas;
  baseline.workflow = { ...baseline.workflow, work: { backend: 'legacy-json' } };
  assert.equal(baseline.documentation?.ownershipRoots?.ideas, undefined);
  const config = structuredClone(baseline);
  config.documentation!.owners = [
    { id: 'product', role: 'product', path: 'docs/internal/product' },
    { id: 'research', role: 'capability', parent: 'product', path: ownerPath },
  ];
  config.workflow = {
    ...config.workflow,
    work: { backend: 'legacy-json', registryFile },
    ideas: { statusFiles: { research: statusFile } },
  };
  for (const [name, bytes] of Object.entries(directoryConfigurationFiles({ config, baseline })))
    put(root, name, bytes);
  put(root, registryFile, JSON.stringify({ schemaVersion: 2, capabilities: [] }));
  put(root, '.stavel-config/work/unrelated.config.json', '{"keep":"exact bytes"}\n');
  return { root, config };
}

function put(root: string, name: string, bytes: string | Buffer): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}

function snapshot(root: string): Record<string, string> {
  const files: Record<string, string> = {};
  const visit = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else files[path.relative(root, file)] = fs.readFileSync(file).toString('base64');
    }
  };
  visit(root);
  return files;
}

function cli(root: string, requestId: string, controls: string[] = []) {
  const result = spawnSync(
    process.execPath,
    [
      path.join(sourceRoot, 'dist/stavel.cli.cjs'),
      'idea',
      `Original intent for ${requestId}`,
      '--target',
      root,
      '--capability',
      'research',
      '--owner',
      'research',
      '--request-id',
      requestId,
      '--json',
      ...controls,
    ],
    { encoding: 'utf8', timeout: 15000, maxBuffer: 4 * 1024 * 1024 },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('CLI captures through configured work paths for first registration, subsequent ideas and retries', (t) => {
  const { root } = fixture(t);
  const original = snapshot(root);
  const preview = cli(root, 'initial-registration', ['--preview']);
  assert.equal(preview.state, 'preview');
  assert(
    preview.plan.operations.some((operation: { path: string }) => operation.path === registryFile),
  );
  assert(
    preview.plan.operations.some((operation: { path: string }) => operation.path === statusFile),
  );
  cli(root, 'initial-registration', ['--dry-run']);
  assert.deepEqual(snapshot(root), original);

  const first = cli(root, 'initial-registration');
  assert.equal(first.state, 'captured');
  assert(first.recordPath.startsWith(`${ownerPath}/ideas/`));
  const afterFirst = snapshot(root);
  assert.equal(cli(root, 'initial-registration').state, 'existing');
  assert.deepEqual(snapshot(root), afterFirst);

  const subsequent = cli(root, 'subsequent-capture', ['--preview']);
  assert(
    !subsequent.plan.operations.some(
      (operation: { path: string }) => operation.path === registryFile,
    ),
  );
  cli(root, 'subsequent-capture', ['--dry-run']);
  assert.deepEqual(snapshot(root), afterFirst);
  const second = cli(root, 'subsequent-capture');
  assert.equal(second.state, 'captured');
  assert.notEqual(second.id, first.id);
  const afterSecond = snapshot(root);
  assert.equal(cli(root, 'subsequent-capture').id, second.id);
  assert.deepEqual(snapshot(root), afterSecond);
  const registry = JSON.parse(fs.readFileSync(path.join(root, registryFile), 'utf8'));
  assert.deepEqual(registry.capabilities, [{ id: 'research', statusFile: 'research.status.json' }]);
  const status = JSON.parse(fs.readFileSync(path.join(root, statusFile), 'utf8'));
  assert.deepEqual(
    status.items.map((item: { id: string }) => item.id),
    [first.id, second.id],
  );
  for (const name of Object.keys(original).filter((name) => name !== path.normalize(registryFile)))
    assert.equal(afterSecond[name], original[name], name);
});

test('checked shared-root amendment preserves the pin, other choices and original capture retries', (t) => {
  const { root } = fixture(t);
  const first = cli(root, 'before-shared-root');
  const before = snapshot(root);
  const packagedBaseline: FrameworkConfig = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, 'config/default.profile.json'), 'utf8'),
  );
  assert.equal(packagedBaseline.documentation?.ownershipRoots?.ideas, 'docs/internal/ideas');
  const resolution = () => resolveRepositoryConfiguration({ root, packagedBaseline });
  const oldConfig = resolution().config;
  assert.equal(oldConfig.documentation?.ownershipRoots?.ideas, undefined);
  const topicFile = '.stavel-config/taxonomy.config.json';
  const topic = JSON.parse(fs.readFileSync(path.join(root, topicFile), 'utf8'));
  topic.documentation ??= {};
  topic.documentation.ownershipRoots ??= {};
  topic.documentation.ownershipRoots.ideas = 'docs/internal/ideas';
  const plan = mutationPlan({
    root,
    alignment: { confirmed: true, instruction: 'user:fixture:select-shared-ideas-root' },
    changes: [
      {
        path: topicFile,
        content: JSON.stringify(topic, null, 2) + '\n',
        reason: 'Select shared placement for future ideas.',
      },
    ],
    inputs: resolution().inputs,
  });
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(snapshot(root), before);
  applyPlan(plan);
  const expected = structuredClone(oldConfig);
  expected.documentation!.ownershipRoots = {
    ...expected.documentation!.ownershipRoots,
    ideas: 'docs/internal/ideas',
  };
  assert.deepEqual(resolution().config, expected);
  const retry = cli(root, 'before-shared-root');
  assert.equal(retry.state, 'existing');
  assert.equal(retry.id, first.id);
  assert.equal(retry.recordPath, first.recordPath);
  assert.equal(
    snapshot(root)[path.normalize(first.recordPath)],
    before[path.normalize(first.recordPath)],
  );
  assert.equal(
    snapshot(root)[path.normalize('.stavel-config/baseline.profile.json')],
    before[path.normalize('.stavel-config/baseline.profile.json')],
  );
  const second = cli(root, 'after-shared-root');
  assert.equal(second.state, 'captured');
  assert(second.recordPath.startsWith('docs/internal/ideas/'));
});

test('configured work destinations do not authorize unrelated captures under configuration', (t) => {
  const { root } = fixture(t);
  const topicFile = '.stavel-config/taxonomy.config.json';
  const topic = JSON.parse(fs.readFileSync(path.join(root, topicFile), 'utf8'));
  topic.documentation ??= {};
  topic.documentation.ownershipRoots = { ideas: '.stavel-config/work/notes' };
  put(root, topicFile, JSON.stringify(topic));
  const before = snapshot(root);
  assert.throws(
    () => captureIdea({ root, text: 'Must not create a configuration-side capture.' }),
    /configuration authority/,
  );
  assert.deepEqual(snapshot(root), before);
});

test('a work route cannot replace configuration authority, including case aliases', (t) => {
  for (const statusFile of ['stavel.config.json', '.STAVEL-CONFIG/TAXONOMY.CONFIG.JSON']) {
    const { root } = fixture(t);
    const workflowFile = '.stavel-config/workflow.config.json';
    const topic = JSON.parse(fs.readFileSync(path.join(root, workflowFile), 'utf8'));
    topic.workflow.ideas.statusFiles.research = statusFile;
    put(root, workflowFile, JSON.stringify(topic));
    const before = snapshot(root);
    assert.throws(
      () => captureIdea({ root, text: 'Configuration is not work authority.' }),
      statusFile.startsWith('.') && !fs.existsSync(path.join(root, '.STAVEL-CONFIG'))
        ? /work destination is excluded from repository discovery: \.STAVEL-CONFIG\/TAXONOMY\.CONFIG\.JSON;/
        : /configuration authority|destination already exists/,
    );
    assert.deepEqual(snapshot(root), before);
  }
});
