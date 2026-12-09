import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { digest, Refused } from '../filesystem/filesystem.service.js';
import { inspectPhilosophyPack } from './philosophy-packs.service.js';
import type { PhilosophyPackManifest } from './philosophy-packs.types.js';

function fixture(t: TestContext) {
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-pack-inspect-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, content: string) => {
    const target = path.join(root, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  const manifest: PhilosophyPackManifest = {
    schemaVersion: 1,
    id: 'engineering.pack',
    version: '1.2.3-rc.1+reviewed',
    ownership: { notice: 'Private fixture ownership; no license grant.' },
    documents: [
      {
        id: 'testing',
        path: 'docs/testing.md',
        subjects: ['testing'],
        applicability: ['typescript'],
        supportingDocuments: ['support/contract.md'],
      },
      {
        id: 'architecture',
        path: 'docs/architecture.md',
        subjects: ['architecture'],
        applicability: [],
        supportingDocuments: [],
      },
    ],
  };
  const save = (value: unknown = manifest) => write('philosophy-pack.json', JSON.stringify(value));
  write(
    'docs/testing.md',
    '\uFEFF# Testing\r\n\r\n[Contract](../support/contract.md#contract)\r\n',
  );
  write('docs/architecture.md', '# Architecture\n');
  write('support/contract.md', '# Contract\n');
  save();
  return { root, write, manifest, save };
}

test('inspection hashes exact bytes and returns deterministic selected closure without writes', (t) => {
  const { root, write } = fixture(t);
  write('unrelated/private.md', '# Unselected and unrelated\n');
  const before = fs.statSync(path.join(root, 'docs/testing.md')).mtimeMs;
  const result = inspectPhilosophyPack({ root, selectedIds: ['testing'] });
  assert.equal(result.root, root);
  assert.deepEqual(result.selectedIds, ['testing']);
  assert.deepEqual(Object.keys(result.contentHashes), ['docs/testing.md', 'support/contract.md']);
  assert.equal(
    result.contentHashes['docs/testing.md'],
    digest('\uFEFF# Testing\r\n\r\n[Contract](../support/contract.md#contract)\r\n'),
  );
  assert.equal(
    result.manifestSha256,
    digest(fs.readFileSync(path.join(root, 'philosophy-pack.json'))),
  );
  assert.equal(fs.statSync(path.join(root, 'docs/testing.md')).mtimeMs, before);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
  assert.equal(fs.existsSync(path.join(root, 'docs/index.md')), false);
  assert.equal(
    fs.readFileSync(path.join(root, 'docs/testing.md'), 'utf8').startsWith('\uFEFF'),
    true,
  );
});

test('selection order is canonical rather than caller order; omitted selection means all documents', (t) => {
  const { root } = fixture(t);
  const result = inspectPhilosophyPack({ root, selectedIds: ['testing', 'architecture'] });
  assert.deepEqual(result.selectedIds, ['architecture', 'testing']);
  assert.deepEqual(result, inspectPhilosophyPack({ root }));
});

test('unknown, repeated and empty explicit selections refuse', (t) => {
  const { root } = fixture(t);
  for (const selectedIds of [['missing'], ['testing', 'testing'], [], ['Testing']]) {
    assert.throws(() => inspectPhilosophyPack({ root, selectedIds }), Refused);
  }
});

test('unsupported fields at every manifest level refuse', (t) => {
  const { root, manifest, save } = fixture(t);
  const cases: unknown[] = [
    { ...manifest, scripts: { install: 'never execute' } },
    { ...manifest, ownership: { ...manifest.ownership, publish: true } },
    { ...manifest, documents: [{ ...manifest.documents[0], predicate: 'return true' }] },
  ];
  for (const value of cases) {
    save(value);
    assert.throws(() => inspectPhilosophyPack({ root }), /unsupported.*field/i);
  }
});

test('schema, ownership, arrays and document scalar types are strictly validated', (t) => {
  const { root, manifest, save } = fixture(t);
  const cases: unknown[] = [
    [],
    { ...manifest, schemaVersion: 2 },
    { ...manifest, ownership: { notice: '' } },
    { ...manifest, ownership: { notice: 'Fixture', license: 7 } },
    { ...manifest, documents: [] },
    { ...manifest, documents: [{ ...manifest.documents[0], subjects: 'testing' }] },
    { ...manifest, documents: [{ ...manifest.documents[0], applicability: [false] }] },
    { ...manifest, documents: [{ ...manifest.documents[0], supportingDocuments: [null] }] },
  ];
  for (const value of cases) {
    save(value);
    assert.throws(() => inspectPhilosophyPack({ root }), Refused);
  }
});

test('strict semantic versions and stable lowercase identities reject ambiguous input', (t) => {
  const { root, manifest, save } = fixture(t);
  for (const version of ['v1.2.3', '01.2.3', '1.2', '1.2.3-01', '1.2.3+', ' 1.2.3']) {
    save({ ...manifest, version });
    assert.throws(() => inspectPhilosophyPack({ root }), /semantic version/);
  }
  for (const id of ['Test', 'one..two', '../escape', 'a_b', '', '-prefix']) {
    save({ ...manifest, id });
    assert.throws(() => inspectPhilosophyPack({ root }), /identity/);
  }
});

test('duplicate identities, document paths, support entries and folded paths refuse', (t) => {
  const { root, manifest, save } = fixture(t);
  const first = manifest.documents[0];
  const second = manifest.documents[1];
  const cases: unknown[] = [
    { ...manifest, documents: [first, { ...second, id: first.id }] },
    { ...manifest, documents: [first, { ...second, path: first.path }] },
    { ...manifest, documents: [first, { ...second, path: 'DOCS/testing.md' }] },
    { ...manifest, documents: [{ ...first, supportingDocuments: [first.path] }] },
    {
      ...manifest,
      documents: [
        { ...first, supportingDocuments: ['support/contract.md', 'support/contract.md'] },
      ],
    },
    {
      ...manifest,
      documents: [first, { ...second, supportingDocuments: ['SUPPORT/contract.md'] }],
    },
  ];
  for (const value of cases) {
    save(value);
    assert.throws(() => inspectPhilosophyPack({ root }), /duplicate|collision/i);
  }
});

test('manifest paths must be portable contained Markdown identities', (t) => {
  const { root, manifest, save } = fixture(t);
  for (const name of [
    '../escape.md',
    '/absolute.md',
    'C:/outside.md',
    'docs/../testing.md',
    'docs\\testing.md',
    'docs/testing.md#heading',
    'docs/testing.md?raw=1',
    'docs/%2e%2e/testing.md',
    'https://example.invalid/source.md',
    'docs/source.txt',
    'docs/CON.md',
  ]) {
    save({ ...manifest, documents: [{ ...manifest.documents[0], path: name }] });
    assert.throws(() => inspectPhilosophyPack({ root }), Refused, name);
  }
});

test('missing unselected source or support files still invalidate the manifest', (t) => {
  const { root, manifest, save } = fixture(t);
  fs.unlinkSync(path.join(root, 'docs/architecture.md'));
  assert.throws(
    () => inspectPhilosophyPack({ root, selectedIds: ['testing'] }),
    /missing.*architecture/,
  );
  save({ ...manifest, documents: [manifest.documents[0]] });
  fs.unlinkSync(path.join(root, 'support/contract.md'));
  assert.throws(() => inspectPhilosophyPack({ root }), /missing.*contract/);
});

test('real AST links and reference definitions require explicit source/support closure', (t) => {
  const { root, write, manifest, save } = fixture(t);
  write(
    'docs/testing.md',
    '# Testing\n\n[Design][architecture]\n\n[architecture]: ./architecture.md\n',
  );
  assert.throws(
    () => inspectPhilosophyPack({ root, selectedIds: ['testing'] }),
    /undeclared.*architecture/,
  );
  manifest.documents[0].supportingDocuments.push('docs/architecture.md');
  save();
  const result = inspectPhilosophyPack({ root, selectedIds: ['testing'] });
  assert.deepEqual(Object.keys(result.contentHashes), [
    'docs/architecture.md',
    'docs/testing.md',
    'support/contract.md',
  ]);
});

test('fenced and inline link/directive examples are not interpreted as imports', (t) => {
  const { root, write } = fixture(t);
  write(
    'docs/testing.md',
    '# Testing\n\n`[example](absent.md)`\n\n```md\n[example](absent.md)\n' +
      '<!-- @include(absent.md) -->\n```\n\n`<!-- @include(absent.md) -->`\n',
  );
  assert.equal(inspectPhilosophyPack({ root }).manifest.id, 'engineering.pack');
});

test('unsafe schemes, escaped paths, non-Markdown resources and malformed links refuse', (t) => {
  const { root, write } = fixture(t);
  for (const destination of [
    'javascript:alert',
    'data:text/html,script',
    'file:///private.md',
    '../../outside.md',
    '%E0%A4%A.md',
    '../support/%2e%2e/%2e%2e/outside.md',
    '../image.png',
  ]) {
    write('docs/testing.md', `# Testing\n\n[Unsafe](${destination})\n`);
    assert.throws(() => inspectPhilosophyPack({ root }), Refused, destination);
  }
});

test('external documentation links are retained as opaque references without acquisition', (t) => {
  const { root, write } = fixture(t);
  write(
    'docs/testing.md',
    '# Testing\n\n[HTTPS](https://example.invalid/unavailable.md)\n' +
      '[Contact](mailto:owner@example.invalid)\n' +
      '[Framework](stavel://framework/docs/internal/index.md)\n',
  );
  assert.equal(Object.keys(inspectPhilosophyPack({ root }).contentHashes).length, 3);
});

test('invalid metadata, unresolved references and missing headings refuse', (t) => {
  const { root, write } = fixture(t);
  for (const content of [
    '# Testing\n<!-- mdcomposer:meta\nstate: [broken\n-->\n',
    '# Testing\n\n[unknown][unresolved]\n',
    '# Testing\n\n[contract](../support/contract.md#absent)\n',
  ]) {
    write('docs/testing.md', content);
    assert.throws(() => inspectPhilosophyPack({ root }), Refused);
  }
});

test('declared include/embed closure is validated by the composition engine without applying it', (t) => {
  const { root, write } = fixture(t);
  const content = '# Testing\r\n\r\n<!-- @embed(../support/contract.md#contract) -->\r\n';
  write('docs/testing.md', content);
  const result = inspectPhilosophyPack({ root, selectedIds: ['testing'] });
  assert.equal(result.contentHashes['support/contract.md'], digest('# Contract\n'));
  assert.equal(fs.readFileSync(path.join(root, 'docs/testing.md'), 'utf8'), content);
});

test('undeclared include source is refused after read-only composition with no side effects', (t) => {
  const { root, write } = fixture(t);
  write('undeclared.md', '# Unlisted content\n');
  const content = '# Testing\n\n<!-- @include(../undeclared.md) -->\n';
  write('docs/testing.md', content);
  assert.throws(() => inspectPhilosophyPack({ root }), /undeclared.*undeclared.md/);
  assert.equal(fs.readFileSync(path.join(root, 'docs/testing.md'), 'utf8'), content);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
});

test('malformed markers, import cycles and external directives refuse', (t) => {
  const { root, write } = fixture(t);
  for (const content of [
    '# Testing\n<!-- mdcomposer:include:start source="x.md" -->\n',
    '# Testing\n\n<!-- @include(./testing.md) -->\n',
    '# Testing\n\n<!-- @include(https://example.invalid/remote.md) -->\n',
  ]) {
    write('docs/testing.md', content);
    assert.throws(() => inspectPhilosophyPack({ root }), Refused);
  }
});

test('fresh inspection detects changed content and refuses a newly malformed manifest', (t) => {
  const { root, write } = fixture(t);
  const first = inspectPhilosophyPack({ root });
  write('support/contract.md', '# Contract\n\nRevised requirement.\n');
  const second = inspectPhilosophyPack({ root });
  assert.notEqual(
    first.contentHashes['support/contract.md'],
    second.contentHashes['support/contract.md'],
  );
  assert.equal(first.manifestSha256, second.manifestSha256);
  write('philosophy-pack.json', '{"schemaVersion":1,');
  assert.throws(() => inspectPhilosophyPack({ root }), /JSON/);
});

test('invalid UTF-8 bytes and oversized declared documents refuse', (t) => {
  const { root, write } = fixture(t);
  fs.writeFileSync(path.join(root, 'support/contract.md'), Buffer.from([0xc3, 0x28]));
  assert.throws(() => inspectPhilosophyPack({ root }), /UTF-8/);
  write('support/contract.md', 'x'.repeat(1024 * 1024 + 1));
  assert.throws(() => inspectPhilosophyPack({ root }), /byte limit/);
});

test('deep composition chains refuse at the bounded composition depth', (t) => {
  const { root, write, manifest, save } = fixture(t);
  const names = Array.from({ length: 34 }, (_, index) => `chain/${index}.md`);
  for (const [index, name] of names.entries()) {
    write(name, `# Part ${index}\n\n${index < 33 ? `<!-- @include(./${index + 1}.md) -->\n` : ''}`);
  }
  write('docs/testing.md', '# Testing\n\n<!-- @include(../chain/0.md) -->\n');
  manifest.documents[0].supportingDocuments.push(...names);
  save();
  assert.throws(() => inspectPhilosophyPack({ root }), /depth exceeds/);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
});

test('repeated includes refuse expansion beyond the bounded composed document size', (t) => {
  const { root, write } = fixture(t);
  write('support/contract.md', '# Contract\n\n' + 'x'.repeat(950000) + '\n');
  write(
    'docs/testing.md',
    '# Testing\n\n' +
      Array.from({ length: 12 }, () => '<!-- @include(../support/contract.md) -->\n\n').join(''),
  );
  assert.throws(() => inspectPhilosophyPack({ root }), /Expanded document exceeds/);
});

test('symlink and junction sources are refused without following their outside contents', (t) => {
  const { root, manifest, save } = fixture(t);
  const outside = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-pack-outside-')));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.writeFileSync(path.join(outside, 'contract.md'), '# Outside\n');
  try {
    fs.symlinkSync(
      outside,
      path.join(root, 'linked'),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EPERM')
      return t.skip('Host forbids creating links.');
    throw error;
  }
  manifest.documents[0].supportingDocuments = ['linked/contract.md'];
  save();
  assert.throws(() => inspectPhilosophyPack({ root }), /symlink|junction/);
  assert.equal(fs.readFileSync(path.join(outside, 'contract.md'), 'utf8'), '# Outside\n');
});
