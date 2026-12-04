import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { initSkillArguments } from './init.fixture.js';

function ideaCliFixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-idea-cli-'));
  fs.mkdirSync(path.join(root, 'areas/cli'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      documentation: { owners: [{ id: 'cli', role: 'capability', path: 'areas/cli' }] },
      workflow: { gitProtection: { enabled: false }, work: { registryFile: 'work.json' } },
    }),
  );
  fs.writeFileSync(
    path.join(root, 'work.json'),
    JSON.stringify({
      schemaVersion: 2,
      capabilities: [{ id: 'cli', statusFile: 'areas/cli/cli.status.json' }],
    }),
  );
  fs.writeFileSync(
    path.join(root, 'areas/cli/cli.status.json'),
    JSON.stringify({
      schemaVersion: 2,
      capabilityId: 'cli',
      title: 'CLI',
      owner: 'fixture-maintainer',
      updated: '2026-11-27',
      items: [],
    }),
  );
  return root;
}
const ideaCli = (root: string, args: string[]) =>
  spawnSync(
    process.execPath,
    [
      path.resolve('dist/stavel.cli.cjs'),
      ...args,
      ...(args[0] === 'init' ? initSkillArguments() : []),
      '--target',
      root,
      '--json',
    ],
    { encoding: 'utf8', timeout: 30000 },
  );

test('task and tracking CLI preserve previews, actionable capture and unanswered external policy', (t) => {
  const root = ideaCliFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const input = path.join(root, 'request.json');
  fs.writeFileSync(
    input,
    JSON.stringify({
      text: 'Fix repository scans',
      outcome: 'Ignored content is not scanned',
      acceptance: ['Tracked files remain visible'],
      requestId: 'cli-task',
      source: 'user:test:task',
    }),
  );
  const before = statusSnapshot(root);
  const preview = ideaCli(root, ['task', '--input', input, '--preview']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(JSON.parse(preview.stdout).state, 'preview');
  assert.deepEqual(statusSnapshot(root), before);
  const applied = ideaCli(root, ['task', '--input', input]);
  assert.equal(applied.status, 0, applied.stderr);
  const captured = JSON.parse(applied.stdout);
  assert.equal(captured.state, 'captured');
  assert(captured.recordPath.includes('/tasks/'));
  assert.equal(JSON.parse(ideaCli(root, ['task', '--input', input]).stdout).state, 'existing');
  fs.writeFileSync(
    input,
    JSON.stringify({
      workflow: 'task',
      title: 'Scan repair',
      text: 'Retain tracked files',
      requestId: 'external-cli',
    }),
  );
  const trackingBefore = statusSnapshot(root);
  const tracking = ideaCli(root, ['tracking', 'prepare', '--input', input]);
  assert.equal(tracking.status, 2, tracking.stderr);
  assert.equal(JSON.parse(tracking.stdout).state, 'input-required');
  assert.deepEqual(statusSnapshot(root), trackingBefore);
  const document = path.join(root, 'references.recon.md');
  const original = '<!-- mdcomposer:meta\ntitle: Ref\nkind: recon\nstate: draft\n-->\nBody.\n';
  fs.writeFileSync(document, original);
  fs.writeFileSync(
    input,
    JSON.stringify({
      path: 'references.recon.md',
      references: [
        { provider: 'github', id: '42', url: 'https://github.com/example/project/issues/42' },
      ],
      source: 'user:test:refs',
    }),
  );
  const referencePreview = ideaCli(root, [
    'tracking',
    'references',
    '--input',
    input,
    '--preview',
    '--apply',
  ]);
  assert.equal(referencePreview.status, 1);
  assert.match(referencePreview.stderr, /conflicts with --preview/);
  assert.equal(fs.readFileSync(document, 'utf8'), original);
});

test('lint CLI honors optional tool configuration and staged-byte refusal', (t) => {
  const root = ideaCliFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const configPath = path.join(root, 'stavel.config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  config.documentation.roots = ['docs'];
  config.source = { roots: ['src'] };
  config.rules = { 'file-length': { enabled: true, maxLines: 2, severity: 'error' } };
  fs.writeFileSync(configPath, JSON.stringify(config));
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src/scan.service.ts'), 'one\ntwo\nthree\n');
  const failed = ideaCli(root, ['lint']);
  assert.equal(failed.status, 1, failed.stderr);
  assert(
    JSON.parse(failed.stdout).diagnostics.some((entry: any) => entry.ruleId === 'file-length'),
  );
  config.rules['file-length'] = false;
  fs.writeFileSync(configPath, JSON.stringify(config));
  assert.equal(ideaCli(root, ['lint']).status, 0);
  assert.equal(spawnSync('git', ['init', root], { encoding: 'utf8' }).status, 0);
  assert.equal(
    spawnSync('git', ['-C', root, 'add', 'src/scan.service.ts'], { encoding: 'utf8' }).status,
    0,
  );
  fs.appendFileSync(path.join(root, 'src/scan.service.ts'), 'unstaged\n');
  const refused = ideaCli(root, ['lint', '--staged']);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /staged bytes/);
});

function statusSnapshot(root: string): Record<string, string> {
  return Object.fromEntries(
    fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(root, entry.name);
      return entry.isDirectory()
        ? [
            [`${entry.name}/`, 'directory'],
            ...Object.entries(statusSnapshot(file)).map(([name, value]) => [
              `${entry.name}/${name}`,
              value,
            ]),
          ]
        : [[entry.name, fs.readFileSync(file).toString('base64')]];
    }),
  );
}
const statusCli = (root: string, args: string[] = []) =>
  spawnSync(
    process.execPath,
    [path.resolve('dist/stavel.cli.cjs'), 'status', '--target', root, ...args],
    { encoding: 'utf8', timeout: 30000 },
  );

test('status CLI reads human and JSON summaries without prompts, scripts or filesystem effects', (t) => {
  const root = ideaCliFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'areas/cli/design.md'), '# Actual design\n');
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({
      scripts: { status: "node -e \"require('fs').writeFileSync('executed.txt','bad')\"" },
    }),
  );
  const base = {
    title: 'Deliver readable status',
    status: 'active',
    phase: 'implementation',
    mode: 'EXECUTE',
    implementationStatus: 'partial',
    record: 'design.md',
    tracker: 'design.md#delivery',
    nextAction: 'Verify the packed command',
    blockers: ['Await review'],
    history: [],
  };
  fs.writeFileSync(
    path.join(root, 'areas/cli/cli.status.json'),
    JSON.stringify({
      schemaVersion: 2,
      capabilityId: 'cli',
      title: 'CLI',
      owner: 'fixture-maintainer',
      updated: '2026-11-30',
      items: [
        { ...base, id: 'status' },
        {
          ...base,
          id: 'remember',
          title: 'Remember a future improvement',
          status: 'planned',
          mode: 'IDEA',
          phase: 'exploration',
          workType: 'idea',
        },
        { ...base, id: 'finished', status: 'completed' },
      ],
    }),
  );
  const before = statusSnapshot(root);
  const human = statusCli(root, ['--non-interactive']);
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /3 total; 2 open \(1 initiatives, 1 ideas\); 1 completed/);
  assert.match(human.stdout, /Initiatives \(1\)[\s\S]*cli\/status: Deliver readable status/);
  assert.match(
    human.stdout,
    /Status: active \| Phase: implementation \| Mode: EXECUTE \| Implementation: partial/,
  );
  assert.match(human.stdout, /Next: Verify the packed command/);
  assert.match(human.stdout, /Blockers: Await review/);
  assert.match(human.stdout, /Record: areas\/cli\/design.md/);
  assert.match(human.stdout, /Tracker: areas\/cli\/design.md#delivery/);
  assert.match(human.stdout, /Ideas \(1\)[\s\S]*cli\/remember/);
  assert.doesNotMatch(human.stdout, /cli\/finished/);
  const json = statusCli(root, ['--json']);
  assert.equal(json.status, 0, json.stderr);
  const result = JSON.parse(json.stdout);
  assert.equal(result.state, 'ready');
  assert.equal(result.items.length, 3);
  assert.equal(result.summary.counts.open, 2);
  assert.equal(result.summary.initiatives[0].id, 'status');
  assert(
    result.sources.some(
      (source: { path: string; sha256: string }) =>
        source.path === 'areas/cli/design.md' && /^[a-f0-9]{64}$/.test(source.sha256),
    ),
  );
  assert(
    result.configurationSources.some(
      (source: { path: string; sha256: string }) =>
        source.path === 'stavel.config.json' && /^[a-f0-9]{64}$/.test(source.sha256),
    ),
  );
  assert.deepEqual(statusSnapshot(root), before);
  const refused = statusCli(root, ['--apply']);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /read-only/);
  assert.deepEqual(statusSnapshot(root), before);
});

test('status CLI distinguishes empty, missing and invalid work and respects mapped scoped configuration', (t) => {
  const root = ideaCliFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const empty = statusCli(root);
  assert.equal(empty.status, 0, empty.stderr);
  assert.match(empty.stdout, /No work items are registered/);
  const config = JSON.parse(fs.readFileSync(path.join(root, 'stavel.config.json'), 'utf8'));
  config.workflow.scopes = [
    {
      id: 'scoped',
      path: 'areas/cli',
      configuration: { schemaVersion: 1, workflow: { work: { registryFile: 'scoped-work.json' } } },
    },
  ];
  fs.writeFileSync(path.join(root, 'stavel.config.json'), JSON.stringify(config));
  fs.writeFileSync(
    path.join(root, 'scoped-work.json'),
    JSON.stringify({ schemaVersion: 2, capabilities: [] }),
  );
  const before = statusSnapshot(root);
  const scoped = statusCli(root, ['--scope', 'scoped', '--json', '--dry-run']);
  assert.equal(scoped.status, 0, scoped.stderr);
  assert.equal(JSON.parse(scoped.stdout).registryFile, 'scoped-work.json');
  assert.equal(JSON.parse(scoped.stdout).scope, 'scoped');
  assert.deepEqual(statusSnapshot(root), before);
  fs.unlinkSync(path.join(root, 'work.json'));
  const missingBefore = statusSnapshot(root);
  const missing = statusCli(root, ['--json']);
  assert.equal(missing.status, 1, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).state, 'missing');
  assert.equal(JSON.parse(missing.stdout).summary, undefined);
  assert.deepEqual(statusSnapshot(root), missingBefore);
  fs.writeFileSync(path.join(root, 'work.json'), '{ invalid');
  const invalidBefore = statusSnapshot(root);
  const invalid = statusCli(root, ['--json']);
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).state, 'invalid');
  assert.match(JSON.parse(invalid.stdout).issues.join(' '), /invalid JSON/);
  assert.deepEqual(statusSnapshot(root), invalidBefore);
  const absent = path.join(root, 'absent');
  const unadopted = statusCli(absent, ['--non-interactive']);
  assert.equal(unadopted.status, 1);
  assert.match(unadopted.stdout, /Stavel status: missing/);
  assert.equal(fs.existsSync(absent), false);
});

test('status never waits on ambiguous automatic scope and preserves all candidates', (t) => {
  const root = ideaCliFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '.git'));
  fs.mkdirSync(path.join(root, 'apps/web'), { recursive: true });
  fs.writeFileSync(path.join(root, 'apps/web/package.json'), JSON.stringify({ name: 'web' }));
  const before = statusSnapshot(root);
  for (const args of [[], ['--json'], ['--non-interactive']]) {
    const result = spawnSync(
      process.execPath,
      [path.resolve('dist/stavel.cli.cjs'), 'status', ...args],
      { cwd: path.join(root, 'apps/web'), encoding: 'utf8', timeout: 30000 },
    );
    assert.equal(result.status, 2, result.stderr);
    if (args.includes('--json')) assert.equal(JSON.parse(result.stdout).questions[0].id, 'scope');
    else assert.match(result.stdout, /scope is ambiguous.*--target/);
  }
  assert.deepEqual(statusSnapshot(root), before);
});

test('idea CLI preview/capture/retry uses the same owner and work identity without a questionnaire', () => {
  const root = ideaCliFixture();
  const before = fs.readFileSync(path.join(root, 'areas/cli/cli.status.json'));
  const args = [
    'idea',
    'Keep the original thought\nincluding its detail.',
    '--request-id',
    'cli-capture-1',
  ];
  const preview = ideaCli(root, [...args, '--preview']);
  assert.equal(preview.status, 0, preview.stderr);
  const proposed = JSON.parse(preview.stdout);
  assert.equal(proposed.state, 'preview');
  assert.deepEqual(fs.readFileSync(path.join(root, 'areas/cli/cli.status.json')), before);
  assert.equal(fs.existsSync(path.join(root, proposed.recordPath)), false);
  const captured = ideaCli(root, args);
  assert.equal(captured.status, 0, captured.stderr);
  const first = JSON.parse(captured.stdout);
  assert.equal(first.state, 'captured');
  assert.equal(first.id, proposed.id);
  const recorded = fs.readFileSync(path.join(root, first.recordPath));
  const status = fs.readFileSync(path.join(root, 'areas/cli/cli.status.json'));
  const repeated = ideaCli(root, args);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.equal(JSON.parse(repeated.stdout).state, 'existing');
  assert.deepEqual(fs.readFileSync(path.join(root, first.recordPath)), recorded);
  assert.deepEqual(fs.readFileSync(path.join(root, 'areas/cli/cli.status.json')), status);
  const queried = ideaCli(root, ['work', 'list']);
  assert.equal(queried.status, 0, queried.stderr);
  const item = JSON.parse(queried.stdout).items[0].item;
  assert.equal(item.id, first.id);
  assert.equal(item.mode, 'IDEA');
});

test('idea CLI refuses conflicting sources and reports setup/text gaps without bootstrap or waiting', () => {
  const root = ideaCliFixture();
  fs.writeFileSync(
    path.join(root, 'capture.json'),
    JSON.stringify({ text: 'Structured original' }),
  );
  const conflict = ideaCli(root, [
    'idea',
    'Different text',
    '--input',
    path.join(root, 'capture.json'),
  ]);
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /cannot be combined/);
  const empty = ideaCli(root, ['idea']);
  assert.equal(empty.status, 2, empty.stderr);
  assert.equal(JSON.parse(empty.stdout).questions[0].id, 'text');
  const unadopted = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-idea-unadopted-'));
  const missing = ideaCli(unadopted, ['idea', 'Remember this']);
  assert.equal(missing.status, 2, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).state, 'setup-needed');
  assert.deepEqual(fs.readdirSync(unadopted), []);
  assert.equal(fs.existsSync(path.join(root, 'areas/cli/ideas')), false);
});

test('bare init recognizes validated manual adoption without an installer manifest or questions', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-manual-cli-')),
    root = path.join(directory, 'target');
  const initialized = spawnSync('git', ['init', '-b', 'main', root], { encoding: 'utf8' });
  assert.equal(initialized.status, 0, initialized.stderr);
  const answers = path.join(directory, 'answers.json');
  fs.writeFileSync(
    answers,
    JSON.stringify({
      useDefaults: true,
      configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
      answers: {
        'project.name': 'Manual fixture',
        'project.intent': 'Recognize validated manual adoption.',
        'source.languages': ['typescript'],
        'verification.commands': 'npm test',
        'product.audience': 'Contributors',
        'product.scope': 'One isolated repository',
        'product.outcomes': 'Healthy setup is recognized without registration',
      },
      alignment: {
        confirmed: true,
        instruction: 'user:fixture:manual-adoption-without-guard-selection',
      },
    }),
  );
  const selected = initSkillArguments(),
    applyStarted = performance.now();
  const applied = spawnSync(
    process.execPath,
    [
      path.resolve('dist/stavel.cli.cjs'),
      'init',
      '--target',
      root,
      ...selected,
      '--answers',
      answers,
      '--apply',
      '--json',
    ],
    { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 },
  );
  const diagnostic = (phase: string, child: typeof applied, elapsedMs: number, timeoutMs: number) =>
    JSON.stringify({
      phase,
      elapsedMs,
      timeoutMs,
      status: child.status,
      signal: child.signal,
      error: child.error
        ? { message: child.error.message, code: (child.error as NodeJS.ErrnoException).code }
        : null,
      stdoutBytes: Buffer.byteLength(child.stdout ?? ''),
      stderrBytes: Buffer.byteLength(child.stderr ?? ''),
      fixture: root,
    });
  const applyDiagnostic = diagnostic(
    'manual-init-apply',
    applied,
    performance.now() - applyStarted,
    60000,
  );
  t.diagnostic(applyDiagnostic);
  assert.equal(applied.status, 0, `${applyDiagnostic}\n${applied.stderr}`);
  fs.unlinkSync(path.join(root, '.stavel.json'));
  const snapshot = (directory: string): Record<string, string> =>
    Object.fromEntries(
      fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const filename = path.join(directory, entry.name);
        return entry.isDirectory()
          ? Object.entries(snapshot(filename)).map(([name, value]) => [
              `${entry.name}/${name}`,
              value,
            ])
          : [[entry.name, fs.readFileSync(filename).toString('base64')]];
      }),
    );
  const before = snapshot(root);
  assert.equal(fs.existsSync(path.join(root, '.stavel.json')), false);
  const repeatedSelection = initSkillArguments(),
    repeatStarted = performance.now();
  const result = spawnSync(
    process.execPath,
    [
      path.resolve('dist/stavel.cli.cjs'),
      'init',
      '--non-interactive',
      ...repeatedSelection,
      '--target',
      root,
      '--json',
    ],
    { encoding: 'utf8', timeout: 30000 },
  );
  const repeatDiagnostic = diagnostic(
    'manual-init-repeat',
    result,
    performance.now() - repeatStarted,
    30000,
  );
  t.diagnostic(repeatDiagnostic);
  assert.equal(result.status, 0, `${repeatDiagnostic}\n${result.stderr}`);
  assert.equal(JSON.parse(result.stdout).state, 'already-initialized');
  assert.equal(JSON.parse(result.stdout).readiness.adoption, 'manual');
  assert.equal(fs.existsSync(path.join(root, '.stavel.json')), false);
  assert.deepEqual(snapshot(root), before);
});

test('aligned CLI init activates real hooks that reject protected commits and destination pushes', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-guard-cli-'));
  const root = path.join(directory, 'target'),
    remote = path.join(directory, 'remote.git');
  const git = (args: string[], cwd = root) =>
    spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 30000 });
  const initialized = spawnSync('git', ['init', '-b', 'main', root], { encoding: 'utf8' });
  assert.equal(initialized.status, 0, initialized.stderr);
  assert.equal(git(['config', 'user.name', 'Stavel fixture']).status, 0);
  assert.equal(git(['config', 'user.email', 'fixture@example.invalid']).status, 0);
  const answers = path.join(directory, 'answers.json');
  fs.writeFileSync(
    answers,
    JSON.stringify({
      useDefaults: true,
      answers: {
        'project.name': 'Guard fixture',
        'project.intent': 'Verify actual configured guard effects.',
        'source.languages': ['typescript'],
        'verification.commands': 'npm test',
        'product.audience': 'Contributors',
        'product.scope': 'Temporary repository',
        'product.outcomes': 'Protected writes are prevented',
      },
      alignment: { confirmed: true, instruction: 'user:fixture:aligned-guard-setup' },
    }),
  );
  const selectedSkills = initSkillArguments(); // Full selected skill installation is outside the existing timed guard-init assertion.
  const initTimeoutMs = 45000,
    initStarted = process.hrtime.bigint();
  const init = spawnSync(
    process.execPath,
    [
      path.resolve('dist/stavel.cli.cjs'),
      'init',
      '--target',
      root,
      ...selectedSkills,
      '--answers',
      answers,
      '--apply',
      '--json',
    ],
    { cwd: directory, encoding: 'utf8', timeout: initTimeoutMs, maxBuffer: 8 * 1024 * 1024 },
  );
  const initError = init.error as NodeJS.ErrnoException | undefined;
  const initDiagnostic = JSON.stringify({
    phase: 'aligned-hook-init',
    elapsedMs: Number(process.hrtime.bigint() - initStarted) / 1e6,
    timeoutMs: initTimeoutMs,
    status: init.status,
    signal: init.signal,
    error: initError
      ? {
          name: initError.name,
          message: initError.message,
          code: initError.code,
          errno: initError.errno,
          syscall: initError.syscall,
        }
      : null,
    fixture: root,
  });
  t.diagnostic(initDiagnostic);
  assert.equal(
    init.status,
    0,
    `${initDiagnostic}\n${init.stderr ?? ''}${init.stdout?.slice(-1200) ?? ''}`,
  );
  assert.equal(JSON.parse(init.stdout).state, 'applied');
  assert.equal(
    git(['config', '--local', '--get', 'core.hooksPath']).stdout.trim(),
    '.stavel-hooks',
  );
  const repeated = ideaCli(root, ['init', '--non-interactive']);
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.equal(JSON.parse(repeated.stdout).state, 'already-initialized');
  fs.writeFileSync(path.join(root, 'example.txt'), 'A fixture change\n');
  assert.equal(git(['add', 'example.txt']).status, 0);
  const blocked = git(['commit', '-m', 'test: refuse main']);
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /blocked commit on protected branch main/);
  assert.notEqual(git(['rev-parse', '--verify', 'HEAD']).status, 0);
  assert.equal(git(['switch', '-c', 'feat/guard-fixture']).status, 0);
  const allowed = git(['commit', '-m', 'test: allow task branch']);
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(spawnSync('git', ['init', '--bare', remote], { encoding: 'utf8' }).status, 0);
  const refusedPush = git(['push', remote, 'HEAD:refs/heads/main']);
  assert.notEqual(refusedPush.status, 0);
  assert.match(refusedPush.stderr, /blocked push.*protected destination/);
  assert.notEqual(git(['--git-dir', remote, 'rev-parse', '--verify', 'refs/heads/main']).status, 0);
  const allowedPush = git(['push', remote, 'HEAD:refs/heads/feat/guard-fixture']);
  assert.equal(allowedPush.status, 0, allowedPush.stderr);
  assert.equal(git(['switch', '-c', 'main']).status, 0);
  const beforeLocal = fs.readFileSync(path.join(root, '.git/config'));
  assert.equal(ideaCli(root, ['hooks', 'disable']).status, 1);
  assert.equal(ideaCli(root, ['hooks', 'disable', '--local', '--repo']).status, 1);
  assert.equal(ideaCli(root, ['hooks', 'disable', '--local', '--preview']).status, 0);
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), beforeLocal);
  assert.equal(ideaCli(root, ['hooks', 'disable', '--local']).status, 0);
  assert.equal(git(['commit', '--allow-empty', '-m', 'test: personal selection']).status, 0);
  assert.equal(ideaCli(root, ['hooks', 'enable', '--local']).status, 0);
  assert.notEqual(git(['commit', '--allow-empty', '-m', 'test: protected again']).status, 0);
  assert.equal(
    git([
      '-c',
      'stavel.allow=false',
      'commit',
      '--allow-empty',
      '-m',
      'test: false remains protected',
    ]).status,
    1,
  );
  assert.equal(
    git(['-c', 'stavel.allow=true', 'commit', '--allow-empty', '-m', 'test: explicit invocation'])
      .status,
    0,
  );
  assert.notEqual(
    git(['commit', '--allow-empty', '-m', 'test: next invocation protected']).status,
    0,
  );
  assert.equal(git(['remote', 'add', 'origin', remote]).status, 0);
  assert.equal(
    git(['-c', 'stavel.allow=true', 'push', 'origin', 'HEAD:refs/heads/main']).status,
    0,
  );
  const entry = JSON.parse(
    fs.readFileSync(path.join(root, '.stavel-config/stavel.config.json'), 'utf8'),
  );
  const pin = fs.readFileSync(path.join(root, '.stavel-config', entry.baseline.path));
  const previewPolicy = ideaCli(root, ['hooks', 'disable', '--repo', '--preview']);
  assert.equal(previewPolicy.status, 0, previewPolicy.stderr);
  const disabledPolicy = ideaCli(root, ['hooks', 'disable', '--repo']);
  assert.equal(disabledPolicy.status, 0, disabledPolicy.stderr);
  assert.equal(git(['commit', '--allow-empty', '-m', 'test: shared selection']).status, 0);
  const enabledPolicy = ideaCli(root, ['hooks', 'enable', '--repo']);
  assert.equal(enabledPolicy.status, 0, enabledPolicy.stderr);
  assert.notEqual(
    git(['commit', '--allow-empty', '-m', 'test: shared protection restored']).status,
    0,
  );
  assert.deepEqual(fs.readFileSync(path.join(root, '.stavel-config', entry.baseline.path)), pin);
  assert.equal(
    JSON.parse(ideaCli(root, ['hooks', 'inspect']).stdout).controls.effectiveEnabled,
    true,
  );
});

test('CLI help explains distinct agent workflows outside a repo without advertising execution subcommands', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-workflow-help-'));
  const cli = path.resolve('dist/stavel.cli.cjs');
  for (const option of ['help', '--help', '-h']) {
    const child = spawnSync(process.execPath, [cli, option], { cwd: root, encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stderr, '');
    for (const mode of [
      'EXPERIMENT',
      'EXPLORE',
      'DESIGN',
      'PLAN',
      'EXECUTE',
      'VIBE',
      'REVIEW',
      'STRICT MODE',
    ])
      assert.ok(child.stdout.includes(mode), mode);
    assert.ok(child.stdout.includes('not CLI execution subcommands'));
    assert.ok(child.stdout.includes('Stories can enter EXPLORE/DESIGN or be produced by PLAN'));
  }
  const unsupported = spawnSync(process.execPath, [cli, 'execute'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(unsupported.status, 1);
  assert.match(unsupported.stderr, /unknown command/);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('guided headless init reports all required input as one JSON result and creates no target files', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-headless-'));
  const cli = path.resolve('dist/stavel.cli.cjs');
  for (const flags of [['--json'], ['--non-interactive']]) {
    const child = spawnSync(process.execPath, [cli, 'init', ...flags, ...initSkillArguments()], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(child.status, 2, child.stderr);
    const result = JSON.parse(child.stdout);
    assert.equal(result.state, 'input-required');
    assert.ok(result.questions.length > 1);
    assert.ok(result.questions.some((item: { id: string }) => item.id === 'project.name'));
    assert.deepEqual(fs.readdirSync(root), []);
  }
});

test('doctor and effective help distinguish mechanical failures, semantic review and agent guidance without adopting', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-headless-doctor-'));
  const cli = path.resolve('dist/stavel.cli.cjs');
  const child = spawnSync(process.execPath, [cli, 'doctor', '--json'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(child.status, 1, child.stderr);
  const report = JSON.parse(child.stdout);
  assert.equal(report.mechanicalPassed, false);
  assert.equal(report.readyForClosure, false);
  assert.ok(
    report.findings.some((finding: { state: string }) => finding.state === 'review-required'),
  );
  const help = spawnSync(process.execPath, [cli, 'help', '--json'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(help.status, 0, help.stderr);
  const capabilities = JSON.parse(help.stdout);
  assert.ok(JSON.stringify(capabilities).includes('conventional'));
  assert.ok(JSON.stringify(capabilities).includes('EXECUTE'));
  assert.deepEqual(fs.readdirSync(root), []);
});

test('new writer flag conflicts and malformed structured input refuse without target changes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-refusal-'));
  const cli = path.resolve('dist/stavel.cli.cjs');
  for (const args of [
    ['init', '--configuration-home', 'invalid'],
    ['doctor', '--apply', '--preview'],
    ['packet', 'plan', '--input', 'absent.json'],
  ]) {
    const child = spawnSync(process.execPath, [cli, ...args, '--json'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(child.status, 1);
    assert.match(child.stderr, /Refused:/);
    assert.deepEqual(fs.readdirSync(root), []);
  }
});

test('work CLI exposes pointer-owned status with read-only missing state and explicit creation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-work-'));
  const cli = path.resolve('dist/stavel.cli.cjs');
  const invoke = (args: string[]) =>
    spawnSync(process.execPath, [cli, 'work', ...args, '--target', root, '--json'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
  const missing = invoke(['list']);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).state, 'missing');
  assert.deepEqual(fs.readdirSync(root), []);
  const args = [
    'create',
    '--capability',
    'cli',
    '--status-file',
    'product/capabilities/cli/cli.status.json',
    '--title',
    'CLI',
    '--owner',
    'fixture',
  ];
  const preview = invoke([...args, '--dry-run']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(fs.readdirSync(root), []);
  const applied = invoke([...args, '--apply']);
  assert.equal(applied.status, 0, applied.stderr);
  const listed = invoke(['list']);
  assert.equal(listed.status, 0, listed.stderr);
  const report = JSON.parse(listed.stdout);
  assert.equal(report.state, 'empty');
  assert.equal(report.capabilities.length, 1);
  assert.equal(report.items.length, 0);
  const registry = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/internal/work-index.json'), 'utf8'),
  );
  assert.deepEqual(Object.keys(registry).sort(), ['capabilities', 'schemaVersion']);
});
test('legacy aligned init honors preview even when explicit name and answers select compatibility adapter', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-legacy-preview-')),
    root = path.join(directory, 'target');
  const answerFile = path.join(directory, 'answers.json');
  fs.writeFileSync(
    answerFile,
    JSON.stringify({
      useDefaults: true,
      answers: {
        'project.name': 'Preview fixture',
        'project.intent': 'Test preview preservation.',
        'source.languages': ['typescript'],
        'verification.commands': 'npm test',
        'product.audience': 'Fixture contributors',
        'product.scope': 'An isolated repository',
        'product.outcomes': 'A preserving compound preview',
      },
      alignment: { confirmed: true, instruction: 'user:fixture:preview-only' },
    }),
  );
  const result = spawnSync(
    process.execPath,
    [
      path.resolve('dist/stavel.cli.cjs'),
      'init',
      '--target',
      root,
      ...initSkillArguments(),
      '--name',
      'Preview fixture',
      '--track',
      'greenfield',
      '--answers',
      answerFile,
      '--preview',
      '--json',
    ],
    { cwd: directory, encoding: 'utf8', timeout: 15000, maxBuffer: 8 * 1024 * 1024 },
  );
  assert.equal(result.status, 0, result.stderr);
  const preview = JSON.parse(result.stdout);
  assert.equal(preview.product, 'stavel');
  assert.ok(preview.operations.length > 0);
  assert.equal(fs.existsSync(root), false);
  assert.equal(preview.plan.kind, 'stavel-init-plan');
  assert.equal(preview.plan.skills.plan.operations.length, 0);
});
test('explicit capability scope selects the same effective override in configuration and contextual help without writes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-scope-'));
  const config = {
    schemaVersion: 1,
    workflow: {
      commits: { convention: 'conventional' },
      scopes: [
        {
          id: 'backend',
          configuration: { schemaVersion: 1, workflow: { commits: { convention: 'none' } } },
        },
      ],
    },
  };
  const file = path.join(root, 'stavel.config.json');
  fs.writeFileSync(file, JSON.stringify(config));
  const original = fs.readFileSync(file);
  const cli = path.resolve('dist/stavel.cli.cjs');
  const explain = spawnSync(
    process.execPath,
    [cli, 'config', 'explain', '--scope', 'backend', '--json'],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(explain.status, 0, explain.stderr);
  assert.equal(JSON.parse(explain.stdout).config.workflow.commits.convention, 'none');
  const help = spawnSync(process.execPath, [cli, 'help', '--scope', 'backend', '--json'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(help.status, 0, help.stderr);
  assert.equal(JSON.parse(help.stdout).conventions.commits.convention, 'none');
  assert.deepEqual(fs.readFileSync(file), original);
  assert.deepEqual(fs.readdirSync(root), ['stavel.config.json']);
});
test('first-install discovery exposes version, readable contextual help and root-bound apply semantics', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-first-install-help-'));
  const executable = path.resolve('dist/stavel.cli.cjs');
  for (const flag of ['--version', '-v']) {
    const child = spawnSync(process.execPath, [executable, flag], { cwd: root, encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim(), fs.readFileSync(path.resolve('VERSION'), 'utf8').trim());
  }
  const human = spawnSync(process.execPath, [executable, 'help', '--target', root], {
    encoding: 'utf8',
  });
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /^Usage: stavel/);
  assert.match(human.stdout, /Plans are bound to their original repository folder/);
  assert.match(human.stdout, /--managed-only/);
  const saved = path.join(root, 'plan.json');
  fs.writeFileSync(saved, JSON.stringify({ root: path.join(root, 'original') }));
  const retarget = spawnSync(
    process.execPath,
    [executable, 'apply', '--plan', saved, '--target', root, '--dry-run'],
    { encoding: 'utf8' },
  );
  assert.equal(retarget.status, 1);
  assert.match(retarget.stderr, /bound to their original folder/);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
  const structured = spawnSync(process.execPath, [executable, 'help', '--target', root, '--json'], {
    encoding: 'utf8',
  });
  assert.equal(structured.status, 0, structured.stderr);
  assert.equal(JSON.parse(structured.stdout).contextual, true);
  fs.writeFileSync(path.join(root, 'input.py'), 'print("read-only")');
  const progress = spawnSync(
    process.execPath,
    [executable, 'inspect', '--target', root, '--progress'],
    { encoding: 'utf8' },
  );
  assert.equal(progress.status, 0, progress.stderr);
  assert.match(progress.stderr, /Scan inventory:/);
  assert.match(progress.stderr, /Scan hashing:/);
  assert.ok(
    JSON.parse(progress.stdout).files.some((file: { path: string }) => file.path === 'input.py'),
  );
  const questions = spawnSync(
    process.execPath,
    [executable, 'questions', '--target', root, '--progress'],
    { encoding: 'utf8' },
  );
  assert.equal(questions.status, 0, questions.stderr);
  assert.match(questions.stderr, /Scan hashing:/);
  assert.ok(Array.isArray(JSON.parse(questions.stdout).questions));
});
