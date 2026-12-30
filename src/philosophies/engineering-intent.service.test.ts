import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { digest } from '../filesystem/filesystem.service.js';
import fs from 'node:fs';
import test from 'node:test';
import path from 'node:path';
import { fixture, subject } from './concept.fixture.js';
import { resolvePhilosophies } from './concept-resolution.service.js';

test('sparse UI cannot disappear from coverage while independent schema scope stays inspectable', (t) => {
  const { root, configure, write } = fixture(t);
  configure({ schemaVersion: 1, surfaces: { db: ['schema-change'] } });
  write('web/view.tsx', '<div/>');
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  git('add', 'web/view.tsx');
  git('update-index', '--skip-worktree', 'web/view.tsx');
  fs.unlinkSync(path.join(root, 'web/view.tsx'));
  assert.throws(() => resolvePhilosophies({ root }), /Incomplete repository inventory/);
  assert.deepEqual(resolvePhilosophies({ root, scope: 'db' }).obligations, [
    'data.persistence',
    'testing',
  ]);
  git('update-index', '--no-skip-worktree', 'web/view.tsx');
  write('web/view.tsx', '<div/>');
  assert.deepEqual(resolvePhilosophies({ root }).obligations, ['accessibility', 'ui.frontend']);
});

test('named workflow scopes canonicalize once and competing paths refuse', (t) => {
  const { root, write } = fixture(t);
  const scope = { id: 'web', path: 'apps/web', configuration: { schemaVersion: 1 } };
  const configure = (scopes: (typeof scope)[]) =>
    write(
      'stavel.config.json',
      JSON.stringify({
        schemaVersion: 1,
        workflow: { scopes },
        philosophies: {
          packs: [],
          concepts: { schemaVersion: 1, surfaces: { web: ['browser-ui'] } },
        },
      }),
    );
  configure([scope]);
  const result = resolvePhilosophies({ root, scope: 'web' });
  assert.equal(result.scope, scope.path);
  assert.deepEqual(result.obligations, ['accessibility', 'ui.frontend']);
  assert.equal(resolvePhilosophies({ root, scope: scope.path }).inputsDigest, result.inputsDigest);
  configure([scope, { ...scope, id: 'mobile' }]);
  assert.throws(() => resolvePhilosophies({ root, scope: 'web' }), /mbiguous|duplicate/);
});

test('only active declared scope triggers framework answers, proposals remain nonoperative', (t) => {
  const { root, write } = fixture(t);
  const project = { id: 'reports', role: 'product', path: 'docs/reports' };
  const owner = {
    id: 'exports',
    role: 'capability',
    parent: 'reports',
    path: 'docs/reports/capabilities/exports',
  };
  const scope = 'packages/api';
  for (const maturity of ['proposal', 'active']) {
    const declaration = {
      schemaVersion: 1,
      id: owner.id,
      parent: owner.parent,
      maturity,
      surfaces: ['service-api'],
      owns: [scope],
    };
    write(
      'stavel.config.json',
      JSON.stringify({
        schemaVersion: 1,
        documentation: { roots: ['docs'], owners: [project, { ...owner, declaration }] },
        philosophies: {
          packs: [],
          concepts: {
            schemaVersion: 1,
            bindings: [
              {
                ...subject('architecture'),
                source: {
                  kind: 'framework',
                  ref: 'docs/internal/philosophies/architecture.philosophy.md',
                },
              },
            ],
          },
        },
      }),
    );
    const result = resolvePhilosophies({ root, scope });
    assert.deepEqual(
      result.obligations,
      maturity === 'active' ? ['architecture', 'backend.api', 'testing'] : [],
    );
    if (maturity === 'active') {
      assert.equal(result.surfaces[0].origin, 'declared');
      assert.equal(result.subjects[0].state, 'verified');
    }
    assert.deepEqual(resolvePhilosophies({ root, scope: 'packages/web' }).obligations, []);
  }
});

test('change-17 uses current external request history, never a candidate classification', (t) => {
  const { root, write, directory, configure } = fixture(t);
  const ids = [
    'backend.api',
    'architecture',
    'testing',
    'security.authorization',
    'privacy',
    'security',
  ];
  const scope = 'packages/api';
  write(scope + '/package.json', '{"dependencies":{"express":"5"}}');
  write('packages/web/index.tsx', '<div/>');
  write(
    'api.md',
    ids
      .map((id) => '## ' + id.replaceAll('.', '-') + '\nVerify ' + id + ' failure behavior.\n')
      .join('\n'),
  );
  const original = configure({
    schemaVersion: 1,
    mode: 'enforce',
    project: 'reports',
    surfaces: { [scope]: ['protected-data'] },
    omissions: [
      { id: 'browser', scope, concepts: ['ui.frontend', 'accessibility'], reason: 'API only' },
    ],
    bindings: ids.map((id) => subject(id, 'api.md#' + id.replaceAll('.', '-'))),
  });
  const previous = process.env.STAVEL_INTENT_AUTHORITY;
  const history = path.join(directory, 'history.json');
  const file = path.join(directory, 'request.json');
  t.after(() => {
    if (previous === undefined) delete process.env.STAVEL_INTENT_AUTHORITY;
    else process.env.STAVEL_INTENT_AUTHORITY = previous;
  });
  const options = { root, scope, stage: 'design' };
  assert.throws(
    () => resolvePhilosophies({ ...options, intentRef: 'request:17/1', intent: file }),
    /Choose one/,
  );
  process.env.STAVEL_INTENT_AUTHORITY = path.join(root, 'stavel.config.json');
  assert.throws(
    () => resolvePhilosophies({ ...options, intentRef: 'request:17/1' }),
    /cannot supply/,
  );
  process.env.STAVEL_INTENT_AUTHORITY = history;
  const records: unknown[] = [];
  const digests = new Set<string>();
  for (const revision of [1, 2, 3]) {
    const intentRef = 'request:17/' + revision;
    const dashboard = revision === 2;
    const record = {
      schemaVersion: 1,
      id: 'change-17',
      revision,
      supersedes: revision === 1 ? undefined : revision - 1,
      scope,
      owner: 'exports',
      project: 'reports',
      issuer: 'requester',
      source: intentRef,
      outcome: dashboard ? 'Design the first browser dashboard' : 'Design the export API',
      proposedSurfaces: [dashboard ? 'browser-ui' : 'service-api'],
    };
    records.push(record);
    const bytes = JSON.stringify({ schemaVersion: 1, repository: root, records });
    fs.writeFileSync(history, bytes);
    fs.writeFileSync(file, JSON.stringify(record));
    const result = resolvePhilosophies({ ...options, intent: file });
    const narrow = resolvePhilosophies({ ...options, intentRef, concept: 'backend.api' });
    assert.equal(narrow.inputsDigest, result.inputsDigest);
    if (revision === 3) {
      fs.writeFileSync(
        history,
        bytes.replace('Design the first browser dashboard', 'Earlier dashboard request'),
      );
      assert.throws(
        () => resolvePhilosophies({ ...options, intentRef, at: result.inputsDigest }),
        /Stale/,
      );
      fs.writeFileSync(history, bytes);
    }
    assert.deepEqual(
      narrow.subjects.map((s) => s.id),
      ['backend.api'],
    );
    assert.deepEqual(narrow.unresolvedSources, dashboard ? ['accessibility', 'ui.frontend'] : []);
    assert.deepEqual(narrow.addedObligations, narrow.unresolvedSources);
    assert.equal(narrow.conflicts.length, dashboard ? 2 : 0);
    assert.equal(result.gate.result, dashboard ? 'blocked' : 'satisfied');
    assert.equal(result.excluded[0].id, 'browser');
    for (const id of ids) assert.ok(result.obligations.includes(id));
    for (const at of digests)
      assert.throws(() => resolvePhilosophies({ ...options, intentRef, at }), /Stale/);
    digests.add(narrow.inputsDigest);
    for (const delta of [
      { proposedSurfaces: ['documentation'] },
      { issuer: 'intruder' },
      { outcome: 'Rewrite' },
    ]) {
      fs.writeFileSync(file, JSON.stringify({ ...record, ...delta }));
      assert.throws(() => resolvePhilosophies({ ...options, intent: file }), /differs/);
    }
    if (revision > 1)
      assert.throws(() => resolvePhilosophies({ ...options, intentRef: 'request:17/1' }), /Stale/);
    assert.equal(fs.readFileSync(history, 'utf8'), bytes);
  }
  assert.equal(digests.size, 3);
  write(scope + '/screen.tsx', '<section/>');
  assert.equal(resolvePhilosophies({ ...options, intentRef: 'request:17/3' }).conflicts.length, 2);
  assert.equal(original.sha256, digest(fs.readFileSync(path.join(root, original.ref))));
});
