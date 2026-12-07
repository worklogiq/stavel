import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fixture, read, json, put, snapshot, document } from './archive.fixture.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(`${backend}: TASK archival preserves its actionable intent and original task payload`, (t) => {
    const f = fixture(t, backend);
    put(f.root, 'task.json', {
      text: 'Capture an actionable task.',
      ownerId: 'research',
      outcome: 'Inputs stay unchanged on refusal.',
      acceptance: ['Refusals write zero files.'],
      requestId: 'archive-task',
      source: 'user:task-archive-fixture',
    });
    const taskArgs = ['task', '--input', path.join(f.root, 'task.json')];
    const task = f.success(taskArgs);
    const payload = read(f.root, task.recordPath).match(/<!-- stavel:task\n[\s\S]*?\n-->/)![0];
    f.success([
      'work',
      'archive',
      '--id',
      task.id,
      '--instruction',
      'user:archive-task',
      '--apply',
    ]);
    const item = f
      .success(['work', 'list'])
      .items.find((entry: any) => entry.item.id === task.id).item;
    assert.equal(item.status, 'planned');
    assert.equal(item.implementationStatus, 'not-started');
    assert.equal(item.outcome, 'Inputs stay unchanged on refusal.');
    assert(read(f.root, f.destination(task.recordPath)).includes(payload));
    assert.equal(f.success(taskArgs).recordPath, f.destination(task.recordPath));
  });
  test(`${backend}: standalone archive preserves original identity, lifecycle and request retries`, (t) => {
    const f = fixture(t, backend, true);
    const original = read(f.root, f.captured.recordPath);
    const payload = original.match(/<!-- stavel:idea\n[\s\S]*?\n-->/)![0];
    const beforeItem = f.success(['work', 'list']).items[0].item;
    const before = snapshot(f.root);
    const plan = f.success([...f.archiveArgs, '--preview']);
    assert(
      plan.operations.some((op: any) => op.kind === 'delete' && op.path === f.captured.recordPath),
    );
    assert.deepEqual(snapshot(f.root), before, 'preview must create no directory, lock or journal');
    f.success([...f.archiveArgs, '--apply', '--dry-run']);
    assert.deepEqual(snapshot(f.root), before, 'dry-run must preserve all bytes');
    put(f.root, 'archive-plan.json', plan);
    const result = f.success(['apply', '--plan', path.join(f.root, 'archive-plan.json')]);
    assert(result.changed > 0);
    const archived = f.destination(f.captured.recordPath);
    assert(!fs.existsSync(path.join(f.root, f.captured.recordPath)));
    assert(read(f.root, archived).includes(payload));
    assert(read(f.root, archived).includes('state: deprecated'));
    const report = f.success(['work', 'list']);
    assert.equal(report.state, 'ready');
    assert.equal(report.items.length, 1);
    const item = report.items[0].item;
    for (const field of [
      'id',
      'capture',
      'status',
      'mode',
      'phase',
      'implementationStatus',
      'nextAction',
      'blockers',
    ])
      assert.deepEqual(item[field], beforeItem[field], field);
    assert.deepEqual(item.history.slice(0, beforeItem.history.length), beforeItem.history);
    assert.equal(item.history.at(-1).operation, 'archive');
    assert.equal(item.archive.instruction, 'user:archive-duplicate');
    assert.equal(item.archive.mapping[f.captured.recordPath], archived);
    assert.equal(f.success(f.captureArgs()).state, 'existing');
    assert.equal(f.success(f.captureArgs()).recordPath, archived);
    const after = snapshot(f.root);
    assert.equal(f.success([...f.archiveArgs, '--apply']).changed, 0);
    assert.deepEqual(snapshot(f.root), after, 'safe retry is an exact no-op');
    assert.equal(json(f.root, 'stavel.config.json').workflow.work.backend, backend);
    if (backend === 'legacy-json') {
      const cap = json(f.root, '.stavel-config/work/research.status.json');
      assert(cap.items[0].record.includes('history/ideas/'));
      assert.equal(cap.items[0].record, cap.items[0].sourceIdea);
      assert(!fs.existsSync(path.join(f.root, 'docs/internal/work-index.json')));
    } else assert(!fs.existsSync(path.join(f.root, '.stavel-config/work/index.json')));
  });

  test(`${backend}: explicit issue draft, current/historical references and replacement preservation`, (t) => {
    const f = fixture(t, backend);
    const replacement = f.success(f.captureArgs('replacement'));
    const replacementBefore = read(f.root, replacement.recordPath);
    const companion = 'docs/internal/ideas/duplicate-issue.recon.md';
    put(
      f.root,
      companion,
      document(
        'Unpublished issue draft',
        `[Original](${path.posix.basename(f.captured.recordPath)})`,
      ),
    );
    const unrelated = 'docs/internal/ideas/unrelated.recon.md';
    put(f.root, unrelated, document('Unrelated'));
    put(
      f.root,
      'docs/internal/index.md',
      `# Current\n\n[Duplicate](${f.captured.recordPath.slice('docs/internal/'.length)})\n\n` +
        `## Earlier evidence\n\n[Old duplicate](${f.captured.recordPath.slice('docs/internal/'.length)})\n`,
    );
    put(f.root, 'archive-input.json', {
      id: f.captured.id,
      companions: [companion],
      replacement: { id: replacement.id },
      instruction: 'user:duplicate-selected',
    });
    const args = ['work', 'archive', '--input', path.join(f.root, 'archive-input.json')];
    f.success([...args, '--apply']);
    assert.equal(read(f.root, replacement.recordPath), replacementBefore);
    assert.equal(read(f.root, unrelated), document('Unrelated'));
    assert(!fs.existsSync(path.join(f.root, companion)));
    assert(
      read(f.root, f.destination(companion)).includes(path.posix.basename(f.captured.recordPath)),
    );
    const index = read(f.root, 'docs/internal/index.md');
    assert(index.includes('Duplicate (archived; see historical context)'));
    assert(index.slice(index.indexOf('## Earlier evidence')).includes('_archive/ideas/'));
    const item = f
      .success(['work', 'list'])
      .items.find((entry: any) => entry.item.id === f.captured.id).item;
    assert.equal(item.archive.replacement.id, replacement.id);
    assert.equal(item.status, 'planned');
    assert.equal(f.success([...args, '--apply']).changed, 0);
    put(f.root, 'archive-input.json', {
      id: f.captured.id,
      companions: [unrelated],
      instruction: 'user:changed-request',
    });
    const changed = f.invoke([...args, '--apply']);
    assert.equal(changed.status, 1);
    assert.match(changed.stderr, /retry changes companions/);
  });
}

test('deterministic agent invocation vs agent-assisted semantic provenance remain distinct', (t) => {
  const f = fixture(t);
  put(f.root, 'update.json', {
    capabilityId: 'research',
    itemId: f.captured.id,
    changes: { status: 'cancelled' },
  });
  const update = ['work', 'update', '--input', path.join(f.root, 'update.json')];
  const refused = f.invoke([...update, '--performed-by', 'agent']);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /AI-authored semantic changes/);
  assert.equal(f.success([...update, '--apply']).ok, true);
  const archived = f.invoke([...f.archiveArgs, '--performed-by', 'agent']);
  assert.equal(archived.status, 0, archived.stderr);
  assert.match(archived.stderr, /Warning:.*(?:AI|nondetermin)/i);
  assert.equal(JSON.parse(archived.stdout).execution.kind, 'agent-assisted');
  f.success([...f.archiveArgs, '--apply']);
  assert.equal(f.success(['work', 'list']).items[0].item.status, 'cancelled');
});
