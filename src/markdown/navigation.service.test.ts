import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { checkRepository } from '../checking/checking.service.js';
import { applyPlan, rollbackMigration, verifyPlan } from '../migration/migration.service.js';
import { planNavigation } from './navigation.service.js';

const generated = '<!-- mdcomposer:index:start -->\n\nOld listing\n\n<!-- mdcomposer:index:end -->';
function fixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-navigation-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  const files = new Map<string, string>();
  function write(name: string, text: string) {
    const filename = path.join(root, name);
    files.set(name, text);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, text);
  }
  function page(
    name: string,
    body = '',
    title = 'Page',
    owner = 'writer',
    metadata = '',
    audience = name.startsWith('site/') ? 'public' : 'internal',
  ) {
    write(
      name,
      [
        '# ' + title,
        '',
        '<!-- mdcomposer:meta',
        'title: ' + title,
        'kind: guide',
        'audience: ' + audience,
        'owner: ' + owner,
        'state: draft',
        'updated: 2026-12-27',
        metadata,
        '-->',
        '',
        body,
      ].join('\r\n'),
    );
  }
  const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');
  const unchanged = () => {
    for (const [name, text] of files) assert.equal(read(name), text, name);
  };
  const sourceRoot = process.cwd();
  const preview = () => planNavigation({ root, instruction: 'fixture:approved', sourceRoot });
  write(
    '.stavel-config/stavel.config.json',
    JSON.stringify({ schemaVersion: 1, topics: { taxonomy: 'docs.json' } }),
  );
  write(
    '.stavel-config/docs.json',
    JSON.stringify({ schemaVersion: 1, documentation: { roots: ['staff', 'site'] } }),
  );
  page('staff/index.md', generated, 'Staff');
  page('staff/private.md', 'Hidden text', 'Secret');
  page('site/index.md', generated, 'Welcome');
  page('site/a.md', 'Handwritten content', 'Alpha');
  return { root, sourceRoot, files, write, page, read, unchanged, preview };
}

test('partition custom roots, checked nested imports, labels and journaled recovery are repeatable', async (t) => {
  const { root, sourceRoot, page, preview, read, unchanged } = fixture(t);
  page('site/a.md', '<!-- @include(child/b.md) -->', 'Alpha', 'design');
  page('site/c.md', '## Facts\n\nReal text', 'Alpha', 'build');
  page('site/child/index.md', generated, 'Child');
  page('site/child/b.md', '<!-- @embed(../c.md#facts) -->', 'Beta');
  const result = preview();
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.ok, true);
  assert(result.plan);
  const readOnly = planNavigation({ root, sourceRoot });
  assert.equal(readOnly.plan, undefined);
  assert.deepEqual(result.edges, readOnly.edges);
  assert.equal(applyPlan(result.plan, { dryRun: true }).changed, 7);
  unchanged();
  assert(!fs.existsSync(path.join(root, '.stavel')));
  const { journal } = applyPlan(result.plan);
  assert(journal);
  assert(verifyPlan(result.plan).ok);
  for (const name of [
    'site/index.md',
    'site/a.md',
    'site/child/b.md',
    'site/child/index.md',
    'site/c.md',
  ])
    assert.doesNotMatch(read(name), /staff|Hidden|Secret|private/);
  assert.match(read('site/index.md'), /\[Alpha \(design \/ guide\)\]/);
  assert.match(read('site/index.md'), /\[Alpha \(build \/ guide\)\]/);
  assert.match(read('site/a.md'), /Real text/);
  assert.match(read('site/child/b.md'), /\[Home\]\(\.\.\/index.md\) \| \[Up\]\(\.\/index.md\)/);
  assert.equal(preview().plan?.operations.length, 0);
  assert.throws(() => applyPlan(result.plan), /stale/);
  rollbackMigration({ root, journal });
  unchanged();
});

test('a direct manual listing is required. A fenced example and imported links do not count', async (t) => {
  const { root, sourceRoot, page, unchanged, preview } = fixture(t);
  page(
    'site/index.md',
    '~~~md\n[Page](a.md)\n~~~\n\n<!-- @include(sample.md) -->\n\n[Sample](sample.md)',
  );
  page('site/sample.md', '[Page](a.md)');
  const result = preview();
  assert(!result.ok && !result.plan);
  assert(
    result.diagnostics.some(
      (d) => d.ruleId === 'navigation-discovery' && d.message.includes('site/a.md'),
    ),
  );
  const check = await checkRepository({ root, sourceRoot, navigation: true });
  assert(!check.ok && check.diagnostics.some((d) => d.ruleId === 'navigation-discovery'));
  unchanged();
});

test('same labels are scoped by actual heading, not by file or heading spelling', (t) => {
  const { page, preview, unchanged } = fixture(t);
  page('site/b.md');
  page('site/index.md', '## A\n\n[Page](a.md)\n\n## A\n\n[Page](b.md)');
  assert.deepEqual(preview().diagnostics, []);
  page('site/index.md', '## A\n\n[Page](a.md) [Page](b.md)');
  const result = preview();
  assert(!result.plan && result.diagnostics.some((d) => d.ruleId === 'navigation-label'));
  unchanged();
});

test('exclusion preserves bytes, requires a reason and never disables validation', (t) => {
  const { page, preview, unchanged } = fixture(t);
  const reason = 'index:\n  include: false\n  reason: Direct reference only';
  page('site/a.md', 'Body', 'Alpha', 'editor', 'index:\n  include: false');
  assert(preview().diagnostics.some((d) => d.message.includes('index.reason')));
  page('site/a.md', 'Body', 'Alpha', 'editor', reason);
  const result = preview();
  assert.deepEqual(result.diagnostics, []);
  assert(
    result.edges.some(
      (e) => e.status === 'excluded' && e.reason === 'editor: Direct reference only',
    ),
  );
  assert(!result.plan!.operations.some((op) => op.path === 'site/a.md'));
  page('site/a.md', '[Unsafe](../staff/private.md)', 'Alpha', 'editor', reason);
  assert(!preview().plan);
  unchanged();
});

test('nested public exposure, raw output, unknown audience and stale anchors refuse without a plan', (t) => {
  const { page, preview, unchanged } = fixture(t);
  page('site/a.md', '<!-- @include(b.md) -->', 'Alpha');
  for (const [content, expected] of [
    ['<!-- @include(../staff/private.md) -->', /internal content/],
    ['[Source](../staff/private.md#secret)', /internal/],
    ['{{RAW_OUTPUT}}', /template token/],
    ['<a href="../staff/private.md">Hidden</a>', /raw HTML/],
    ['[Source](a.md#renamed)', /fragment|Heading/],
    ['<!-- @include(a.md) -->', /cycle/],
  ] as const) {
    page('site/b.md', content, 'Beta');
    const result = preview();
    assert(!result.ok && !result.plan);
    assert(
      result.diagnostics.some((d) => expected.test(d.message)),
      JSON.stringify(result.diagnostics),
    );
    unchanged();
  }
  page('site/b.md', 'Body', 'Beta', 'one', '', 'unknown');
  assert(!preview().plan);
  unchanged();
});

test('unrendered public templates and unsupported template destinations block the entire projection', (t) => {
  const { page, read, write, preview, unchanged } = fixture(t);
  page('site/b.md', '[Demo]({{UNBOUND}})', 'Demo');
  write('site/b.md', read('site/b.md').replace('kind: guide', 'kind: template'));
  const result = preview();
  assert(!result.plan);
  assert(result.diagnostics.some((d) => d.message.includes('Unrendered template')));
  assert(result.diagnostics.some((d) => d.ruleId === 'navigation-template'));
  unchanged();
});

test('refuse stale targets and new files before writes, and rollback after independent edits', (t) => {
  const { preview, unchanged, write, read, page, root } = fixture(t);
  const first = preview().plan!;
  page('staff/private.md', 'edited', 'Secret');
  assert.throws(() => applyPlan(first), /stale/);
  const next = preview().plan!;
  page('site/new.md', 'fresh', 'New');
  assert.throws(() => applyPlan(next), /inventory/);
  unchanged();
  const journal = applyPlan(preview().plan!).journal!;
  const before = read('site/index.md');
  write('site/a.md', read('site/a.md') + ' handwritten edit');
  assert.throws(() => rollbackMigration({ root, journal }));
  assert.match(read('site/a.md'), /handwritten edit$/);
  assert.equal(read('site/index.md'), before);
});
