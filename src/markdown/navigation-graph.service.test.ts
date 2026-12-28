import assert from 'node:assert/strict';
import test from 'node:test';
import { routePages, verifyProjection } from './navigation-graph.service.js';
import type { NavigationEdge, NavigationPage } from './navigation.types.js';
import type { Diagnostic } from '../framework.types.js';

function graph() {
  const pages = new Map<string, NavigationPage>();
  const edges: NavigationEdge[] = [];
  const diagnostics: Diagnostic[] = [];
  function add(name: string, text: string, audience = 'public', owner = 'curator') {
    pages.set(name, { name, text, audience, owner, kind: 'guide' });
  }
  return { add, pages, edges, diagnostics };
}

test('labels distinguish destinations within a page and allow equivalent escaped fragments', () => {
  const { add, pages, edges, diagnostics } = graph();
  add('site/guide.md', '# One\n\n# Two');
  add('site/index.md', '[Read](guide.md#one) [Read](./guide.md#%6Fne)');
  verifyProjection('.', pages, {}, edges, diagnostics);
  assert.deepEqual(diagnostics, []);
  add('site/index.md', '[Read](guide.md#one) [Read](guide.md#two)');
  verifyProjection('.', pages, {}, edges, diagnostics);
  assert.deepEqual(
    diagnostics.map((d) => d.ruleId),
    ['navigation-label'],
  );
});

test('nearest mapped root wins and no public route uses a private or missing ancestor', () => {
  const { add, pages, edges, diagnostics } = graph();
  add('docs/index.md', '', 'internal');
  add('docs/library/index.md', '');
  add('docs/library/start.md', '');
  add('docs/library/nested/missing.md', '');
  add('docs/orphan.md', '');
  const groups = routePages(pages, ['docs', 'docs/library'], edges, diagnostics);
  assert.deepEqual([...groups.keys()], ['docs/index.md', 'docs/library/index.md']);
  assert.deepEqual(groups.get('docs/index.md'), ['docs/index.md']);
  assert.deepEqual(groups.get('docs/library/index.md'), [
    'docs/library/index.md',
    'docs/library/start.md',
  ]);
  assert.equal(pages.get('docs/library/start.md')?.parent, 'docs/library/index.md');
  assert.deepEqual(
    diagnostics.map((d) => d.path),
    ['docs/library/nested/missing.md', 'docs/orphan.md'],
  );
  assert.equal(edges.filter((e) => e.status === 'blocked').length, 4);
});

test('validate post-expansion target authority, fragment, orphan import and raw tokens', () => {
  const { add, pages, edges, diagnostics } = graph();
  add(
    'site/index.md',
    [
      '[Heading](./guide#old)',
      '[Hidden](../staff/private.md)',
      '[Sample](./%7B%7BURL%7D%7D)',
      '<!-- mdcomposer:embed:start -->',
      'Payload',
      '<!-- mdcomposer:embed:end -->',
    ].join('\n\n'),
  );
  add('site/guide.md', '# Current');
  add('staff/private.md', 'Internal', 'internal');
  verifyProjection('.', pages, {}, edges, diagnostics);
  const findings = diagnostics.map((d) => d.message).join('\n');
  assert.match(findings, /Heading absent/);
  assert.match(findings, /internal target/);
  assert.match(findings, /Orphan generated/);
  assert.match(findings, /Unresolved template/);
  assert.equal(edges.filter((e) => e.status === 'blocked').length, 3);
});

test('manual same-section collisions are never rewritten by a fenced generated marker', () => {
  const { add, pages, edges, diagnostics } = graph();
  const text = [
    '~~~md',
    '<!-- mdcomposer:index:start -->',
    '~~~',
    '',
    '[Read](a.md) [Read](b.md)',
    '',
    '~~~md',
    '<!-- mdcomposer:index:end -->',
    '~~~',
  ].join('\n');
  add('site/index.md', text);
  add('site/a.md', 'A', 'public', 'authors');
  add('site/b.md', 'B', 'public', 'reviewers');
  verifyProjection('.', pages, {}, edges, diagnostics);
  assert(diagnostics.some((d) => d.ruleId === 'navigation-label'));
  assert.equal(pages.get('site/index.md')?.text, text);
});

test('literal field selectors in example commands are distinct from unresolved output', () => {
  const example = "Inspect `tool --format '{{.ServerVersion}}'` before proceeding.";
  const verify = (text: string) => {
    const { add, pages, edges, diagnostics } = graph();
    add('site/page.md', text);
    verifyProjection('.', pages, {}, edges, diagnostics);
    return diagnostics;
  };
  assert.deepEqual(verify(example), []);
  for (const extra of [
    '{{RAW_OUTPUT}}',
    '`tool --format "{{TOKEN}}"`',
    '`{{.broken..field}}`',
    '{{.ServerVersion}}',
    "'{{.ServerVersion}}'",
    "[Remote](https://example.invalid/`'{{.Field}}'`)",
    "[Local](<./`'{{.Field}}'`>)",
    '[Source](./%7B%7BURL%7D%7D)',
    '{{unfinished',
    '{{}}',
  ]) {
    assert(
      verify(example + ' ' + extra).some((d) => d.message.includes('template token')),
      extra,
    );
  }
});

test('a directory or malformed link cannot hide later defects and valid links on one page', () => {
  const { add, pages, edges, diagnostics } = graph();
  add(
    'index.md',
    '[First](src)\n\n[Invalid](%ZZ)\n\n[Absent](missing.md)\n\n[Child](child.md)',
    'internal',
  );
  add('child.md', 'Existing', 'internal');
  verifyProjection(process.cwd(), pages, {}, edges, diagnostics);
  assert.deepEqual(
    edges.map((e) => [e.line, e.status]),
    [
      [1, 'blocked'],
      [3, 'blocked'],
      [5, 'blocked'],
      [7, 'verified'],
    ],
  );
  assert.equal(diagnostics.length, 3);
  assert.match(diagnostics[0].message, /directory/);
  assert.match(diagnostics[1].message, /URI|encoded/i);
  assert.match(diagnostics[2].message, /Not a projected destination/);
});
