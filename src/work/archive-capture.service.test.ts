import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fixture, put, read, snapshot } from './archive.fixture.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  for (const withOriginal of [false, true]) {
    test(`${backend}: promoted archive retains request identity; source companion=${withOriginal}`, (t) => {
      const f = fixture(t, backend);
      put(f.root, 'promote.json', {
        capabilityId: 'research',
        itemId: f.captured.id,
        outcome: 'Track one actionable result.',
        acceptance: ['Preserve intent.'],
        source: 'user:promote-archive-fixture',
      });
      f.success(['task', 'promote', '--input', path.join(f.root, 'promote.json'), '--apply']);
      const report = f.success(['work', 'list']);
      const taskPath =
        backend === 'markdown'
          ? report.items[0].sourceFile
          : 'docs/internal/tasks/' + path.posix.basename(f.captured.recordPath);
      const original = read(f.root, f.captured.recordPath);
      put(f.root, 'archive.json', {
        id: f.captured.id,
        instruction: 'user:archive-promoted-task',
        companions: withOriginal ? [f.captured.recordPath] : [],
      });
      f.success(['work', 'archive', '--input', path.join(f.root, 'archive.json'), '--apply']);
      const retried = f.success(f.captureArgs());
      assert.equal(retried.state, 'existing');
      assert.equal(retried.id, f.captured.id);
      assert.equal(retried.recordPath, f.destination(taskPath));
      assert.equal(
        retried.sourceRecordPath,
        withOriginal ? f.destination(f.captured.recordPath) : f.captured.recordPath,
      );
      if (withOriginal)
        assert(
          read(f.root, retried.sourceRecordPath).includes(
            original.match(/<!-- stavel:idea\n[\s\S]*?\n-->/)![0],
          ),
        );
      else {
        const retained = read(f.root, retried.sourceRecordPath);
        assert(
          retained.startsWith(original.split('Current execution record:')[0]!),
          'original intent stays in place; only its current delivery link may rebase',
        );
        if (backend === 'markdown') assert(retained.includes('## Earlier evidence'));
      }
      assert.equal(f.success(['work', 'list']).items.length, 1);
      assert.equal(f.success([...f.archiveArgs, '--apply']).changed, 0);
    });
  }
}

test('archive refuses ambiguous/tampered original capture rather than preserving a false identity claim', (t) => {
  const f = fixture(t);
  const original = read(f.root, f.captured.recordPath);
  put(
    f.root,
    f.captured.recordPath,
    original.replace(`"id": "${f.captured.id}"`, '"id": "wrong-identity"'),
  );
  const before = snapshot(f.root);
  const result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /capture identity\/source differs/);
  assert.deepEqual(snapshot(f.root), before);
});
