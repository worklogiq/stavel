import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { discoveryFixture } from './query.fixture.js';
import { queryWork } from './query.service.js';
import { readWork } from './reader.service.js';
import { captureTask } from '../task/capture.service.js';
import { planWorkUpdate } from './update.service.js';
import { planWorkCreate } from './creation.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend + ': scoped discovery pages by full identity and validates edges across filters',
    (t) => {
      const { root, work, write, update, capture } = discoveryFixture(t, backend);
      assert.equal(queryWork(work).state, 'empty');
      assert.equal(queryWork({ ...work, disabled: true }).coverage, 'incomplete');
      assert.throws(() => queryWork({ ...work, projectId: undefined }), /projectId/);
      const a = capture('first').id!,
        b = capture('second').id!,
        c = capture('third').id!;
      const first = queryWork(work, { limit: 1 });
      assert.equal(first.total, 3);
      assert.deepEqual(first.namespace, { projectId: 'demo', authorityId: 'team' });
      const rest = queryWork(work, { cursor: first.nextCursor });
      assert.deepEqual(
        [...first.items, ...rest.items].map((e) => e.item.id),
        [a, b, c].sort(),
      );
      assert.throws(() => queryWork(work, { itemId: 'Offline docs' }), /ambiguous/);
      assert.throws(() => queryWork(work, { workType: 'idea', cursor: first.nextCursor }), /stale/);
      assert.equal(queryWork(work, { itemId: b.slice(-12) }).items[0]!.item.id, b);
      assert.equal(queryWork(work, { archive: 'archived' }).total, 0);
      update(b, { parent: a, relatedTo: [c] });
      update(c, { parent: b, dependencies: [a] });
      assert.throws(() => queryWork(work, { cursor: first.nextCursor }), /stale/);
      const one = (itemId: string) => queryWork(work, { itemId }).items[0]!;
      assert.deepEqual(one(a).edges.openDescendants.sort(), [b, c].sort());
      assert.deepEqual(one(c).edges.ancestors, [b, a]);
      assert.deepEqual(one(c).edges.relatedTo, [b]);
      assert.deepEqual(one(c).item.blockedBy, [a]);
      assert.deepEqual(one(a).edges.blocks, [c]);
      for (const changes of [
        { parent: c },
        { dependencies: [c] },
        { workType: 'task' },
        { relatedTo: ['unknown'] },
        { parent: a },
      ]) {
        assert.throws(() => update(a, changes), /cyclic|replace|unknown/);
      }
      write('orientation.md', a + '\nold');
      const discovery = queryWork(work, {
        orientation: { source: 'orientation.md', ids: [a, 'old'] },
      });
      assert.equal(discovery.orientation!.state, 'stale');
      assert.deepEqual(discovery.orientation!.unknown, ['old']);
      assert.deepEqual(discovery.orientation!.omitted.sort(), [b, c].sort());
      assert.equal(discovery.total, 3);
      const excerpt = 'Offline documentation is implemented.';
      write('orientation.md', [a, b, c, excerpt].join('\n'));
      const orientation = {
        source: 'orientation.md',
        ids: [a, b, c],
        claims: [{ id: a, field: 'implementationStatus' as const, value: 'complete', excerpt }],
      };
      const comparison = queryWork(work, { orientation }).orientation!;
      assert.equal(comparison.state, 'stale');
      assert.equal(comparison.comparisons[0].state, 'contradiction');
      assert.equal(comparison.comparisons[0].actual, 'not-started');
      assert.equal(comparison.comparisons[0].sourceFile, one(a).sourceFile);
      write('orientation.md', [a, b, c].join('\n'));
      assert.equal(
        queryWork(work, { orientation }).orientation!.comparisons[0].state,
        'unverified',
      );
      write('docs/new.md', '# Existing');
      const row = {
        id: 'new',
        title: 'Test',
        mode: 'TASK',
        phase: 'planning',
        status: 'planned',
        implementationStatus: 'not-started',
        record: 'new.md',
        nextAction: 'review',
        blockers: [],
      };
      for (const workType of [undefined, 'story', 'initiative']) {
        assert.throws(
          () =>
            planWorkCreate(
              { ...work, owners: undefined },
              {
                capabilityId: 'other',
                title: 'other',
                owner: 'maintainer',
                recordFile: 'docs/new.md',
                statusFile: 'other.json',
                item: { ...row, workType },
              },
            ),
          /workType/,
        );
      }
      assert.equal(work.target, root);
    },
  );
  test(backend + ': generic writes refuse forged captures and destructive task relocation', (t) => {
    const { root, work, write, update } = discoveryFixture(t, backend);
    const task = captureTask({
      root,
      ownerId: 'cli',
      text: 'Preserve',
      source: 'user:probe',
      outcome: 'Protect provenance',
      acceptance: ['Retain capture'],
    });
    write('docs/foo.md', '# Fake');
    const record = backend === 'markdown' ? 'foo.md' : '../foo.md';
    const item = {
      id: 'foo',
      title: 'Foo',
      status: 'planned',
      phase: 'exploration',
      mode: 'IDEA',
      workType: 'idea',
      implementationStatus: 'not-started',
      record,
      nextAction: 'Review',
      blockers: [],
    };
    const capture = {
      schemaVersion: 1,
      source: 'user:probe',
      ownerId: 'cli',
      fingerprint: 'invalid',
    };
    const create = () =>
      planWorkCreate(work, {
        capabilityId: 'cli',
        title: 'cli',
        owner: 'repository-maintainer',
        recordFile: 'docs/foo.md',
        statusFile: 'new-home/cli.status.json',
        item: { ...item, capture },
      });
    assert.throws(create, /original-text identity/);
    const add = (fields: Record<string, unknown>) =>
      planWorkUpdate(work, {
        capabilityId: 'cli',
        itemId: 'foo',
        add: true,
        changes: { ...item, ...fields },
      });
    if (backend === 'legacy-json') {
      assert.throws(() => add({ capture }), /original-text identity/);
      assert.throws(() => add({ sourceIdea: 'missing.md' }), /source is unavailable/);
      execFileSync('git', ['init', '-q'], { cwd: root });
      write('.gitignore', 'docs/foo.md\n');
      assert.throws(() => add({}), /Git-ignored/);
      write('.gitignore', '');
    }
    const relative = path.posix.relative(
      path.posix.dirname(readWork(work).items[0]!.sourceFile),
      'docs/foo.md',
    );
    assert.throws(() => update(task.id!, { record: relative }), /original-text identity/);
    assert.equal(queryWork(work).state, 'ready');
  });

  test(backend + ': branch request conflict and divergent intent remain unresolved', (t) => {
    const { work, capture, read, write } = discoveryFixture(t, backend);
    capture('a-one');
    const b = capture('b-two');
    const path = backend === 'markdown' ? b.recordPath! : readWork(work).items[1]!.sourceFile;
    write(path, read(path).replaceAll('"b-two"', '"a-one"'));
    const conflict = queryWork(work);
    assert.equal(conflict.total, null);
    assert.match(conflict.issues.join(' '), /request ID is duplicated/);
    assert.throws(() => capture('another'), /duplicated/);
  });
  test(backend + ': ignored capture destination refuses before mutation', (t) => {
    const { root, work, capture, write } = discoveryFixture(t, backend);
    execFileSync('git', ['init', '-q'], { cwd: root });
    write('.gitignore', '**/ideas/\n');
    assert.throws(() => capture('first'), /Git-ignored/);
    assert.equal(queryWork(work).state, 'empty');
  });
}

test('Markdown: newly ignored untracked authority cannot become a proven empty store', (t) => {
  const { root, work, capture, write } = discoveryFixture(t, 'markdown');
  execFileSync('git', ['init', '-q'], { cwd: root });
  const original = capture('replay');
  write('.gitignore', '**/ideas/\n');
  const result = queryWork(work);
  assert.equal(result.coverage, 'incomplete');
  assert.equal(result.total, null);
  assert.match(result.issues.join(' '), /Git-ignored Markdown/);
  assert.throws(() => capture('replay'), /Git-ignored Markdown/);
  write('.gitignore', '');
  assert.equal(capture('replay').id, original.id);
});

test('Markdown: distinguish sparse, tracked missing and an empty root', (t) => {
  const { root, work, write } = discoveryFixture(t, 'markdown');
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  write('docs/tracked.md', '# First');
  git('add', '--', 'docs/tracked.md');
  git('update-index', '--skip-worktree', 'docs/tracked.md');
  assert.match(readWork(work).issues.join(' '), /sparse/);
  git('update-index', '--no-skip-worktree', 'docs/tracked.md');
  fs.unlinkSync(path.join(root, 'docs/tracked.md'));
  assert.match(readWork(work).issues.join(' '), /missing tracked/);
});
