import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { applyManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillsMutationResult } from './managed-cli.types.js';
import type { ManagedSkillsInspection, ManagedSkillsPlan } from './managed-skills.types.js';

const cli = path.resolve('dist/stavel.cli.cjs');
if (process.env.STAVEL_UPDATE_CLI_TEST_INTERRUPT_PLAN) {
  const wrapper = JSON.parse(
    fs.readFileSync(process.env.STAVEL_UPDATE_CLI_TEST_INTERRUPT_PLAN, 'utf8'),
  ) as ManagedSkillsPlan;
  try {
    applyManagedSkills(wrapper, { failAfterOperations: 1 });
  } catch (failure) {
    process.stderr.write((failure as Error).message);
    process.exit(23);
  }
  process.exit(24);
}

function write(root: string, name: string, value: string | object): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
}

function fixture(t: test.TestContext) {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-update-cli-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const sourceRoot = path.join(root, 'complete source');
  const userHome = path.join(root, 'isolated home');
  const projectRoot = path.join(root, 'unadopted project');
  for (const [name, value] of Object.entries({
    'config/assets.catalog.json': {
      product: 'stavel',
      schemaVersion: 1,
      assets: [
        {
          source: 'docs/reference.guide.md',
          target: 'docs/reference.guide.md',
          role: 'documentation',
        },
      ],
      skill: { source: 'skills/stavel' },
    },
    'config/default.profile.json': { schemaVersion: 1, id: 'fixture', version: 1 },
    'config/decisions.catalog.json': { schemaVersion: 1, questions: [] },
    VERSION: '1.0.0\n',
    LICENSE: 'Fixture license\n',
    'skills/stavel/SKILL.md':
      '---\nname: stavel\ndescription: Update fixture\n---\n# Original skill\n',
    'skills/stavel/agents/openai.yaml': 'display_name: Original fixture\n',
    'docs/reference.guide.md': '# Original reference\n',
    'dist/stavel.cli.cjs': 'console.log("original matching runtime");\n',
    'dist/stavel.runtime.cjs': '// bundled runtime fixture\n',
    'dist/mdcomposer.cli.cjs': 'console.log("original Markdown runtime");\n',
    'dist/THIRD-PARTY-NOTICES.txt': 'Fixture bundled notices\n',
  }))
    write(sourceRoot, name, value);
  write(projectRoot, 'stavel.config.json', '{ invalid policy must not be read by skill updates');
  write(projectRoot, '.stavel-config/baseline.profile.json', 'unchanged pinned baseline\n');
  write(projectRoot, 'package.json', { devDependencies: { '@worklogiq/stavel': '0.1.0' } });
  return { root, sourceRoot, userHome, projectRoot };
}

function snapshot(root: string): Record<string, string> {
  const files: Record<string, string> = {};
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      const name = path.relative(root, file).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        files[`${name}/`] = 'directory';
        visit(file);
      } else files[name] = fs.readFileSync(file).toString('base64');
    }
  };
  if (fs.existsSync(root)) visit(root);
  return files;
}

function invoke(f: ReturnType<typeof fixture>, args: string[], expected = 0, project = false) {
  const result = spawnSync(
    process.execPath,
    [cli, ...args, '--source-root', f.sourceRoot, ...(project ? [] : ['--user-home', f.userHome])],
    { encoding: 'utf8', cwd: f.projectRoot, timeout: 30000, maxBuffer: 8 * 1024 * 1024 },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result;
}

function json<T = ManagedSkillsMutationResult>(
  f: ReturnType<typeof fixture>,
  args: string[],
  expected = 0,
  project = false,
): T {
  return JSON.parse(
    invoke(f, [...args, '--json', '--non-interactive'], expected, project).stdout,
  ) as T;
}

test('update help and missing selections bypass adoption and never create homes or infer hosts', (t) => {
  const f = fixture(t);
  const before = snapshot(f.root);
  const help = json<{ command: string; subcommands: string[]; help: string }>(f, [
    'update',
    '--help',
  ]);
  assert.equal(help.command, 'update');
  assert.deepEqual(help.subcommands, []);
  assert.match(help.help, /Usage: stavel update/);
  assert.match(help.help, /equivalent to stavel skills update/);
  assert.equal(json(f, ['update'], 2).state, 'input-required');
  assert.match(invoke(f, ['update', '--non-interactive'], 2).stdout, /Host selection is required/);
  assert.match(
    invoke(f, ['update', '--registry', 'unexpected.json'], 1).stderr,
    /does not support/,
  );
  assert.deepEqual(snapshot(f.root), before);
});

test('update defaults to its executing source rather than a dependency in the current project', (t) => {
  const f = fixture(t);
  write(f.sourceRoot, 'VERSION', '0.0.1\n');
  json(f, ['skills', 'install', '--agent', 'codex', '--save-selection']);
  const localPackage = path.join(f.projectRoot, 'node_modules/@worklogiq/stavel');
  fs.cpSync(f.sourceRoot, localPackage, { recursive: true });
  write(localPackage, 'VERSION', '9.0.0\n');
  write(localPackage, 'package.json', { name: '@worklogiq/stavel', version: '9.0.0' });
  const repositoryBefore = snapshot(f.projectRoot);
  const executing = spawnSync(
    process.execPath,
    [cli, 'update', '--user-home', f.userHome, '--json', '--non-interactive'],
    {
      encoding: 'utf8',
      cwd: f.projectRoot,
      timeout: 30000,
    },
  );
  assert.equal(executing.error, undefined);
  assert.equal(executing.status, 0, executing.stdout + executing.stderr);
  const observed = JSON.parse(executing.stdout) as ManagedSkillsMutationResult;
  const version = fs.readFileSync('VERSION', 'utf8').trim();
  assert.equal(observed.state, 'complete');
  assert.equal(observed.source.root, process.cwd());
  assert.equal(observed.source.frameworkVersion, version);
  assert.equal(observed.installations[0].previousVersion, '0.0.1');
  assert.equal(observed.installations[0].installedVersion, version);
  const destination = path.join(f.userHome, '.agents/skills/stavel');
  assert.deepEqual(
    fs.readFileSync(path.join(destination, 'SKILL.md')),
    fs.readFileSync('skills/stavel/SKILL.md'),
  );
  assert.deepEqual(
    fs.readFileSync(path.join(destination, 'scripts/stavel.cli.cjs')),
    fs.readFileSync('dist/stavel.cli.cjs'),
  );
  assert.deepEqual(snapshot(f.projectRoot), repositoryBefore);
});

test('saved hosts receive complete versioned bundles without repository changes', (t) => {
  for (const [host, home] of [
    ['codex', '.agents'],
    ['claude-code', '.claude'],
  ]) {
    const f = fixture(t);
    json(f, ['skills', 'install', '--agent', host, '--save-selection']);
    const repoBefore = snapshot(f.projectRoot);
    const choices = fs.readFileSync(path.join(f.userHome, '.stavel/skills.config.json'));
    write(f.sourceRoot, 'VERSION', '1.1.0\n');
    write(f.sourceRoot, 'skills/stavel/SKILL.md', '# Updated skill\n');
    write(f.sourceRoot, 'skills/stavel/agents/openai.yaml', 'display_name: Updated fixture\n');
    write(f.sourceRoot, 'docs/reference.guide.md', '# Updated reference\n');
    write(f.sourceRoot, 'dist/stavel.cli.cjs', 'console.log("updated matching runtime");\n');
    write(f.sourceRoot, 'dist/stavel.runtime.cjs', 'updated modern runtime');
    write(f.sourceRoot, 'dist/mdcomposer.cli.cjs', 'console.log("updated Markdown runtime");\n');
    const updated = json(f, ['update']);
    assert.equal(updated.state, 'complete');
    assert.deepEqual(updated.hosts, [host]);
    assert.equal(updated.source.root, f.sourceRoot);
    assert.equal(updated.source.frameworkVersion, '1.1.0');
    assert.match(updated.source.fingerprint, /^[a-f0-9]{64}$/);
    assert.equal(updated.installations[0].previousVersion, '1.0.0');
    assert.equal(updated.installations[0].installedVersion, '1.1.0');
    assert.equal(updated.installations[0].sourceFingerprint, updated.source.fingerprint);
    assert.equal(updated.installations[0].invocation, 'unverified');
    const destination = path.join(f.userHome, home, 'skills/stavel');
    for (const [name, expected] of [
      ['SKILL.md', '# Updated skill\n'],
      ['agents/openai.yaml', 'display_name: Updated fixture\n'],
      ['assets/framework/docs/reference.guide.md', '# Updated reference\n'],
      ['scripts/stavel.cli.cjs', 'console.log("updated matching runtime");\n'],
      ['scripts/stavel.runtime.cjs', 'updated modern runtime'],
      ['scripts/mdcomposer.cli.cjs', 'console.log("updated Markdown runtime");\n'],
    ])
      assert.equal(fs.readFileSync(path.join(destination, name), 'utf8'), expected);
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(destination, 'assets/manifest.json'), 'utf8'))
        .framework_version,
      '1.1.0',
    );
    assert.deepEqual(fs.readFileSync(path.join(f.userHome, '.stavel/skills.config.json')), choices);
    const current = snapshot(f.userHome);
    const timestamp = fs.statSync(path.join(destination, 'SKILL.md')).mtimeMs;
    const unchanged = json(f, ['skills', 'update']);
    assert.equal(unchanged.state, 'unchanged');
    assert.equal(unchanged.installations[0].installedVersion, '1.1.0');
    assert.deepEqual(snapshot(f.userHome), current);
    assert.equal(fs.statSync(path.join(destination, 'SKILL.md')).mtimeMs, timestamp);
    assert.match(invoke(f, ['update']).stdout, /installed Stavel 1\.1\.0/);
    assert.deepEqual(snapshot(f.projectRoot), repoBefore);
    assert(!fs.existsSync(path.join(f.userHome, home === '.agents' ? '.claude' : '.agents')));
  }
});

test('same-version previews are interchangeable sealed plans and do not mutate selected or absent roots', (t) => {
  const f = fixture(t);
  const absent = snapshot(f.root);
  json(f, ['update', '--agent', 'codex', '--save-selection', '--preview']);
  json(f, ['update', '--agent', 'codex', '--save-selection', '--dry-run']);
  assert.deepEqual(snapshot(f.root), absent);
  json(f, ['skills', 'install', '--agent', 'codex', '--save-selection']);
  write(f.userHome, '.agents/skills/stavel/custom.md', 'keep user addition\n');
  write(f.sourceRoot, 'docs/reference.guide.md', '# Changed at same version\n');
  const before = snapshot(f.root);
  const facade = json<ManagedSkillsPlan>(f, ['update', '--preview']);
  const family = json<ManagedSkillsPlan>(f, ['skills', 'update', '--dry-run']);
  assert.deepEqual(facade.request, family.request);
  assert.deepEqual(facade.sourceInputs, family.sourceInputs);
  assert.deepEqual(facade.plan.operations, family.plan.operations);
  assert.deepEqual(facade.plan.inputs, family.plan.inputs);
  assert.match(facade.plan.alignment.instruction, /^cli:stavel update;/);
  assert.match(family.plan.alignment.instruction, /^cli:stavel skills update;/);
  assert.deepEqual(snapshot(f.root), before);
  write(f.root, 'retained-update.json', facade);
  const applied = json(f, [
    'skills',
    'update',
    '--plan',
    path.join(f.root, 'retained-update.json'),
  ]);
  assert.equal(applied.state, 'complete');
  assert.equal(applied.source.frameworkVersion, '1.0.0');
  assert.equal(
    fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel/custom.md'), 'utf8'),
    'keep user addition\n',
  );
  assert.equal(json(f, ['update']).state, 'unchanged');
});

test('explicit project update reuses project choices and leaves the user anchor and governance bytes alone', (t) => {
  const f = fixture(t);
  json(f, ['skills', 'install', '--agent', 'codex', '--save-selection']);
  const userBefore = snapshot(f.userHome);
  const scope = ['--scope', 'project', '--target', f.projectRoot];
  json(f, ['skills', 'install', ...scope, '--agent', 'claude-code', '--save-selection'], 0, true);
  const policy = fs.readFileSync(path.join(f.projectRoot, 'stavel.config.json'));
  const baseline = fs.readFileSync(
    path.join(f.projectRoot, '.stavel-config/baseline.profile.json'),
  );
  write(f.sourceRoot, 'docs/reference.guide.md', '# Project update\n');
  const updated = json(f, ['update', ...scope], 0, true);
  assert.equal(updated.scope, 'project');
  assert.deepEqual(updated.hosts, ['claude-code']);
  assert.equal(updated.installations[0].destination, '.claude/skills/stavel');
  assert.deepEqual(snapshot(f.userHome), userBefore);
  assert.deepEqual(fs.readFileSync(path.join(f.projectRoot, 'stavel.config.json')), policy);
  assert.deepEqual(
    fs.readFileSync(path.join(f.projectRoot, '.stavel-config/baseline.profile.json')),
    baseline,
  );
  assert.match(
    invoke(f, ['update', '--scope', 'project', '--agent', 'codex'], 1).stderr,
    /explicit --target/,
  );
});

test('facade refuses modified ownership, foreign installations and downgrades without changing their contents', (t) => {
  const f = fixture(t);
  json(f, ['skills', 'install', '--agent', 'codex', '--save-selection']);
  write(f.sourceRoot, 'VERSION', '0.9.0\n');
  const before = snapshot(f.root);
  assert.match(invoke(f, ['update'], 1).stderr, /downgrade/);
  assert.deepEqual(snapshot(f.root), before);
  write(f.sourceRoot, 'VERSION', '1.0.0\n');
  write(f.userHome, '.agents/skills/stavel/SKILL.md', '# User-modified owned content\n');
  const modified = snapshot(f.root);
  assert.match(invoke(f, ['update'], 1).stderr, /conflict/);
  assert.deepEqual(snapshot(f.root), modified);
  const foreign = fixture(t);
  write(foreign.userHome, '.claude/skills/stavel/SKILL.md', '# Foreign skill\n');
  const foreignBefore = snapshot(foreign.root);
  assert.match(invoke(foreign, ['update', '--agent', 'claude-code'], 1).stderr, /foreign/);
  assert.deepEqual(snapshot(foreign.root), foreignBefore);
});

test('interrupted facade update retains the shared recovery wrapper and resumes through skills recovery', (t) => {
  const f = fixture(t);
  json(f, ['skills', 'install', '--agent', 'codex,claude-code', '--save-selection']);
  write(f.sourceRoot, 'VERSION', '1.1.0\n');
  const wrapper = json<ManagedSkillsPlan>(f, ['update', '--preview']);
  write(f.root, 'interrupted-update.json', wrapper);
  const failed = spawnSync(process.execPath, [process.argv[1]], {
    env: {
      ...process.env,
      STAVEL_UPDATE_CLI_TEST_INTERRUPT_PLAN: path.join(f.root, 'interrupted-update.json'),
    },
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(failed.status, 23, failed.stdout + failed.stderr);
  const interrupted = snapshot(f.root);
  assert.match(invoke(f, ['update'], 1).stderr, /interrupted|recovery/);
  assert.deepEqual(snapshot(f.root), interrupted);
  const journal = `.stavel/journals/${wrapper.plan.id}.json`;
  assert.equal(
    json<{ state: string }>(f, ['skills', 'resume', '--journal', journal, '--dry-run']).state,
    'preview-resume',
  );
  assert.deepEqual(snapshot(f.root), interrupted);
  assert.equal(json<{ ok: boolean }>(f, ['skills', 'resume', '--journal', journal]).ok, true);
  const ready = json<ManagedSkillsInspection>(f, ['skills', 'inspect']);
  assert.deepEqual(
    ready.installations.map((item) => item.state),
    ['ready', 'ready'],
  );
  assert.equal(json(f, ['update']).state, 'unchanged');
});
