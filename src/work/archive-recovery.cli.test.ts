import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fixture, read, put, snapshot } from './archive.fixture.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  for (const recovery of ['resume', 'rollback'] as const) {
    test(`${backend}: actual CLI interruption after archive creation supports ${recovery}`, (t) => {
      const f = fixture(t, backend);
      const original = read(f.root, f.captured.recordPath);
      const before = f.success(['work', 'list']).items[0].item;
      const plan = f.success(f.archiveArgs);
      put(f.root, 'plan.json', plan);
      // Test-only process preloader abruptly exits after the actual destination rename,
      // before the writer can checkpoint it. No production failure-injection option.
      const destination = path.join(f.root, f.destination(f.captured.recordPath));
      put(
        f.root,
        'interrupt.cjs',
        `const fs = require('node:fs');
const rename = fs.renameSync;
fs.renameSync = function(from, to) {
  const result = rename.apply(this, arguments);
  if (to === ${JSON.stringify(destination)}) process.exit(86);
  return result;
};`,
      );
      const interrupted = f.invoke(
        ['apply', '--plan', path.join(f.root, 'plan.json')],
        ['--require', path.join(f.root, 'interrupt.cjs')],
      );
      assert.equal(interrupted.status, 86, interrupted.stderr);
      const blocked = f.invoke([...f.archiveArgs, '--apply']);
      assert.equal(blocked.status, 1);
      assert.match(blocked.stderr, /writer|recover/);
      const journal = `.stavel/journals/${plan.id}.json`;
      const recovered = f.success(['migrate', recovery, '--journal', journal]);
      assert.equal(recovered.ok, true);
      if (recovery === 'resume') {
        const item = f.success(['work', 'list']).items[0].item;
        assert.equal(item.id, before.id);
        assert.equal(item.status, before.status);
        assert.equal(f.success(f.captureArgs()).state, 'existing');
        const after = snapshot(f.root);
        assert.equal(f.success([...f.archiveArgs, '--apply']).changed, 0);
        assert.deepEqual(snapshot(f.root), after);
        f.success(['migrate', 'resume', '--journal', journal]);
      } else {
        assert.equal(read(f.root, f.captured.recordPath), original);
        assert.deepEqual(f.success(['work', 'list']).items[0].item, before);
        f.success(['migrate', 'rollback', '--journal', journal]);
        assert.equal(f.success(f.captureArgs()).recordPath, f.captured.recordPath);
        assert(f.success([...f.archiveArgs, '--apply']).changed > 0);
      }
    });
  }
}
