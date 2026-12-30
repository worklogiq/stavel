import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { assertNoLinks, Refused } from '../filesystem/filesystem.service.js';
import type { CliIo } from './cli.types.js';

declare const STAVEL_MDCOMPOSER_SHA256: string;

// Only the local composition interface is part of Stavel. Upstream acquire can
// contact a provider even in dry-run mode.
const commands = ['compose', 'index', 'include', 'embed', 'lint', 'metadata', 'plan', 'apply'];

function helper(): string {
  const name = path.join(__dirname, 'mdcomposer.cli.cjs');
  const problem =
    'packaged mdcomposer CLI is missing or differs from this build; rebuild or reinstall the complete package';
  assertNoLinks(name);
  if (
    !fs.existsSync(name) ||
    !fs.statSync(name).isFile() ||
    typeof STAVEL_MDCOMPOSER_SHA256 === 'undefined' ||
    createHash('sha256').update(fs.readFileSync(name)).digest('hex') !== STAVEL_MDCOMPOSER_SHA256
  )
    throw new Refused(problem);
  return name;
}
function limit(name: string, fallback: number): number {
  const text = process.env[name];
  if (text === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(text) || Number(text) > 2147483647) throw new Refused('invalid ' + name);
  return Number(text);
}

function option(args: string[], key: string) {
  let value: string | undefined;
  for (const [i, word] of args.entries()) {
    if (word === key) value = args[i + 1];
    else if (word.startsWith(key + '=')) value = word.slice(key.length + 1);
  }
  return value;
}

function spool(args: string[], ceiling: number) {
  const parent = fs.realpathSync(os.tmpdir());
  const roots = [process.cwd()];
  const rootArg = option(args, '--root');
  if (rootArg) roots.push(path.resolve(rootArg));
  const plan = option(args, '--plan');
  if (args[0] === 'apply' && plan && !rootArg) {
    const stat = fs.statSync(plan);
    if (!stat.isFile() || stat.size > ceiling)
      throw new Refused('specify --root for a large apply plan');
    const bound = JSON.parse(fs.readFileSync(plan, 'utf8')).root;
    if (typeof bound !== 'string' || !bound) throw new Refused('missing apply plan root');
    roots.push(path.resolve(bound));
    // Require the helper to check the same scope even if the plan changes.
    args.push('--root', bound);
  }
  for (const root of roots) {
    const relative = path.relative(fs.existsSync(root) ? fs.realpathSync(root) : root, parent);
    if (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))
      throw new Refused(
        'structured output needs private temporary storage outside the work inventory',
      );
  }
  const dir = fs.mkdtempSync(path.join(parent, 'stavel-docs-'));
  const name = path.join(dir, 'stdout');
  let fd: number;
  try {
    fd = fs.openSync(name, 'wx+', 0o600);
  } catch (error) {
    fs.rmdirSync(dir);
    throw error;
  }
  return {
    fd,
    close() {
      fs.closeSync(fd);
      assertNoLinks(name);
      fs.unlinkSync(name);
      fs.rmdirSync(dir);
    },
  };
}

// Windows process stdio can synchronously block the event loop. Only the
// relay touches the inherited descriptor. The supervisor writes to an async
// child pipe and owns the deadline, helper and spool throughout.
function windowsWriter(fd: 1 | 2, controller: AbortController) {
  const child = spawn(process.execPath, ['-e', 'process.stdin.pipe(process.stdout)'], {
    stdio: ['pipe', fd, 'ignore'],
    windowsHide: true,
  });
  const stop = () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  };
  const broken = () => controller.abort(new Refused('documentation consumer disconnected'));
  controller.signal.addEventListener('abort', stop, { once: true });
  child.stdin!.on('error', broken);
  child.once('error', broken);
  const closed = new Promise<void>((resolve) => {
    child.once('close', (status) => {
      controller.signal.removeEventListener('abort', stop);
      if (status !== 0) broken();
      resolve();
    });
  });
  return { input: child.stdin!, closed };
}

// Wait for each write callback. A slow recipient must not accumulate an unbounded queue.
function channel(
  stream: NodeJS.WriteStream,
  callback: ((text: string) => void) | undefined,
  controller: AbortController,
  stalled: () => void,
) {
  const decoder = new StringDecoder('utf8');
  const { signal } = controller;
  let relay: ReturnType<typeof windowsWriter> | undefined;
  const write = async (chunk: Buffer, final = false) => {
    signal.throwIfAborted();
    if (callback) {
      callback(final ? decoder.end(chunk) : decoder.write(chunk));
      return;
    }
    if (!chunk.length) return;
    if (process.platform === 'win32') {
      relay ??= windowsWriter(stream === process.stdout ? 1 : 2, controller);
    }
    const destination = relay?.input ?? stream;
    await new Promise<void>((resolve, reject) => {
      const cancel = () => {
        // A write callback may never fire when a pipe stays open without reading.
        stalled();
        reject(signal.reason);
      };
      signal.addEventListener('abort', cancel, { once: true });
      destination.write(chunk, (error: Error | null | undefined) => {
        signal.removeEventListener('abort', cancel);
        if (error) reject(error);
        else resolve();
      });
    });
  };
  return Object.assign(write, {
    async finish() {
      if (!relay) return;
      relay.input.end();
      await relay.closed;
    },
  });
}

async function diagnostics(
  source: import('node:stream').Readable,
  write: ReturnType<typeof channel>,
) {
  let remaining = 64 * 1024;
  let truncated = false;
  for await (const chunk of source) {
    if (remaining > 0) await write(chunk.subarray(0, remaining));
    if (chunk.length > remaining) truncated = true;
    remaining = Math.max(0, remaining - chunk.length);
  }
  await write(Buffer.from(truncated ? '\n[stavel: stderr truncated]\n' : ''), true);
}

async function output(
  source: import('node:stream').Readable,
  write: ReturnType<typeof channel>,
  file: ReturnType<typeof spool> | undefined,
  ceiling: number,
) {
  let size = 0;
  for await (const chunk of source) {
    if (!file) {
      await write(chunk);
      continue;
    }
    size += chunk.length;
    if (size > ceiling) throw new Refused('structured output exceeds STAVEL_DOCS_MAX_BYTES');
    let offset = 0;
    while (offset < chunk.length) {
      const count = fs.writeSync(file.fd, chunk, offset, chunk.length - offset);
      if (!count) throw new Refused('short write to structured output spool');
      offset += count;
    }
  }
  if (!file) await write(Buffer.alloc(0), true);
}

function validated(fd: number): Buffer {
  const bytes = Buffer.allocUnsafe(fs.fstatSync(fd).size);
  let offset = 0;
  while (offset < bytes.length) {
    const count = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
    if (!count) throw new Refused('incomplete structured output spool');
    offset += count;
  }
  try {
    JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new Refused('invalid JSON from packaged mdcomposer');
  }
  return bytes;
}

export async function runDocs(args: string[], io: CliIo, stalled: () => void): Promise<number> {
  const structured =
    (args.includes('--json') || args[0] === 'plan') &&
    !args.some((a) => a === '--help' || a === '-h');
  const controller = new AbortController();
  const { signal } = controller;
  const out = channel(process.stdout, io.out, controller, stalled);
  const err = channel(process.stderr, io.error, controller, stalled);
  let sent = false;
  let childStatus: number | null = null;
  let file: ReturnType<typeof spool> | undefined;
  let timer: NodeJS.Timeout | undefined;
  const cancel = () => controller.abort(new Refused('documentation command cancelled'));
  const broken = () => controller.abort(new Refused('documentation consumer disconnected'));
  process.on('SIGINT', cancel);
  process.on('SIGTERM', cancel);
  process.stdout.on('error', broken);
  process.stderr.on('error', broken);
  try {
    args = args.slice();
    const name = helper();
    if (!args.length || args.includes('--help') || args.includes('-h')) {
      await out(
        Buffer.from(
          'stavel docs <command> [options] — offline mdcomposer\n' +
            'Commands: ' +
            commands.join(', ') +
            '\n' +
            'Use --root PATH for documents. Select inputs with --input PATH and settings with --config FILE.\n' +
            'lint [links|metadata|all] reads only. metadata init adds missing metadata.\n' +
            'plan emits JSON. --output-plan FILE saves it. apply --plan FILE writes reviewed changes.\n' +
            'Use --dry-run to preview writes and --json for structured output.\n',
        ),
        true,
      );
      await out.finish();
      return 0;
    }
    if (!commands.includes(args[0]!) || args.some((a) => /^--(?:private|refresh)(?:=|$)/.test(a)))
      throw new Refused('unsupported local docs operation or option. See stavel docs --help');
    const ceiling = limit('STAVEL_DOCS_MAX_BYTES', 64 * 1024 * 1024);
    const timeout = limit('STAVEL_DOCS_TIMEOUT_MS', 300000);
    if (structured) file = spool(args, ceiling);
    const child = spawn(process.execPath, [name, ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      windowsHide: true,
    });
    const stop = () => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    };
    signal.addEventListener('abort', stop, { once: true });
    timer = setTimeout(
      () => controller.abort(new Refused('documentation command timed out')),
      timeout,
    );
    const closed = new Promise<void>((resolve) => {
      child.once('error', (error) => controller.abort(error));
      child.once('close', (code, reason) => {
        childStatus = code;
        if (reason) controller.abort(new Refused('documentation child stopped by ' + reason));
        resolve();
      });
    });
    const drain = async (p: Promise<void>) => {
      try {
        await p;
      } catch (error) {
        controller.abort(error);
      }
    };
    await Promise.all([
      closed,
      drain(output(child.stdout, out, file, ceiling)),
      drain(
        structured ? diagnostics(child.stderr, err) : output(child.stderr, err, undefined, ceiling),
      ),
    ]);
    signal.throwIfAborted();
    if (file) {
      const bytes = validated(file.fd);
      const completed = file;
      file = undefined;
      completed.close();
      for (let start = 0; start < bytes.length; start += 65536) {
        sent = true;
        await out(bytes.subarray(start, start + 65536), start + 65536 >= bytes.length);
      }
    }
    await Promise.all([out.finish(), err.finish()]);
    signal.throwIfAborted();
    return childStatus ?? 1;
  } catch (error) {
    controller.abort(error);
    await Promise.all([out.finish(), err.finish()]);
    const message = (error as Error).message;
    const report = structured && !sent && !process.stdout.destroyed;
    const diagnostic = report
      ? JSON.stringify({ error: { message, childStatus } }) + '\n'
      : 'Refused: ' + message + ' (child status ' + (childStatus ?? 'unknown') + ')\n';
    if (!report && process.stderr.destroyed) return 1;
    const reporting = new AbortController();
    const deadline = setTimeout(() => reporting.abort(), 500);
    const diagnosticChannel = channel(
      report ? process.stdout : process.stderr,
      report ? io.out : io.error,
      reporting,
      stalled,
    );
    try {
      await diagnosticChannel(Buffer.from(diagnostic), true);
      await diagnosticChannel.finish();
    } catch {
      reporting.abort();
      await diagnosticChannel.finish();
    } finally {
      clearTimeout(deadline);
    }
    return 1;
  } finally {
    clearTimeout(timer);
    process.off('SIGINT', cancel);
    process.off('SIGTERM', cancel);
    process.stdout.off('error', broken);
    process.stderr.off('error', broken);
    file?.close();
  }
}
