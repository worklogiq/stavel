import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const cli = path.resolve('dist/stavel.cli.cjs');

// Exit the installer so recovery observes a stopped writer and an authentic receipt.
const interrupt = `
  const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
  const sdk = require(process.argv[1]);
  const root = process.cwd();
  const selected = sdk.planGitGuardInstallation({
    root, bundlePath: process.argv[2],
    alignment: { confirmed: true, instruction: 'fixture:isolated activation trial' },
  });
  const rename = fs.renameSync;
  fs.renameSync = (from, to) => {
    if (to === path.join(root, '.git/config')) throw Error('fixture: interrupted config rename');
    return rename(from, to);
  };
  assert.throws(() => sdk.applyPlan(selected.assets), /activation incomplete/);
  assert(fs.existsSync('.git/config.lock'));
  assert(fs.existsSync('.stavel/runtime/writer.lock'));
  assert(fs.existsSync('.stavel-hooks/pre-commit'));
`;

// Record attempts before delegating. Temporary locks can disappear before a snapshot.
const observer = `
  const fs = require('node:fs');
  const log = fs.writeSync.bind(fs, fs.openSync(process.env.GUARD_TRACE, 'w'));
  for (const port of [fs, fs.promises]) {
    for (const key of Object.keys(port)) {
      if (!['writeFile','appendFile','mkdir','createWriteStream','rm','rmdir','rename',
        'unlink','chmod','open','copyFile','truncate'].includes(key.replace(/Sync$/, ''))) continue;
      const original = port[key];
      port[key] = function(...args) {
        if (!key.startsWith('open') || !['r', 'rs', 0, undefined].includes(args[1]))
          log(key + ' ' + args[0] + '\\n');
        return original.apply(this, args);
      };
    }
  }
  const cp = require('node:child_process');
  const spawn = cp.spawnSync;
  cp.spawnSync = function(file, args, options) {
    if (file === 'git') {
      const git = args[0] === '-C' ? args.slice(2) : args;
      if (git[0] !== 'rev-parse' && !(git[0] === 'config' && git.includes('--get')))
        log('unexpected Git operation ' + git[0] + '\\n');
    }
    return spawn(file, args, options);
  };
  require('node:module').syncBuiltinESMExports();
`;

function inventory(root: string) {
  return fs
    .readdirSync(root, { recursive: true, encoding: 'utf8' })
    .sort()
    .map((name) => {
      const file = path.join(root, name);
      const stat = fs.lstatSync(file);
      assert(!stat.isSymbolicLink());
      const hash = stat.isFile()
        ? createHash('sha256').update(fs.readFileSync(file)).digest('hex')
        : '';
      return [name, stat.mode, stat.mtimeMs, hash];
    });
}

for (const [mode, state] of [
  ['resume', 'interrupted'],
  ['rollback', 'interrupted'],
  ['rollback', 'active'],
] as const) {
  test(`hooks ${mode} previews ${state} activation without writes`, (t) => {
    const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'hooks-preview-')));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const target = path.join(dir, 'subject');
    const root = path.join(target, 'repo');
    const home = path.join(target, 'home');
    const temp = path.join(target, 'temp');
    for (const sub of [target, root, home, temp]) fs.mkdirSync(sub);
    const trace = path.join(dir, 'calls');
    const preload = path.join(dir, 'observer.cjs');
    fs.writeFileSync(preload, observer);
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
      HOME: home,
      USERPROFILE: home,
      TMP: temp,
      TEMP: temp,
      TMPDIR: temp,
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: path.join(home, 'global'),
      GUARD_TRACE: trace,
    };
    const exec = (file: string, args: string[], status = 0) => {
      const r = spawnSync(file, args, {
        cwd: root,
        env,
        input: '',
        windowsHide: true,
        encoding: 'utf8',
        timeout: 90000,
      });
      assert.equal(r.status, status, r.error?.message ?? r.stderr);
      if (!status) assert.equal(r.stderr, '');
      return r;
    };
    exec('git', ['init', '-q', '--initial-branch=main']);
    const config = path.join(root, '.git/config');
    const original = fs.readFileSync(config);
    const hook = path.join(root, '.stavel-hooks/pre-commit');
    fs.writeFileSync(
      path.join(root, 'stavel.config.json'),
      JSON.stringify({
        schemaVersion: 1,
        workflow: {
          gitProtection: { enabled: true, protectedBranches: ['main'], hooksPath: '.stavel-hooks' },
        },
      }),
    );
    const canary = path.join(root, 'unrelated.txt');
    fs.writeFileSync(canary, 'preserve', { mode: 0o640 });
    exec(process.execPath, [
      '-e',
      interrupt,
      path.resolve('dist/index.cjs'),
      path.resolve('dist/stavel.git-hook.cjs'),
    ]);
    function invoke(command: string, flags: string[], status = 0) {
      return exec(
        process.execPath,
        ['-r', preload, cli, 'hooks', command, '--target', root, ...flags],
        status,
      );
    }
    if (state === 'active') {
      assert.equal(JSON.parse(invoke('resume', []).stdout).state, 'active');
      assert.notDeepEqual(fs.readFileSync(config), original);
    }
    const before = inventory(target);
    for (const flags of [
      ['--preview'],
      ['--dry-run'],
      ['--preview', '--dry-run', '--json'],
      ['--dry-run', '--preview'],
      ['--apply', '--dry-run', '--json'],
    ]) {
      const result = JSON.parse(invoke(mode, flags).stdout);
      assert.equal(fs.readFileSync(trace, 'utf8'), '', flags.join(' '));
      assert.deepEqual(inventory(target), before);
      assert.equal(result.dryRun, true);
      assert.equal(result.changed, false);
      assert.equal(result.state, mode === 'resume' ? 'not-activated' : 'rolled-back');
      assert.match(result.journal, /^\.git\/stavel-guards\/activation-[a-f0-9]{64}\.json$/);
    }
    const current = fs.readFileSync(config);
    fs.appendFileSync(config, '\n# user edit\n');
    const edited = inventory(target);
    const refusal = invoke(mode, ['--preview'], 1);
    assert.match(refusal.stderr, /config edits|no unique current\/pending/);
    assert.equal(fs.readFileSync(trace, 'utf8'), '');
    assert.deepEqual(inventory(target), edited);
    fs.writeFileSync(config, current);
    const foreign = path.join(root, '.stavel-hooks/foreign');
    fs.writeFileSync(foreign, 'preserve');
    const occupied = inventory(target);
    assert.match(invoke(mode, ['--dry-run'], 1).stderr, /foreign files/);
    assert.equal(fs.readFileSync(trace, 'utf8'), '');
    assert.deepEqual(inventory(target), occupied);
    fs.unlinkSync(foreign);
    const result = JSON.parse(invoke(mode, []).stdout);
    const removesLock = mode === 'rollback' && state === 'interrupted';
    assert.match(
      fs.readFileSync(trace, 'utf8'),
      removesLock ? /unlinkSync .*config\.lock/ : /renameSync .*config\.lock/,
    );
    assert.equal(result.changed, true);
    assert.equal(result.state, mode === 'resume' ? 'active' : 'rolled-back');
    assert.equal(fs.existsSync(hook), mode === 'resume');
    assert.equal(fs.readFileSync(config).equals(original), mode === 'rollback');
    assert.equal(fs.readFileSync(canary, 'utf8'), 'preserve');
    assert.equal(fs.existsSync(config + '.lock'), false);
    assert.equal(fs.existsSync(path.join(root, '.stavel/runtime/writer.lock')), false);
  });
}
