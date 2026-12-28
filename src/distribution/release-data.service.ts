import fs from 'node:fs';
import { contained, Refused, jsonText, digest } from '../filesystem/filesystem.service.js';

export const maxBytes = 4 * 1024 * 1024;
export const hash = (v: unknown) => digest(jsonText(v));
export function requireData(ok: unknown, reason = 'unsupported release data'): asserts ok {
  if (!ok) throw new Refused(reason);
}
export function fields(v: unknown, names: string) {
  requireData(
    v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      Object.keys(v).every((k) => names.split(' ').includes(k)),
  );
}
export function nonempty(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    !!v.trim() &&
    !/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(v)
  );
}
export const identifier = (v: unknown) => nonempty(v) && /^[a-z][a-z0-9.-]{0,99}$/.test(v);
export const revision = (v: unknown) => Number.isSafeInteger(v) && Number(v) > 0;
export const list = (v: unknown, max = 32): v is unknown[] =>
  Array.isArray(v) && v.length <= max && new Set(v).size === v.length;

// Bound the descriptor read as well as the initial stat. Never follow a configured link.
export function releaseBytes(root: string, name: string, max = maxBytes) {
  const file = contained(root, name);
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  requireData(stat.isFile() && stat.size <= max, 'release input exceeds byte limit');
  const fd = fs.openSync(file, 'r');
  try {
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const n = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
      requireData(n);
      offset += n;
    }
    requireData(fs.fstatSync(fd).size === stat.size, 'release input changed');
    return bytes;
  } finally {
    fs.closeSync(fd);
  }
}

// Count object separators before JSON.parse so duplicate keys (including escapes)
// and deeply nested structures cannot collapse into a valid release or review.
export function releaseJson<T>(bytes: Buffer): T {
  requireData(bytes.length <= maxBytes);
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let quoted = false,
    depth = 0,
    count = 0;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quoted && c === '\\') i++;
    else if (c === '"') quoted = !quoted;
    else if (!quoted) {
      if (c === '{' || c === '[') requireData(++depth <= 12, 'release nesting limit');
      if (c === '}' || c === ']') depth--;
      if (c === ':') requireData(++count <= 4096 * 48, 'release metadata limit');
    }
  }
  const data = JSON.parse(raw, (key, value) => {
    requireData(
      Buffer.byteLength(key) <= 4096 &&
        (typeof value !== 'string' || Buffer.byteLength(value) <= 4096),
      'release string limit',
    );
    if (value && typeof value === 'object' && !Array.isArray(value))
      count -= Object.keys(value).length;
    return value;
  });
  requireData(!count, 'duplicate release data key');
  return data;
}

// The first supported matrix contains stable releases only, no implicit prerelease paths.
export function version(value: string) {
  requireData(
    typeof value === 'string' &&
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\+[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)?$/.test(
        value,
      ),
    'unsupported release version',
  );
  const parts = value.split('+')[0].split('.').map(Number);
  requireData(parts.every(Number.isSafeInteger));
  return parts;
}
export function compare(a: string, b: string) {
  const x = version(a),
    y = version(b);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
export function bounds(range: string) {
  const match = typeof range === 'string' && /^>=(\S+) <(\S+)$/.exec(range);
  requireData(match && compare(match[1], match[2]) < 0, 'invalid release range');
  return { start: match[1], end: match[2] };
}
export function includes(range: string, target: string) {
  const { start, end } = bounds(range);
  return compare(start, target) <= 0 && compare(target, end) < 0;
}
