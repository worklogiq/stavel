import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { exportSkill } from '../export/export.service.js';
import { sessionFile } from '../guided/decision-session.service.js';
import {
  readManagedSkillsRecovery,
  recoverManagedSkills,
} from '../managed-skills/recovery.service.js';
import { runInitCli } from './init.cli.js';

const source = process.cwd(),
  cli = path.resolve('dist/stavel.cli.cjs');
function write(root: string, name: string, value: string | object): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
}
function fixture(t: test.TestContext) {
  const directory = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-init-cli-')),
  );
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const sourceRoot = path.join(directory, 'controlled source'),
    root = path.join(directory, 'project with spaces'),
    home = path.join(directory, 'isolated home'),
    cache = path.join(directory, 'session cache');
  fs.cpSync(path.join(source, 'config'), path.join(sourceRoot, 'config'), { recursive: true });
  const catalog = JSON.parse(
    fs.readFileSync(path.join(source, 'config/assets.catalog.json'), 'utf8'),
  );
  for (const asset of catalog.assets) {
    const output = path.join(sourceRoot, asset.source);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.copyFileSync(path.join(source, asset.source), output);
  }
  fs.cpSync(path.join(source, 'skills'), path.join(sourceRoot, 'skills'), { recursive: true });
  for (const filename of ['VERSION', 'LICENSE'])
    fs.copyFileSync(path.join(source, filename), path.join(sourceRoot, filename));
  // This controlled complete source tests orchestration without recopying the
  // large production runtime on every case. Final artifact/runtime proof is separate.
  for (const filename of [
    'stavel.cli.cjs',
    'stavel.runtime.cjs',
    'mdcomposer.cli.cjs',
    'stavel.git-hook.cjs',
  ])
    write(sourceRoot, `dist/${filename}`, '/* controlled fixture runtime */\n');
  write(sourceRoot, 'dist/THIRD-PARTY-NOTICES.txt', 'Controlled fixture notices\n');
  const answers = {
    useDefaults: true,
    configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
    answers: {
      'project.name': 'Init fixture',
      'project.intent': 'Preserve repository and selected skill boundaries.',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'product.audience': 'Fixture contributors',
      'product.scope': 'One isolated repository',
      'product.outcomes': 'Explicit reviewable setup',
    },
    alignment: { confirmed: true, instruction: 'user:fixture:aligned-compound-init' },
  };
  const answerFile = path.join(directory, 'answers.json');
  write(directory, 'answers.json', answers);
  return { directory, sourceRoot, root, home, cache, answers, answerFile };
}
function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name),
        key = path.relative(root, file).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        result[`${key}/`] = 'directory';
        visit(file);
      } else
        result[key] =
          `${fs.statSync(file).mtimeMs}:${crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`;
    }
  };
  if (fs.existsSync(root)) visit(root);
  return result;
}
function invoke(f: ReturnType<typeof fixture>, args: string[], expected = 0) {
  const defaults = [
    ...(args.includes('--target') ? [] : ['--target', f.root]),
    ...(args.includes('--source-root') ? [] : ['--source-root', f.sourceRoot]),
    ...(args.includes('--skill-scope') && args[args.indexOf('--skill-scope') + 1] === 'project'
      ? []
      : ['--user-home', f.home]),
  ];
  const started = process.hrtime.bigint(),
    timeoutMs = 120000;
  const result = spawnSync(process.execPath, [cli, 'init', ...args, ...defaults, '--json'], {
    cwd: f.directory,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 16 * 1024 * 1024,
    env: {
      ...process.env,
      LOCALAPPDATA: path.join(f.cache, 'local-app-data'),
      XDG_CACHE_HOME: path.join(f.cache, 'xdg'),
    },
  });
  assert.equal(
    result.error,
    undefined,
    JSON.stringify({
      phase: 'controlled-compound-init',
      elapsedMs: Number(process.hrtime.bigint() - started) / 1e6,
      timeoutMs,
      status: result.status,
      signal: result.signal,
      error: result.error?.message,
    }),
  );
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result;
}
const json = (f: ReturnType<typeof fixture>, args: string[], expected = 0): any =>
  JSON.parse(invoke(f, args, expected).stdout);

test('headless init combines missing host/repository choices without writes or hidden session prompts', (t) => {
  const f = fixture(t),
    before = snapshot(f.directory);
  const result = json(f, ['--non-interactive'], 2);
  assert.equal(result.state, 'input-required');
  assert(result.questions.some((item: any) => item.id === 'skills.hosts'));
  assert(result.questions.some((item: any) => item.id === 'project.name'));
  const help = json(f, ['--help']);
  assert.equal(help.command, 'init');
  assert.match(help.help, /--skill-scope/);
  assert.match(help.help, /--reset-session/);
  assert.deepEqual(snapshot(f.directory), before);
  assert(!fs.existsSync(f.root) && !fs.existsSync(f.home) && !fs.existsSync(f.cache));
});

test('both explicit name/answers and guided-answer routes preview/dry-run the same compound domains without any writes', (t) => {
  const f = fixture(t),
    before = snapshot(f.directory);
  const explicit = json(f, [
    '--name',
    'Init fixture',
    '--answers',
    f.answerFile,
    '--agent',
    'codex',
    '--save-selection',
    '--preview',
  ]);
  assert.equal(explicit.product, 'stavel');
  assert.equal(explicit.plan.kind, 'stavel-init-plan');
  assert(explicit.operations.length > 0);
  assert(explicit.plan.skills.plan.operations.length > 0);
  assert(explicit.operations.some((item: any) => item.path === 'docs/internal/product/product.md'));
  assert(!explicit.operations.some((item: any) => item.path === 'docs/internal/work-index.json'));
  const guided = json(f, ['--answers', f.answerFile, '--agent', 'codex', '--apply', '--dry-run']);
  assert.equal(guided.state, 'preview');
  assert.deepEqual(guided.plan.order, ['repository', 'skills']);
  assert.equal(guided.preflight.state, 'preview');
  assert.deepEqual(snapshot(f.directory), before);
});

test('explicit compatibility application and healthy/manual repeats reuse saved user skill choices and preserve every byte and timestamp', (t) => {
  const f = fixture(t);
  const applied = json(f, [
    '--name',
    'Init fixture',
    '--answers',
    f.answerFile,
    '--agent',
    'codex',
    '--save-selection',
  ]);
  assert.equal(applied.state, 'applied');
  assert.equal(applied.children.repository.state, 'applied');
  assert.equal(applied.children.skills.state, 'applied');
  assert.equal(applied.plan, undefined, 'successful output must not echo the bundled runtime');
  write(f.root, 'README.md', '# Ordinary repository edit\n');
  const before = snapshot(f.directory),
    repeated = json(f, []);
  assert.equal(repeated.state, 'already-initialized');
  assert.deepEqual(repeated.questions, []);
  assert.deepEqual(snapshot(f.directory), before);
  fs.unlinkSync(path.join(f.root, '.stavel.json'));
  const manualBefore = snapshot(f.directory),
    manual = json(f, []);
  assert.equal(manual.state, 'already-initialized');
  assert.equal(manual.readiness.adoption, 'manual');
  assert.deepEqual(snapshot(f.directory), manualBefore);
  write(
    f.root,
    'docs/internal/broken.overview.md',
    '# Broken reference\n\n<!-- mdcomposer:meta\ntitle: Broken reference\nkind: overview\nstate: active\naudience: internal\nowner: fixture-maintainer\nupdated: 2026-12-01\n-->\n\n[Missing](absent.md)\n',
  );
  const invalidBefore = snapshot(f.directory),
    incomplete = json(f, [], 1);
  assert.equal(incomplete.state, 'incomplete');
  assert.equal(incomplete.children.repository.changed, 0);
  assert.equal(incomplete.children.skills.changed, 0);
  assert.deepEqual(snapshot(f.directory), invalidBefore);
});

test('a retained compound preview applies directly and rejects inner plans or conflicting selections before writes', (t) => {
  const f = fixture(t),
    preview = json(f, ['--answers', f.answerFile, '--agent', 'codex', '--preview']);
  write(f.directory, 'compound.json', preview);
  write(f.directory, 'generic.json', preview.plan.repository);
  const planFile = path.join(f.directory, 'compound.json'),
    before = snapshot(f.directory);
  assert.match(
    invoke(f, ['--plan', planFile, '--agent', 'claude-code'], 1).stderr,
    /--agent conflicts/,
  );
  assert.match(
    invoke(f, ['--plan', path.join(f.directory, 'generic.json')], 1).stderr,
    /complete compound init envelope/,
  );
  assert.deepEqual(snapshot(f.directory), before);
  const result = json(f, ['--plan', planFile]);
  assert.equal(result.state, 'applied');
});

test('a complete standalone bundle root is a valid source for preparation and retained compound application', (t) => {
  const f = fixture(t),
    bundle = path.join(f.directory, 'standalone source');
  exportSkill({ sourceRoot: f.sourceRoot, output: bundle });
  const preview = json(f, [
    '--source-root',
    bundle,
    '--answers',
    f.answerFile,
    '--agent',
    'codex',
    '--preview',
  ]);
  assert.equal(preview.plan.sourceRoot, bundle);
  assert.equal(preview.plan.repositorySourceRoot, path.join(bundle, 'assets/framework'));
  write(f.directory, 'standalone-init.json', preview);
  assert.equal(
    json(f, ['--source-root', bundle, '--plan', path.join(f.directory, 'standalone-init.json')])
      .state,
    'applied',
  );
});

test('healthy repository plus stale or modified selected skills returns precise findings with zero repository or host writes', (t) => {
  const f = fixture(t);
  json(f, [
    '--name',
    'Init fixture',
    '--answers',
    f.answerFile,
    '--agent',
    'codex',
    '--save-selection',
  ]);
  fs.appendFileSync(
    path.join(f.sourceRoot, 'skills/stavel/SKILL.md'),
    '\nSame-version source update.\n',
  );
  let before = snapshot(f.directory),
    result = json(f, [], 1);
  assert.equal(result.domain, 'skills');
  assert.equal(result.skills.installations[0].state, 'stale');
  assert.deepEqual(snapshot(f.directory), before);
  fs.writeFileSync(
    path.join(f.home, '.agents/skills/stavel/SKILL.md'),
    '# User-modified installed skill\n',
  );
  before = snapshot(f.directory);
  result = json(f, [], 1);
  assert.equal(result.skills.installations[0].state, 'conflict');
  assert.deepEqual(snapshot(f.directory), before);
});

test('interactive host/alignment/application choices stay in memory on decline and human success output stays concise', async (t) => {
  const f = fixture(t),
    before = snapshot(f.directory);
  let output = '',
    prompts: string[] = [],
    replies = ['1', 'yes', 'later'];
  const request = {
    values: { target: f.root, 'source-root': f.sourceRoot, 'user-home': f.home },
    flags: new Set<string>(),
    answers: f.answers,
    cache: f.cache,
    out: (text: string) => {
      output += text;
    },
    error: () => {},
    ask: async (prompt: string) => {
      prompts.push(prompt);
      return replies.shift()!;
    },
  };
  assert.equal(await runInitCli(request), 0);
  assert.match(output, /preview only/);
  assert.deepEqual(snapshot(f.directory), before);
  assert.equal(prompts.length, 3);
  output = '';
  prompts = [];
  replies = ['1', 'yes', 'apply'];
  assert.equal(await runInitCli(request), 0);
  assert.match(output, /Init: applied/);
  assert(output.length < 5000);
  assert(!output.includes('"content"'));
  assert.equal(prompts.length, 3);
});

test('project-scoped init confines both children to the selected project and preserves the unselected user anchor', (t) => {
  const f = fixture(t);
  const result = json(f, [
    '--answers',
    f.answerFile,
    '--agent',
    'claude-code',
    '--skill-scope',
    'project',
    '--apply',
  ]);
  assert.equal(result.state, 'applied');
  assert(fs.existsSync(path.join(f.root, '.claude/skills/stavel/SKILL.md')));
  assert(!fs.existsSync(f.home));
  assert(
    !fs.existsSync(path.join(f.root, 'package.json')) &&
      !fs.existsSync(path.join(f.root, 'node_modules')),
  );
});

test('a skill activation failure reports the completed repository and owning recovery without rolling it back', async (t) => {
  const f = fixture(t),
    original = fs.renameSync;
  const progressFile = sessionFile(f.root, f.cache);
  write(
    f.cache,
    path.basename(progressFile),
    'Preserve selected old progress after partial application.',
  );
  const progress = fs.readFileSync(progressFile, 'utf8');
  t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
    if (
      String(args[1]).includes(`${path.sep}.agents${path.sep}`) &&
      String(args[1]).endsWith(`${path.sep}SKILL.md`)
    )
      throw Object.assign(new Error('isolated skill activation denial'), { code: 'EPERM' });
    return original(...args);
  });
  let output = '';
  try {
    assert.equal(
      await runInitCli({
        values: {
          target: f.root,
          name: 'Init fixture',
          'source-root': f.sourceRoot,
          'user-home': f.home,
          agent: 'codex',
        },
        flags: new Set(['json', 'reset-session']),
        answers: f.answers,
        cache: f.cache,
        out: (text) => {
          output += text;
        },
        error: () => {},
      }),
      1,
    );
  } finally {
    t.mock.restoreAll();
  }
  const result = JSON.parse(output);
  assert.equal(result.state, 'partial');
  assert.equal(result.children.repository.state, 'applied');
  assert.equal(result.children.skills.state, 'failed');
  assert.equal(
    fs.readFileSync(progressFile, 'utf8'),
    progress,
    'partial child application must not erase progress',
  );
  assert(fs.existsSync(path.join(f.root, 'docs/internal/product/product.md')));
  const repo = snapshot(f.root),
    journal = result.children.skills.recovery.journal;
  const managed = readManagedSkillsRecovery({ root: f.home, journal });
  recoverManagedSkills(managed, { mode: 'resume', journal });
  assert.equal(json(f, ['--agent', 'codex']).state, 'already-initialized');
  assert.deepEqual(snapshot(f.root), repo);
});

test('selected session reset is previewed and retained with the envelope, refused if stale, and physically cleared only after successful application', async (t) => {
  const f = fixture(t);
  json(f, [
    '--name',
    'Init fixture',
    '--answers',
    f.answerFile,
    '--agent',
    'codex',
    '--save-selection',
  ]);
  const progressFile = sessionFile(f.root, f.cache);
  write(
    f.cache,
    path.basename(progressFile),
    'Old progress explicitly selected for checked reset.',
  );
  const base = {
    values: { target: f.root, 'source-root': f.sourceRoot, 'user-home': f.home, agent: 'codex' },
    cache: f.cache,
    error: () => {},
  };
  let output = '',
    before = snapshot(f.directory);
  assert.equal(
    await runInitCli({
      ...base,
      flags: new Set(['json', 'preview', 'reset-session']),
      out: (text) => {
        output += text;
      },
    }),
    0,
  );
  const preview = JSON.parse(output);
  assert.equal(preview.plan.sessionReset.file, progressFile);
  assert(preview.plan.sessionReset.beforeHash);
  assert.deepEqual(snapshot(f.directory), before);
  output = '';
  assert.equal(
    await runInitCli({
      ...base,
      flags: new Set(['reset-session']),
      out: (text) => {
        output += text;
      },
      ask: async () => 'later',
    }),
    0,
  );
  assert.match(output, /preview only/);
  assert.deepEqual(snapshot(f.directory), before);
  write(f.directory, 'reset-plan.json', preview);
  const original = fs.readFileSync(progressFile);
  fs.writeFileSync(progressFile, 'New progress after preview');
  before = snapshot(f.directory);
  assert.match(
    invoke(f, ['--plan', path.join(f.directory, 'reset-plan.json')], 1).stderr,
    /session.*changed|reset.*preview/i,
  );
  assert.deepEqual(snapshot(f.directory), before);
  fs.writeFileSync(progressFile, original);
  const repoBefore = snapshot(f.root),
    homeBefore = snapshot(f.home);
  const applied = json(f, ['--plan', path.join(f.directory, 'reset-plan.json')]);
  assert.equal(applied.sessionReset.state, 'cleared');
  assert.equal(fs.existsSync(progressFile), false);
  assert.deepEqual(snapshot(f.root), repoBefore);
  assert.deepEqual(snapshot(f.home), homeBefore);
});
