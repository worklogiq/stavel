import assert from 'node:assert/strict';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import {
  insertPhilosophySource,
  philosophyEnvelope,
  philosophyIncludeTarget,
  detachPhilosophySource,
} from './philosophy-composition.service.js';

test('managed envelope identity includes its associated directive while preserving authored BOM/CRLF offsets', () => {
  const prefix = '\uFEFF# Local metadata\r\n\r\n';
  const include = '../cache/source.md';
  const managed =
    `<!-- @include(${include}) -->\r\n` +
    `<!-- mdcomposer:include:start source="cache/source.md" sha256="${'a'.repeat(64)}" -->\r\n` +
    '# Inherited\r\n<!-- mdcomposer:include:end -->';
  const text = prefix + managed + '\r\n\r\nAuthored suffix.\r\n';
  const envelope = philosophyEnvelope(text, include);
  assert.equal(envelope.start, prefix.length);
  assert.equal(envelope.end, prefix.length + managed.length);
  assert.equal(envelope.sha256, digest(managed));
  assert.throws(() => philosophyEnvelope(text, 'other.md'), /associated/);
});

test('detachment preserves complete rendered body and outside BOM/CRLF bytes including fenced fake markers', () => {
  const prefix = '\uFEFF# Local metadata\r\n\r\n';
  const include = '../cache/source.md';
  const opening = `<!-- mdcomposer:include:start source="cache/source.md" sha256="${'a'.repeat(64)}" -->`;
  const body = '\r\n# Inherited rule\r\n\r\n```md\r\n<!-- mdcomposer:include:end -->\r\n```\r\n';
  const suffix = '\r\n\r\nAuthored local obligation.\r\n';
  const text =
    prefix +
    `<!-- @include(${include}) -->\r\n` +
    opening +
    body +
    '<!-- mdcomposer:include:end -->' +
    suffix;
  const detached = detachPhilosophySource(text, include);
  assert.equal(detached, prefix + '\r\n' + body + suffix);
  assert.ok(detached.startsWith(prefix));
  assert.ok(detached.endsWith(suffix));
  assert.ok(detached.includes(body));
});

test('detachment refuses unknown or malformed wrappers rather than guessing retained body offsets', () => {
  const include = '../cache/source.md';
  const opening = `<!--  mdcomposer:include:start source="cache/source.md" sha256="${'a'.repeat(64)}" -->`;
  const text = `<!-- @include(${include}) -->\n${opening}\n# Retain\n<!-- mdcomposer:include:end -->`;
  assert.throws(() => detachPhilosophySource(text, include), /unknown/);
  assert.throws(() => detachPhilosophySource(text, 'wrong.md'), /associated/);
  assert.throws(
    () => detachPhilosophySource(text.replace('<!-- mdcomposer:include:end -->', ''), include),
    /regions/,
  );
});

test('include targets encode punctuation and templates replace exactly one standalone insertion marker', () => {
  const include = philosophyIncludeTarget('docs/local.md', 'tools/a file(1).md');
  assert.equal(include, '../tools/a%20file%281%29.md');
  assert.equal(
    insertPhilosophySource('Prefix\r\n<!-- stavel:philosophy-source -->\r\nSuffix', include),
    'Prefix\r\n<!-- @include(../tools/a%20file%281%29.md) -->\r\nSuffix',
  );
  assert.throws(
    () => insertPhilosophySource('Inline <!-- stavel:philosophy-source -->', include),
    /standalone/,
  );
  assert.throws(() => insertPhilosophySource('x'.repeat(1024 * 1024 + 1), include), /byte limit/);
});
