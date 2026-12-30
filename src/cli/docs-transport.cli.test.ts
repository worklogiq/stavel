import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const hash = (contents: string | Buffer) => createHash('sha256').update(contents).digest('hex');
const synthetic = String.raw`
const fs=require('node:fs');
const {once}=require('node:events');
const kind=process.argv[3];
fs.writeFileSync(process.env.HELPER_PID,String(process.pid));
async function send(stream,bytes) {
  if(!stream.write(bytes))await once(stream,'drain');
}
(async()=>{
 if(kind==='wait'||kind==='pipe'){
   // Never leave a test child running indefinitely if cancellation regresses.
   setTimeout(()=>process.exit(97),15000);
   if (kind==='pipe') for (;;) await send(process.stdout,Buffer.alloc(65536,97));
   process.stdout.write('{"incomplete":');
   return;
 }
 if(kind==='noisy'){
   const chunk=Buffer.alloc(65536,98);
   for(let i=0;i<64;i++)await send(process.stderr,chunk);
   return;
 }
 if(kind==='huge'){
   await send(process.stdout,'"');
   const chunk=Buffer.alloc(65536,97);
   for(let i=0;i<1040;i++)await send(process.stdout,chunk);
   await send(process.stdout,'"');
   return;
 }
 if(kind==='invalid'){
   process.exitCode=7;
   process.stdout.write('{"first":true}{"second":false}');
   return;
 }
 if(kind==='bad-encoding'){
   process.stdout.write(Buffer.from([34,255,34]));
   return;
 }
 if(kind==='small'){
   process.stdout.write('{"ok":true}');
   return;
 }
 process.exitCode=kind==='validation'?1:0;
 const utf8=Buffer.from([240,159,154,128]);
 await send(process.stdout,' { "text": "');
 await send(process.stdout,utf8.subarray(0,2));
 await send(process.stderr,'diagnostic-start\n');
 await new Promise(done=>setTimeout(done,8));
 await send(process.stdout,utf8.subarray(2));
 await Promise.all([
   send(process.stderr,Buffer.alloc(300000,98)),
   send(process.stdout,Buffer.alloc(3*1024*1024+17,97))
 ]);
 await send(process.stdout,'", "ok": false }\r\n');
 await send(process.stderr,'\ndiagnostic-end\n');
})();
`;

function fixture(t: test.TestContext) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-docs-cli-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const cwd = path.join(base, 'project'),
    tmp = path.join(base, 'private'),
    dist = path.join(base, 'installed', 'dist');
  for (const dir of [cwd, tmp, dist]) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(tmp, 'foreign'), 'preserve');
  const cli = path.join(dist, 'stavel.cli.cjs'),
    helper = path.join(dist, 'mdcomposer.cli.cjs');
  const pid = path.join(base, 'helper.pid');
  const original = fs.readFileSync('dist/stavel.runtime.cjs', 'utf8');
  const expected = hash(fs.readFileSync('dist/mdcomposer.cli.cjs'));
  assert.equal(original.split(expected).length, 2, 'packaged helper digest is pinned once');
  // Isolate one controlled distribution. Production bytes and the validation path remain untouched.
  const runtime = original.replace(expected, hash(synthetic));
  fs.writeFileSync(path.join(dist, 'stavel.runtime.cjs'), runtime);
  fs.writeFileSync(
    cli,
    fs
      .readFileSync('dist/stavel.cli.cjs', 'utf8')
      .replace(hash(original), hash(runtime))
      .replace(expected, hash(synthetic)),
  );
  fs.writeFileSync(helper, synthetic);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TMP: tmp,
    TEMP: tmp,
    TMPDIR: tmp,
    HELPER_PID: pid,
  };
  delete env.STAVEL_DOCS_MAX_BYTES;
  delete env.STAVEL_DOCS_TIMEOUT_MS;
  const run = (
    scenario: string | string[],
    extra: NodeJS.ProcessEnv = {},
    direct = false,
    human = false,
  ) => {
    if (fs.existsSync(pid)) fs.unlinkSync(pid);
    const args = direct ? [helper] : [cli, 'docs'];
    if (!Array.isArray(scenario) || scenario[0] === 'small') args.push('compose');
    const result = spawnSync(
      process.execPath,
      [...args, ...(Array.isArray(scenario) ? scenario : [scenario]), ...(human ? [] : ['--json'])],
      {
        cwd,
        env: { ...env, ...extra },
        timeout: 25000,
        maxBuffer: 8 * 1024 * 1024,
        shell: false,
      },
    );
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
  };
  const clean = () => {
    assert.deepEqual(fs.readdirSync(tmp), ['foreign']);
    assert.equal(fs.readFileSync(path.join(tmp, 'foreign'), 'utf8'), 'preserve');
    assert.deepEqual(fs.readdirSync(cwd), []);
    assert.throws(() => process.kill(Number(fs.readFileSync(pid, 'utf8')), 0), { code: 'ESRCH' });
  };
  return { base, cwd, tmp, cli, helper, pid, env, run, clean };
}

function diagnostic(result: ReturnType<ReturnType<typeof fixture>['run']>) {
  assert.equal(result.status, 1, result.stderr.toString().slice(-300));
  const value = JSON.parse(result.stdout.toString());
  assert.ok(value.error.message);
  assert.ok(Object.hasOwn(value.error, 'childStatus'));
  return value.error;
}

test('docs rejects acquisition and unrelated bundle operations before launching a helper', (t) => {
  const f = fixture(t);
  for (const args of [
    ['acquire', '--dry-run'],
    ['bundle'],
    ['verify-bundle'],
    ['transform'],
    ['export-skill'],
    ['compose', '--private=org/repo'],
    ['plan', '--refresh'],
    ['--root', '.', 'acquire'],
  ]) {
    assert.match(diagnostic(f.run(args)).message, /unsupported local docs/);
    assert.equal(fs.existsSync(f.pid), false);
  }
  const help = f.run(['--help'], {}, false, true);
  assert.equal(help.status, 0);
  assert.doesNotMatch(help.stdout.toString(), /acquire|transform|bundle/);
  assert.equal(fs.existsSync(f.pid), false);
});

test('bundled docs rejects malformed options and conflicting saved plans before writes', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-plan-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const doc = path.join(root, 'doc.md');
  const body = '# Local\n';
  fs.writeFileSync(doc, body);
  for (const args of [
    ['plan', '--input'],
    ['lint', '--dry-run'],
    ['plan', '--unsupported'],
    ['plan', '--output-plan', 'doc.md'],
    ['plan', '--output-plan', 'index.md'],
  ]) {
    const result = spawnSync(
      process.execPath,
      ['dist/stavel.cli.cjs', 'docs', args[0]!, '--root', root, ...args.slice(1), '--json'],
      { encoding: 'utf8' },
    );
    assert.equal(
      result.status,
      args.includes('--output-plan') ? 1 : 2,
      result.stdout + result.stderr,
    );
    assert.equal(JSON.parse(result.stdout).ok, false);
    assert.deepEqual(fs.readdirSync(root), ['doc.md']);
    assert.equal(fs.readFileSync(doc, 'utf8'), body);
  }
});

test('docs structured validation preserves exact helper bytes and bounded diagnostics', (t) => {
  const { run, clean } = fixture(t);
  for (const kind of ['large', 'validation']) {
    const reference = run(kind, {}, true);
    assert.equal(reference.status, kind === 'validation' ? 1 : 0);
    assert.ok(reference.stdout.length > 3 * 1024 * 1024);
    assert.equal(JSON.parse(reference.stdout.toString()).text.codePointAt(0), 0x1f680);
    const actual = run(kind);
    assert.equal(actual.status, reference.status);
    assert.equal(hash(actual.stdout), hash(reference.stdout));
    const cap = 64 * 1024;
    assert.deepEqual(actual.stderr.subarray(0, cap), reference.stderr.subarray(0, cap));
    assert.ok(actual.stderr.length < cap + 256);
    assert.match(actual.stderr.subarray(cap).toString(), /truncat/i);
    clean();
  }
  const human = run('validation', {}, false, true);
  const direct = run('validation', {}, true, true);
  assert.equal(human.status, 1);
  assert.equal(hash(human.stdout), hash(direct.stdout));
  assert.equal(hash(human.stderr), hash(direct.stderr));
  clean();
});

test('docs rejects missing and substituted helpers without launching checkout lookalikes', (t) => {
  const f = fixture(t);
  const shadow = path.join(f.cwd, 'dist');
  fs.mkdirSync(shadow);
  fs.copyFileSync(f.helper, path.join(shadow, 'mdcomposer.cli.cjs'));
  fs.unlinkSync(f.helper);
  assert.match(diagnostic(f.run('small')).message, /reinstall/i);
  assert.equal(fs.existsSync(f.pid), false);
  fs.writeFileSync(f.helper, synthetic + '\n// changed bytes');
  assert.match(diagnostic(f.run('small')).message, /mismatch|verif|integrity|reinstall/i);
  assert.equal(fs.existsSync(f.pid), false);
  fs.copyFileSync(path.join(shadow, 'mdcomposer.cli.cjs'), f.helper);
  const restored = f.run('small');
  assert.equal(restored.status, 0);
  assert.equal(restored.stdout.toString(), '{"ok":true}');
});

test('docs refuses malformed output before forwarding, bounds spooling and stops timed out children', (t) => {
  const f = fixture(t);
  const invalid = diagnostic(f.run('invalid'));
  assert.equal(invalid.childStatus, 7);
  f.clean();
  diagnostic(f.run('bad-encoding'));
  f.clean();
  diagnostic(f.run('small', { STAVEL_DOCS_MAX_BYTES: '10' }));
  f.clean();
  assert.equal(f.run('small', { STAVEL_DOCS_MAX_BYTES: '11' }).status, 0);
  f.clean();
  const huge = diagnostic(f.run('huge'));
  assert.match(huge.message, /limit|quota|bytes|exceed/i);
  f.clean();
  const timeout = diagnostic(f.run('wait', { STAVEL_DOCS_TIMEOUT_MS: '2000' }));
  assert.match(timeout.message, /time/i);
  f.clean();
  const denied = path.join(f.tmp, 'foreign');
  diagnostic(f.run('small', { TMP: denied, TEMP: denied, TMPDIR: denied }));
  assert.equal(fs.existsSync(f.pid), false);
  assert.deepEqual(fs.readdirSync(f.tmp), ['foreign']);
});

test('docs rejects spooling inside the effective project before launching the helper', (t) => {
  const f = fixture(t);
  const plan = path.join(f.base, 'apply.plan.json');
  fs.writeFileSync(plan, JSON.stringify({ root: f.tmp }));
  for (const args of [
    ['small', '--root=' + f.tmp],
    ['small', '--root', f.cwd, '--root', f.tmp],
    ['apply', '--plan', plan],
  ]) {
    const error = diagnostic(f.run(args));
    assert.match(error.message, /outside the work inventory/i);
    assert.equal(error.childStatus, null);
    assert.equal(fs.existsSync(f.pid), false);
    assert.deepEqual(fs.readdirSync(f.tmp), ['foreign']);
  }
  assert.equal(f.run(['small', '--root', f.tmp, '--root', f.cwd]).status, 0);
  f.clean();
});

for (const structured of [true, false]) {
  test(
    'docs times out with an open, unread ' + (structured ? 'JSON stdout' : 'human stderr'),
    async (t) => {
      const f = fixture(t);
      // Observe all descendants, including any output relays, without depending
      // on a particular relay count or implementation.
      const log = path.join(f.base, 'processes');
      const preload = path.join(f.base, 'record.cjs');
      fs.writeFileSync(
        preload,
        "require('node:fs').appendFileSync(process.env.PID_LOG, process.pid + '\\n')",
      );
      const child = spawn(
        process.execPath,
        [f.cli, 'docs', 'compose', ...(structured ? ['large', '--json'] : ['noisy'])],
        {
          cwd: f.cwd,
          env: {
            ...f.env,
            STAVEL_DOCS_TIMEOUT_MS: '2000',
            PID_LOG: log,
            NODE_OPTIONS: [
              f.env.NODE_OPTIONS,
              '--require="' + preload.split(path.sep).join('/') + '"',
            ]
              .filter(Boolean)
              .join(' '),
          },
          timeout: 12000,
          killSignal: 'SIGKILL',
        },
      );
      // Hold the consumer open, without closing or draining the saturated pipe until process exit.
      const blocked = structured ? child.stdout : child.stderr;
      blocked.pause();
      const messages: Buffer[] = [];
      (structured ? child.stderr : child.stdout).on('data', (chunk) => messages.push(chunk));
      const ended = once(child, 'close');
      const [status, signal] = await once(child, 'exit');
      blocked.destroy();
      await ended;
      assert.equal(signal, null, 'wrapper exceeded the outer watchdog');
      assert.equal(status, 1);
      if (structured) assert.match(Buffer.concat(messages).toString(), /timed out/i);
      f.clean();
      const pids = fs.readFileSync(log, 'utf8').trim().split('\n').map(Number);
      assert.ok(pids.includes(child.pid!) && pids.includes(Number(fs.readFileSync(f.pid, 'utf8'))));
      for (const pid of pids) assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
    },
  );
}

test('docs cancels an incomplete JSON stream and closes a broken human consumer', async (t) => {
  const f = fixture(t);
  // Windows child.kill force-terminates Node. Emit the console interrupt into the wrapper there.
  const preload = path.join(f.base, 'interrupt.cjs');
  fs.writeFileSync(
    preload,
    `
 const timer=setInterval(()=>{
   if(require('node:fs').existsSync(process.env.HELPER_PID)){
     clearInterval(timer);
     process.emit('SIGINT','SIGINT');
   }
 },10);
 timer.unref();
 `,
  );
  const windows = process.platform === 'win32';
  const child = spawn(
    process.execPath,
    [...(windows ? ['--require', preload] : []), f.cli, 'docs', 'compose', 'wait', '--json'],
    { cwd: f.cwd, env: f.env, timeout: 25000 },
  );
  const closed = once(child, 'close');
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk) => chunks.push(chunk));
  child.stderr.resume();
  if (!windows) {
    const deadline = Date.now() + 10000;
    while (!fs.existsSync(f.pid) && Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 15));
    child.kill('SIGINT');
  }
  const [status, signal] = await closed;
  assert.equal(signal, null);
  assert.equal(status, 1);
  assert.match(
    JSON.parse(Buffer.concat(chunks).toString()).error.message,
    /cancel|interrupt|SIGINT/i,
  );
  f.clean();
  fs.unlinkSync(f.pid);
  const pipe = spawn(process.execPath, [f.cli, 'docs', 'compose', 'pipe'], {
    cwd: f.cwd,
    env: f.env,
    timeout: 25000,
  });
  const ended = once(pipe, 'close');
  pipe.stderr.resume();
  const [prefix] = await once(pipe.stdout, 'data');
  pipe.stdout.destroy();
  const [pipeStatus, pipeSignal] = await ended;
  assert.ok(prefix.length > 0 && prefix.every((byte: number) => byte === 97));
  assert.equal(pipeSignal, null);
  assert.equal(pipeStatus, 1);
  f.clean();
});
