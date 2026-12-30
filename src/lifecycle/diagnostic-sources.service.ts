import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { contained, digest, Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { SourceReference } from './lifecycle.types.js';
import type { PacketFinding, PacketStatus } from './packet-diagnostics.types.js';
import { evidenceSection, sourceBlob } from './source-reference.service.js';

type Snapshot = { bytes: Buffer; hash: string } | { status: PacketStatus };
const MiB = 1024 * 1024;

function representation(bytes: Buffer, expected: string) {
  if (bytes.length > MiB) return;
  const text = bytes.toString('utf8');
  if (!Buffer.from(text).equals(bytes) || text.includes('\0')) return;
  const alternatives = [
    ['add-lf', text + '\n'],
    ['remove-lf', text.replace(/\n$/, '')],
    ['lf', text.replace(/\r\n/g, '\n')],
    ['crlf', text.replace(/\r?\n/g, '\r\n')],
    ['remove-bom', text.replace(/^\uFEFF/, '')],
    ['add-bom', '\uFEFF' + text],
  ];
  return alternatives.find(([, s]) => digest(s) === expected)?.[0];
}

export function compareBytes(source: Snapshot, expected: string | null) {
  if ('status' in source) return { status: source.status, expected, observed: null };
  const observed = source.hash;
  const status: PacketStatus =
    expected === null ? 'observed' : expected === observed ? 'verified' : 'different';
  const candidate = status === 'different' ? representation(source.bytes, expected!) : undefined;
  return { status, expected, observed, ...(candidate ? { representation: candidate } : {}) };
}

/** Cache a bounded, read-only inventory per diagnostic request. Never return its contents. */
export function diagnosticSources(root: string) {
  const files = new Map<string, Snapshot>();
  const blobs = new Map<string, Snapshot>();
  const sections = new Map<string, Snapshot>();
  let remaining = 64 * MiB;
  const deadline = Date.now() + 15000;

  function file(name: string): Snapshot {
    const key = relativeName(name);
    const previous = files.get(key);
    if (previous) return previous;
    const store = (source: Snapshot) => {
      files.set(key, source);
      return source;
    };
    try {
      if (key.length > 1024 || /[\x00-\x1f]/.test(key)) return store({ status: 'unsafe' });
      const target = contained(root, key);
      const stat = fs.statSync(target, { throwIfNoEntry: false });
      if (!stat) return store({ status: 'absent' });
      if (!stat.isFile()) return store({ status: 'unsafe' });
      if (stat.size > Math.min(32 * MiB, remaining)) return store({ status: 'unsupported' });
      const fd = fs.openSync(target, 'r');
      try {
        const bytes = Buffer.allocUnsafe(stat.size);
        remaining -= stat.size;
        let offset = 0;
        while (offset < bytes.length) {
          const size = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
          if (!size) return store({ status: 'unreadable' });
          offset += size;
        }
        if (fs.fstatSync(fd).size !== stat.size) return store({ status: 'unreadable' });
        return store({ bytes, hash: digest(bytes) });
      } finally {
        fs.closeSync(fd);
      }
    } catch (error) {
      return store({ status: error instanceof Refused ? 'unsafe' : 'unreadable' });
    }
  }

  function section(name: string, id: string): Snapshot {
    const key = name + '#stavel-evidence=' + id;
    const previous = sections.get(key);
    if (previous) return previous;
    const source = file(name);
    if ('status' in source) return source;
    if (source.bytes.length > remaining) return { status: 'unsupported' };
    remaining -= source.bytes.length;
    try {
      const bytes = evidenceSection(source.bytes, id);
      const result = { bytes, hash: digest(bytes) };
      sections.set(key, result);
      return result;
    } catch {
      return { status: 'unsupported' };
    }
  }

  // Enforce offline lookup even with a partial clone. No inherited Git routing,
  // lazy fetch, object substitution or discovery above the selected repository.
  function lookup(root: string, args: string[]) {
    const timeout = Math.min(2000, deadline - Date.now());
    if (timeout <= 0 || !remaining) return null;
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)),
    );
    const result = spawnSync('git', ['-C', root, '-c', 'protocol.allow=never', ...args], {
      env: {
        ...env,
        GIT_NO_LAZY_FETCH: '1',
        GIT_ALLOW_PROTOCOL: '',
        GIT_OPTIONAL_LOCKS: '0',
        GIT_NO_REPLACE_OBJECTS: '1',
        GIT_CEILING_DIRECTORIES: path.dirname(root),
      },
      encoding: 'buffer',
      timeout,
      maxBuffer: Math.min(32 * MiB, remaining),
      windowsHide: true,
    });
    return result.status === 0 ? result.stdout : null;
  }
  function historical(ref: Extract<SourceReference, { kind: 'git' }>): Snapshot {
    const key = [ref.commit, ref.blob, ref.path].join(':');
    const previous = blobs.get(key);
    if (previous) return previous;
    const bytes = fs.existsSync(contained(root, '.git')) ? sourceBlob(root, ref, lookup) : null;
    const result: Snapshot = bytes ? { bytes, hash: digest(bytes) } : { status: 'unavailable' };
    remaining -= bytes?.length ?? 0;
    blobs.set(key, result);
    return result;
  }
  return { file, section, historical };
}

const next: Record<PacketStatus, string> = {
  observed: 'Unpinned input. Check the applicable authority.',
  verified: 'Exact match only. Confirm present applicability and authority.',
  absent: 'Locate the original input and verify provenance before recovery.',
  unavailable: 'Obtain independently verified historical bytes or request fresh qualification.',
  unsafe: 'Stop at this boundary and review the locator.',
  unreadable: 'Resolve access or concurrent changes before verification.',
  unsupported: 'Inspect the schema, graph and input size before retrying.',
  different: 'Preserve both revisions and assess impact with the owner. Do not repin.',
  unknown: 'Hold affected claims until the owner establishes the missing evidence.',
};

type Edge = Pick<PacketFinding, 'producer' | 'role' | 'locator' | 'reference' | 'status'> &
  Partial<Pick<PacketFinding, 'expected' | 'observed' | 'representation'>> & {
    scope?: PacketFinding['scope'];
    consumer?: string;
  };

export function inventory() {
  const entries = new Map<string, PacketFinding>();
  function record({
    producer,
    role,
    locator,
    reference,
    status,
    expected = null,
    observed = null,
    representation,
    scope = 'packet',
    consumer,
  }: Edge) {
    const key = JSON.stringify([
      producer,
      scope,
      locator,
      reference,
      status,
      expected,
      observed,
      reference === 'boundary' || reference === 'revision' ? role : null,
    ]);
    const item = entries.get(key) ?? {
      producer,
      scope,
      role,
      roles: [] as string[],
      locator,
      reference,
      status,
      algorithm: 'sha256',
      expected,
      observed,
      direct: [] as string[],
      transitive: [] as string[],
      consumers: [] as string[],
      next: next[status],
      ...(representation ? { representation } : {}),
    };
    if (!item.roles.includes(role)) item.roles.push(role);
    if (consumer && !item.consumers.includes(consumer)) item.consumers.push(consumer);
    entries.set(key, item);
    return item;
  }
  return { record, entries };
}
