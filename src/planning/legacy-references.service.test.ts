import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceCollector, uniqueHeading } from './legacy-references.service.js';
test('base ambiguity does not become authority through an existing filename or title', () => {
  const findings: string[] = [];
  const scan = referenceCollector(['docs'], findings);
  const origin = { schema: 'status-v2', field: 'items.ONE', from: 'docs/api/status.json' };
  scan.inspect(
    { story: 'docs/file.md', history: [{ story: { ref: 'docs/file.md', base: 'repository' } }] },
    origin,
    'status',
  );
  assert.deepEqual(scan.edges[0].candidates, ['docs/api/docs/file.md', 'docs/file.md']);
  assert.equal(scan.edges[0].target, undefined);
  assert.equal(scan.edges[1].target, 'docs/file.md');
  assert(scan.edges[1].retained);
  assert.match(findings.join(' '), /unknown reference base/);
  assert(!uniqueHeading('# Not it\n~~~\n## Alias\n~~~\n', 'alias'));
});
test('qualified issue locations preserve project boundaries, numeric forms and contradictory identities', () => {
  const findings: string[] = [];
  const scan = referenceCollector([], findings);
  const origin = { from: 'source.md', field: 'metadata', schema: 'markdown' };
  for (const project of ['team/tools', 'team/tests']) {
    const url = 'https://github.com/' + project + '/issues/2';
    scan.issue(origin, { id: '2', url }, true);
    scan.issue(origin, { id: project + '#2', url }, true);
  }
  assert.equal(scan.issues.size, 2);
  assert([...scan.issues.values()].every((i) => i.locations.length === 2));
  assert.deepEqual(findings, []);
  scan.issue(origin, { id: '3', url: 'https://github.com/team/tools/issues/2' }, true);
  assert.match(findings.join(' '), /conflicting issue/);
});

test('offline identity preserves instance and object type without inferring redirects', () => {
  const findings: string[] = [];
  const scan = referenceCollector([], findings);
  const origin = { from: 'release.md', field: 'externalIssues', schema: 'markdown' };
  const base = { provider: 'gitlab', project: 'Example/tools', id: '2' };
  const first = 'https://one.example.invalid/Example/tools/-/issues/2';
  for (const url of [first, first.replace('one.', 'two.')])
    scan.issue(origin, { ...base, url }, true);
  scan.issue(
    origin,
    { ...base, id: 2, instance: 'one.example.invalid', url: first + '#notes' },
    true,
  );
  scan.issue(
    origin,
    { ...base, objectType: 'merge_request', url: first.replace('/issues/', '/merge_requests/') },
    true,
  );
  assert.equal(findings.length, 0);
  assert.deepEqual(
    [...scan.issues.values()].map((i) => [i.instance, i.objectType, i.locations.length]),
    [
      ['https://one.example.invalid', 'issue', 2],
      ['https://two.example.invalid', 'issue', 1],
      ['https://one.example.invalid', 'merge_request', 1],
    ],
  );
  for (const patch of [
    { instance: 'two.example.invalid' },
    { objectType: 'epic' },
    { id: '3' },
    { project: 'Other/repo' },
    { url: first.replace('/issues/', '/unknown/') },
    { type: 'issue', objectType: 'epic' },
    { url: first.replace('/issues/', '/%69ssues/') },
  ]) {
    const before: number = findings.length;
    scan.issue(origin, { ...base, url: first, ...patch }, true);
    assert.equal(findings.length, before + 1);
  }
  assert.equal(scan.issues.size, 3);
});
