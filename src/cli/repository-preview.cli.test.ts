import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const cli = path.resolve('dist/stavel.cli.cjs');

// Capture attempted effects, including transient locks and rejected writes.
// The observer's descriptor lives outside the measured home.
const observer = String.raw`
const fs = require('node:fs'), cp = require('node:child_process'), path = require('node:path');
const log = fs.writeSync.bind(fs, fs.openSync(process.env.REPO_TRACE, 'w'));
for (const port of [fs, fs.promises]) {
  for (const key of Object.keys(port)) {
    if (!['writeFile','appendFile','mkdir','createWriteStream','rm','rmdir','rename','unlink','chmod',
      'open','copyFile','cp','link','symlink','truncate','utimes'].includes(key.replace(/Sync$/, ''))) continue;
    const original = port[key];
    port[key] = function(...args) {
      if (!key.startsWith('open') || !['r', 'rs', 0, undefined].includes(args[1])) {
        log(key + ' ' + args[0] + '\n');
        const dest = /^(copyFile|cp|link|symlink)/.test(key) ? args[1] : args[0];
        for (const file of key.startsWith('rename') ? args.slice(0, 2) : [dest])
          if (typeof file !== 'number' && !path.resolve(file).startsWith(process.cwd() + path.sep))
            throw Error('write outside fixture');
      }
      const result = original.apply(this, args);
      // Interrupt setup right after the first durable journal, leaving its genuine lock.
      if (process.env.INTERRUPT === '1' && key === 'renameSync' &&
          path.basename(path.dirname(args[1])) === 'journals' && args[1].endsWith('.json'))
        process.exit(87);
      return result;
    };
  }
}
for (const key of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync']) {
  const original = cp[key];
  cp[key] = function(file, args, ...rest) {
    const gitQuery = file === 'git' && Array.isArray(args) && (args.includes('rev-parse') ||
      args.includes('ls-files') || args.includes('for-each-ref') || args.at(-1) === 'remote' ||
      (args.at(-3) === 'symbolic-ref' && args.at(-2) === '--quiet') ||
      (args.includes('config') && (args.includes('--get') || args.includes('--get-all'))));
    if (!gitQuery && !(file === 'node' && args[0] === '--version')) {
      log('unexpected child ' + file + ' ' + args + '\n');
      throw Error('unexpected child');
    }
    return original.call(this, file, args, ...rest);
  };
}
const deny = () => { log('unexpected network\n'); throw Error('unexpected network'); };
require('node:net').Socket.prototype.connect = global.fetch = deny;
require('node:module').syncBuiltinESMExports();
`;

function snapshot(root: string) {
  const digest = createHash('sha256');
  function visit(file: string) {
    const s = fs.lstatSync(file);
    assert(!s.isSymbolicLink());
    digest.update(JSON.stringify([path.relative(root, file), s.mode, s.size, s.mtimeMs]));
    if (s.isDirectory())
      for (const child of fs.readdirSync(file).sort()) visit(path.join(file, child));
    else digest.update(fs.readFileSync(file));
  }
  visit(root);
  return digest.digest('hex');
}

function fixture(t: TestContext) {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'repository-preview-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const home = path.join(dir, 'home'),
    root = path.join(home, 'app'),
    trace = path.join(dir, 'trace'),
    preload = path.join(dir, 'observer.cjs');
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(preload, observer);
  const canary = path.join(root, 'keep.txt');
  fs.writeFileSync(canary, 'unrelated', { mode: 0o640 });
  const env: NodeJS.ProcessEnv = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
    HOME: home,
    USERPROFILE: home,
    TMP: home,
    TEMP: home,
    TMPDIR: home,
    XDG_CONFIG_HOME: home,
    XDG_CACHE_HOME: home,
    GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_OPTIONAL_LOCKS: '0',
    GIT_TERMINAL_PROMPT: '0',
    REPO_TRACE: trace,
  };
  for (const key of ['NODE_OPTIONS', 'NODE_COMPILE_CACHE']) delete env[key];

  function run(args: string[], status = 0, control = false) {
    const before = snapshot(home);
    const r = spawnSync(process.execPath, ['-r', preload, cli, ...args], {
      cwd: home,
      env: { ...env, INTERRUPT: status === 87 ? '1' : '0' },
      encoding: 'utf8',
      windowsHide: true,
      input: '',
      timeout: 120000,
      maxBuffer: 16 * 1024 * 1024,
    });
    assert.ifError(r.error);
    const calls = fs.readFileSync(trace, 'utf8'),
      after = snapshot(home),
      label = args.join(' ');
    if (control) {
      assert.match(calls, /renameSync|openSync/, label);
      assert.notEqual(before, after, label);
    } else {
      assert.equal(calls.slice(0, 300), '', label);
      assert.equal(before, after, label);
    }
    assert.equal(fs.readFileSync(canary, 'utf8'), 'unrelated');
    assert.equal(r.status, status, label + ' ' + r.stderr);
    if (status === 1) {
      assert.equal(r.stdout, '');
      return r.stderr;
    }
    assert.equal(r.stderr, '');
    if (status !== 87) return JSON.parse(r.stdout);
  }

  function plan(guards: boolean) {
    if (guards) {
      const git = spawnSync('git', ['init', '-q', '-b', 'main', root], {
        cwd: home,
        env,
        encoding: 'utf8',
      });
      assert.equal(git.status, 0, git.stderr);
    }
    const answers = path.join(home, 'answers.json'),
      file = path.join(home, 'plan.json');
    fs.writeFileSync(
      answers,
      JSON.stringify({
        useDefaults: true,
        alignment: { confirmed: true, instruction: 'fixture: isolated local adoption' },
        configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: guards } } },
        answers: {
          'project.name': 'Local',
          'project.owner': 'Maintainer',
          'project.intent': 'Preserve actual user preferences.',
          'source.languages': ['typescript'],
          'verification.commands': 'npm test',
          'data.ownership': 'No application persistence, repository records only.',
        },
      }),
    );
    const saved = run([
      'plan',
      '--mode',
      'adopt',
      '--track',
      'existing',
      '--name',
      'Local',
      '--target',
      root,
      '--answers',
      answers,
    ]);
    assert.equal(Boolean(saved.gitGuardActivation), guards);
    assert(saved.operations.length > 0);
    fs.writeFileSync(file, JSON.stringify(saved));
    return { saved, file };
  }
  return { home, root, plan, run };
}

const flags = [
  ['--preview'],
  ['--dry-run'],
  ['--preview', '--dry-run', '--json'],
  ['--dry-run', '--preview', '--non-interactive'],
  ['--apply', '--dry-run', '--json'],
  ['--dry-run', '--apply'],
];

for (const prefix of [[], ['migrate']]) {
  test([...prefix, 'apply preflights a valid saved plan with guard activation'].join(' '), (t) => {
    const { run, plan, root } = fixture(t);
    const { saved, file } = plan(true);
    const args = [...prefix, 'apply', '--plan', file];
    const changed = saved.operations.length;
    for (const request of flags)
      assert.deepEqual(run([...args, ...request]), { ok: true, changed });
    assert.equal(
      run([...args, '--apply', '--preview'], 1),
      'Refused: --apply conflicts with --preview\n',
    );
    const result = run(args, 0, true);
    assert.equal(result.changed, changed);
    assert.equal(result.gitGuards.state, 'active');
    assert(fs.existsSync(path.join(root, '.stavel-hooks/pre-commit')));
    assert.match(run([...args, '--preview'], 1), /Refused:/);
  });

  test(
    [...prefix, 'export-skill previews the actual export without creating its output'].join(' '),
    (t) => {
      const { run, home } = fixture(t);
      const output = path.join(home, 'bundle');
      const args = [...prefix, 'export-skill', '--output', output];
      const previews = flags.map((request) => run([...args, ...request]));
      assert(!fs.existsSync(output));
      const result = run(args, 0, true);
      assert.equal(result.ok, true);
      assert(result.created.includes('SKILL.md'));
      for (const name of result.created) assert(fs.statSync(path.join(output, name)).isFile());
      for (const preview of previews) assert.deepEqual(preview, result);
    },
  );

  for (const verb of ['resume', 'rollback']) {
    const route = [...prefix, verb];
    test(route.join(' ') + ' refuses read-only recovery with an actionable journal', (t) => {
      const { run, root, plan } = fixture(t);
      const { saved, file } = plan(false);
      const resume = verb === 'resume';
      run(['apply', '--plan', file], resume ? 87 : 0, true);
      const journal = '.stavel/journals/' + saved.id + '.json';
      const state = () => JSON.parse(fs.readFileSync(path.join(root, journal), 'utf8')).state;
      assert.equal(state(), resume ? 'applying' : 'complete');
      const args = [...route, '--target', root, '--journal', journal];
      for (const request of flags) {
        const stderr = run([...args, ...request], 1);
        const command = route.join(' ');
        const options = ['--preview', '--dry-run'].filter((option) => request.includes(option));
        const message =
          command +
          ' refuses ' +
          options.join(' ') +
          ': migration recovery has no read-only mode. Inspect the target and retain the journal.';
        if (request.includes('--json'))
          assert.deepEqual(JSON.parse(stderr), {
            code: 'unsupported-read-only-mode',
            command,
            flags: options,
            message,
          });
        else assert.equal(stderr, 'Refused: ' + message + '\n');
      }
      const expected = resume ? 'complete' : 'rolled-back';
      assert.deepEqual(run(args, 0, true), { ok: true, state: expected });
      assert.equal(state(), expected);
      assert.equal(fs.existsSync(path.join(root, saved.operations[0].path)), resume);
    });
  }
}
