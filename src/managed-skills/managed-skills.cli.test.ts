import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { exportSkill } from '../export/export.service.js';
import { runManagedSkillsCli } from './managed-skills.cli.js';
import { applyManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillsPlan } from './managed-skills.types.js';

const cli = path.resolve('dist/stavel.cli.cjs');
if (process.env.STAVEL_MANAGED_CLI_TEST_INTERRUPT_PLAN) {
  const wrapper = JSON.parse(
    fs.readFileSync(process.env.STAVEL_MANAGED_CLI_TEST_INTERRUPT_PLAN, 'utf8'),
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
  const directory = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-skills-cli-')),
  );
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const sourceRoot = path.join(directory, 'source'),
    userHome = path.join(directory, 'isolated home'),
    projectRoot = path.join(directory, 'unadopted project with spaces');
  fs.mkdirSync(projectRoot);
  for (const [name, value] of Object.entries({
    'config/assets.catalog.json': {
      product: 'stavel',
      schemaVersion: 1,
      assets: [
        { source: 'docs/example.guide.md', target: 'docs/example.guide.md', role: 'documentation' },
      ],
      skill: { source: 'skills/stavel' },
    },
    'config/default.profile.json': { schemaVersion: 1, id: 'fixture', version: 1 },
    'config/decisions.catalog.json': { schemaVersion: 1, questions: [] },
    VERSION: '1.0.0\n',
    LICENSE: 'MIT fixture\n',
    'docs/example.guide.md': '# Portable reference\n',
    'skills/stavel/SKILL.md': '---\nname: stavel\ndescription: CLI fixture\n---\n# Stavel\n',
    'dist/stavel.cli.cjs': 'console.log("matching fixture runtime");\n',
    'dist/stavel.runtime.cjs': '// bundled runtime fixture\n',
    'dist/mdcomposer.cli.cjs': 'console.log("matching fixture Markdown runtime");\n',
    'dist/THIRD-PARTY-NOTICES.txt': 'Fixture runtime license notices\n',
  }))
    write(sourceRoot, name, value);
  return { directory, sourceRoot, userHome, projectRoot };
}
function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name),
        name = path.relative(root, file).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        result[`${name}/`] = 'directory';
        visit(file);
      } else result[name] = fs.readFileSync(file).toString('base64');
    }
  };
  if (fs.existsSync(root)) visit(root);
  return result;
}
function invoke(f: ReturnType<typeof fixture>, args: string[], expected = 0) {
  const source = args.includes('--source-root') ? [] : ['--source-root', f.sourceRoot];
  const result = spawnSync(
    process.execPath,
    [cli, 'skills', ...args, ...source, '--user-home', f.userHome],
    { encoding: 'utf8', cwd: f.projectRoot, timeout: 30000, maxBuffer: 8 * 1024 * 1024 },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result;
}
function json(f: ReturnType<typeof fixture>, args: string[], expected = 0): any {
  return JSON.parse(invoke(f, [...args, '--json'], expected).stdout);
}

test('skills inspect and headless missing selection never prompt, adopt or create homes; help bypasses target policy', (t) => {
  const f = fixture(t);
  write(f.projectRoot, 'stavel.config.json', '{ broken target policy');
  const before = snapshot(f.directory);
  assert.equal(json(f, ['inspect'], 2).state, 'input-required');
  assert.match(invoke(f, ['inspect'], 2).stdout, /Host selection is required/);
  assert.equal(json(f, ['install', '--non-interactive'], 2).state, 'input-required');
  assert.equal(json(f, ['--help']).defaultScope, 'user');
  assert.match(invoke(f, ['install', '--agent', 'unregistered'], 1).stderr, /codex.*claude-code/);
  const implicitRecovery = spawnSync(
    process.execPath,
    [
      cli,
      'skills',
      'resume',
      '--journal',
      '.stavel/journals/unknown.json',
      '--source-root',
      f.sourceRoot,
      '--json',
    ],
    { encoding: 'utf8', cwd: f.projectRoot, timeout: 30000 },
  );
  assert.equal(implicitRecovery.status, 1);
  assert.match(implicitRecovery.stderr, /explicit --user-home/);
  assert.deepEqual(snapshot(f.directory), before);
});

test('skills preview and dry-run serialize the full sealed wrapper while preserving absent homes and explicit scope boundaries', (t) => {
  const f = fixture(t),
    before = snapshot(f.directory);
  const preview = json(f, [
    'install',
    '--agent',
    'codex,claude-code',
    '--save-selection',
    '--preview',
  ]) as ManagedSkillsPlan;
  assert.equal(preview.kind, 'stavel-managed-skills-plan');
  assert.equal(preview.request.saveChoices, true);
  assert.equal(preview.request.scope, 'user');
  assert.deepEqual(preview.request.hosts, ['codex', 'claude-code']);
  assert.equal(
    json(f, ['install', '--agent', 'codex', '--dry-run']).kind,
    'stavel-managed-skills-plan',
  );
  assert.match(
    invoke(f, ['install', '--scope', 'project', '--agent', 'codex'], 1).stderr,
    /require explicit --target/,
  );
  assert.match(
    invoke(f, ['install', '--target', f.projectRoot, '--agent', 'codex'], 1).stderr,
    /--scope project/,
  );
  assert.deepEqual(snapshot(f.directory), before);
});

test('explicit install saves only selected policy when requested, repeated ensure is unchanged, and project installation stays scoped', (t) => {
  const f = fixture(t);
  assert.equal(
    json(f, ['install', '--agent', 'codex,claude-code', '--save-selection']).state,
    'complete',
  );
  assert.deepEqual(
    json(f, ['inspect']).installations.map((item: any) => item.state),
    ['ready', 'ready'],
  );
  const inspection = json(f, ['inspect']);
  assert.equal(inspection.installations[0].active, 'unknown');
  assert.equal(inspection.installations[0].integrity, 'intact');
  assert.equal(inspection.installations[0].installedFingerprint, inspection.reference.fingerprint);
  assert.equal(inspection.reference.provenance, 'unknown');
  assert.match(inspection.executing.runtimeSha256, /^[0-9a-f]{64}$/);
  assert.notEqual(inspection.executing.runtimeSha256, inspection.reference.runtimeSha256);
  assert.match(invoke(f, ['inspect']).stdout, /loaded session unknown/);
  const before = snapshot(f.userHome);
  assert.equal(json(f, ['ensure']).state, 'unchanged');
  assert.deepEqual(snapshot(f.userHome), before);
  write(f.projectRoot, 'stavel.config.json', '{ invalid repository configuration');
  const project = spawnSync(
    process.execPath,
    [
      cli,
      'skills',
      'install',
      '--scope',
      'project',
      '--target',
      f.projectRoot,
      '--agent',
      'claude-code',
      '--source-root',
      f.sourceRoot,
      '--json',
    ],
    { encoding: 'utf8', cwd: f.directory, timeout: 30000 },
  );
  assert.equal(project.status, 0, project.stderr);
  assert(fs.existsSync(path.join(f.projectRoot, '.claude/skills/stavel/SKILL.md')));
  assert(!fs.existsSync(path.join(f.projectRoot, '.agents')));
  assert.deepEqual(snapshot(f.userHome), before);
  assert.equal(
    fs.readFileSync(path.join(f.projectRoot, 'stavel.config.json'), 'utf8'),
    '{ invalid repository configuration',
  );
});

test('agent selection does not silently persist and interactive mutation explicitly asks whether to remember', async (t) => {
  const f = fixture(t);
  json(f, ['install', '--agent', 'codex']);
  assert.equal(json(f, ['inspect'], 2).state, 'input-required');
  const prompts: string[] = [],
    responses = ['2', 'yes'];
  let output = '';
  const code = await runManagedSkillsCli({
    subcommand: 'install',
    values: { 'source-root': f.sourceRoot, 'user-home': f.userHome },
    flags: new Set(),
    out: (text) => {
      output += text;
    },
    ask: async (prompt) => {
      prompts.push(prompt);
      return responses.shift()!;
    },
  });
  assert.equal(code, 0);
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /Remember/);
  assert.match(output, /claude-code/);
  assert.deepEqual(json(f, ['inspect']).hosts, ['claude-code']);
  const untouched = snapshot(f.userHome);
  let asks = 0;
  const headless = await runManagedSkillsCli({
    subcommand: 'install',
    values: { 'source-root': f.sourceRoot, 'user-home': path.join(f.directory, 'other home') },
    flags: new Set(['json']),
    out: () => {},
    ask: async () => {
      asks++;
      return '3';
    },
  });
  assert.equal(headless, 2);
  assert.equal(asks, 0);
  assert.deepEqual(snapshot(f.userHome), untouched);
});

test('same-version source change is read-only stale evidence, ensure refuses and explicit update preserves custom content', (t) => {
  const f = fixture(t);
  json(f, ['install', '--agent', 'codex', '--save-selection']);
  write(f.userHome, '.agents/skills/stavel/custom.md', '# Keep user content\n');
  write(f.sourceRoot, 'skills/stavel/SKILL.md', '# New bytes at the same version\n');
  const before = snapshot(f.userHome);
  assert.equal(json(f, ['inspect']).installations[0].state, 'stale');
  assert.match(invoke(f, ['ensure'], 1).stderr, /explicit update/);
  assert.deepEqual(snapshot(f.userHome), before);
  assert.equal(json(f, ['update']).state, 'complete');
  assert.equal(json(f, ['inspect']).installations[0].state, 'ready');
  assert.equal(
    fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel/custom.md'), 'utf8'),
    '# Keep user content\n',
  );
  write(f.userHome, '.agents/skills/stavel/SKILL.md', '# Modified owned content\n');
  const modified = snapshot(f.userHome);
  assert.match(invoke(f, ['update'], 1).stderr, /conflict/);
  assert.deepEqual(snapshot(f.userHome), modified);
  const removed = json(f, ['remove']);
  assert.equal(removed.state, 'completed-with-residuals');
  assert(removed.residuals.includes('.agents/skills/stavel/custom.md'));
  assert(removed.residuals.includes('.agents/skills/stavel/SKILL.md'));
  assert.equal(
    fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel/SKILL.md'), 'utf8'),
    '# Modified owned content\n',
  );
});

test('saved previews bind command/root/source and stale or generic plans refuse before writes', (t) => {
  const f = fixture(t),
    preview = json(f, ['install', '--agent', 'codex', '--preview']) as ManagedSkillsPlan;
  const planFile = path.join(f.directory, 'managed-plan.json');
  write(f.directory, 'managed-plan.json', preview);
  const before = snapshot(f.userHome);
  assert.match(invoke(f, ['update', '--plan', planFile], 1).stderr, /operation conflicts/);
  write(f.directory, 'generic-plan.json', preview.plan);
  assert.match(
    invoke(f, ['install', '--plan', path.join(f.directory, 'generic-plan.json')], 1).stderr,
    /complete sealed managed/,
  );
  write(f.sourceRoot, 'docs/example.guide.md', '# Changed since preview\n');
  const failed = invoke(f, ['install', '--plan', planFile], 1);
  assert.match(failed.stderr, /source changed since preview/);
  assert.deepEqual(snapshot(f.userHome), before);
  const failureDocument = JSON.parse(failed.stdout);
  assert.equal(failureDocument.kind, 'stavel-managed-skills-failure');
  assert.deepEqual(failureDocument.managedPlan, preview);
  write(f.directory, 'failure.json', failureDocument);
  write(f.sourceRoot, 'docs/example.guide.md', '# Portable reference\n');
  assert.equal(
    json(f, ['install', '--plan', path.join(f.directory, 'failure.json')]).state,
    'complete',
  );
});

test('foreign directories and corrupt receipts are diagnosed without overwrite or removal', (t) => {
  const f = fixture(t);
  write(f.userHome, '.agents/skills/stavel/SKILL.md', '# Foreign skill\n');
  assert.equal(json(f, ['inspect', '--agent', 'codex']).installations[0].state, 'foreign');
  const foreign = snapshot(f.userHome);
  assert.match(invoke(f, ['install', '--agent', 'codex'], 1).stderr, /foreign/);
  assert.match(invoke(f, ['remove', '--agent', 'codex'], 1).stderr, /ownership is unproven/);
  assert.deepEqual(snapshot(f.userHome), foreign);
  write(f.userHome, '.stavel/skills/codex.receipt.json', '{ corrupt receipt');
  assert.equal(json(f, ['inspect', '--agent', 'codex']).installations[0].state, 'conflict');
  const corrupt = snapshot(f.userHome);
  assert.match(invoke(f, ['update', '--agent', 'codex'], 1).stderr, /conflict/);
  assert.deepEqual(snapshot(f.userHome), corrupt);
});

test('retained previews accept the same explicit standalone assets/framework source alias after canonicalization', (t) => {
  const f = fixture(t),
    bundle = path.join(f.directory, 'standalone');
  exportSkill({ sourceRoot: f.sourceRoot, output: bundle });
  const source = path.join(bundle, 'assets/framework');
  const preview = json(f, [
    'install',
    '--agent',
    'codex',
    '--source-root',
    source,
    '--preview',
  ]) as ManagedSkillsPlan;
  assert.equal(preview.sourceRoot, bundle);
  const planFile = path.join(f.directory, 'standalone-plan.json');
  write(f.directory, 'standalone-plan.json', preview);
  assert.equal(json(f, ['install', '--plan', planFile, '--source-root', source]).state, 'complete');
  assert.equal(
    json(f, ['inspect', '--agent', 'codex', '--source-root', source]).installations[0].state,
    'ready',
  );
});

test('interrupted managed install supports exact-wrapper recovery; recovery preview is identity-only and creates nothing', (t) => {
  for (const mode of ['resume', 'rollback'] as const) {
    const f = fixture(t),
      wrapper = json(f, [
        'install',
        '--agent',
        'codex,claude-code',
        '--preview',
      ]) as ManagedSkillsPlan;
    const planFile = path.join(f.directory, 'recovery-plan.json');
    write(f.directory, 'recovery-plan.json', wrapper);
    const interrupted = spawnSync(process.execPath, [process.argv[1]], {
      env: { ...process.env, STAVEL_MANAGED_CLI_TEST_INTERRUPT_PLAN: planFile },
      encoding: 'utf8',
      timeout: 30000,
    });
    assert.equal(interrupted.status, 23, interrupted.stdout + interrupted.stderr);
    const before = snapshot(f.userHome),
      journal = `.stavel/journals/${wrapper.plan.id}.json`;
    const recoveryPlan = mode === 'resume' ? [] : ['--plan', planFile];
    const preview = json(f, [mode, ...recoveryPlan, '--journal', journal, '--dry-run']);
    assert.equal(preview.state, `preview-${mode}`);
    assert.match(preview.notes[0], /identity only/);
    assert.deepEqual(snapshot(f.userHome), before);
    const result = json(f, [mode, ...recoveryPlan, '--journal', journal]);
    assert(result.ok);
    if (mode === 'resume')
      assert.deepEqual(
        json(f, ['inspect', '--agent', 'codex,claude-code']).installations.map(
          (item: any) => item.state,
        ),
        ['ready', 'ready'],
      );
    else assert(!fs.existsSync(path.join(f.userHome, '.agents/skills/stavel/SKILL.md')));
  }
});

test('an immediate CLI mutation killed after journal creation recovers its durable wrapper without any saved preview or stdout', async (t) => {
  const f = fixture(t);
  write(
    f.sourceRoot,
    'docs/example.guide.md',
    '# Large portable reference\n' + 'Preserved recovery content.\n'.repeat(65536),
  );
  const child = spawn(
    process.execPath,
    [
      cli,
      'skills',
      'install',
      '--agent',
      'codex,claude-code',
      '--source-root',
      f.sourceRoot,
      '--user-home',
      f.userHome,
      '--json',
    ],
    { cwd: f.projectRoot, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let stdout = '',
    stderr = '';
  child.stdout.on('data', (data) => {
    stdout += data;
  });
  child.stderr.on('data', (data) => {
    stderr += data;
  });
  const closed = once(child, 'close');
  t.after(() => {
    if (child.exitCode === null) child.kill('SIGKILL');
  });
  const started = Date.now(),
    journalRoot = path.join(f.userHome, '.stavel/journals');
  let journal: string | undefined;
  while (Date.now() - started < 15000 && child.exitCode === null) {
    if (fs.existsSync(journalRoot)) {
      const filename = fs.readdirSync(journalRoot).find((name) => name.endsWith('.json'));
      const firstEffect = path.join(
        f.userHome,
        '.agents/skills/stavel/assets/framework/docs/example.guide.md',
      );
      if (filename && fs.existsSync(firstEffect)) {
        journal = `.stavel/journals/${filename}`;
        child.kill('SIGKILL');
        break;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
  if (!journal) {
    child.kill('SIGKILL');
    await closed;
    assert.fail(`No recoverable journal observed: ${stdout}${stderr}`);
  }
  await closed;
  assert.equal(stdout, '', 'killed immediate mutation must not rely on a returned wrapper');
  assert(
    fs.existsSync(
      path.join(f.userHome, '.agents/skills/stavel/assets/framework/docs/example.guide.md'),
    ),
    'kill must follow an actual owned file effect',
  );
  assert.equal(
    fs.readdirSync(f.directory).some((name) => name.endsWith('plan.json')),
    false,
  );
  const before = snapshot(f.userHome),
    inspection = json(f, ['inspect', '--agent', 'codex,claude-code']);
  assert.equal(inspection.recovery.managedPlanAvailable, true);
  assert.match(
    invoke(f, ['inspect', '--agent', 'codex,claude-code']).stdout,
    /managed plan is available in the journal/,
  );
  assert.deepEqual(snapshot(f.userHome), before);
  const preview = json(f, ['resume', '--journal', journal, '--dry-run']);
  assert.equal(preview.state, 'preview-resume');
  const recovered = json(f, ['resume', '--journal', journal]);
  assert(recovered.ok);
  assert.deepEqual(
    json(f, ['inspect', '--agent', 'codex,claude-code']).installations.map(
      (item: any) => item.state,
    ),
    ['ready', 'ready'],
  );
});
