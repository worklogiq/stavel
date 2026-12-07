import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fixture, put, read } from './archive.fixture.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(`${backend}: existing work update handles cancel, reopen and configured retirement`, (t) => {
    const f = fixture(t, backend);
    f.config.workflow!.work!.statuses = [
      'planned',
      'active',
      'paused',
      'blocked',
      'completed',
      'cancelled',
      'retired',
    ];
    put(f.root, 'stavel.config.json', f.config);
    for (const status of ['cancelled', 'active', 'retired', 'planned']) {
      put(f.root, 'update.json', {
        capabilityId: 'research',
        itemId: f.captured.id,
        changes: { status },
      });
      f.success(['work', 'update', '--input', path.join(f.root, 'update.json'), '--apply']);
      const item = f.success(['work', 'list']).items[0].item;
      assert.equal(item.status, status);
      assert.equal(item.id, f.captured.id);
      assert.equal(item.implementationStatus, 'not-started');
    }
    const count = f.success(['work', 'list']).items[0].item.history.length;
    assert.equal(
      f.success(['work', 'update', '--input', path.join(f.root, 'update.json'), '--apply']).changed,
      0,
    );
    assert.equal(f.success(['work', 'list']).items[0].item.history.length, count);
  });
}

test('archive honors selected document lifecycle/naming and a configured owner-local capture home', (t) => {
  const f = fixture(t, 'markdown', true, (config) => {
    config.documentation!.states!.push('historical');
    config.documentation!.archive!.allowedStates = ['historical'];
    config.documentation!.naming = { shape: 'plain', identifierCase: 'snake' };
    config.workflow!.ideas = { directory: 'thoughts' };
  });
  assert(f.captured.recordPath.includes('/research/thoughts/'));
  assert(!f.captured.recordPath.endsWith('.recon.md'));
  f.success([...f.archiveArgs, '--apply']);
  const report = f.success(['work', 'list']);
  const moved = `history/${f.captured.recordPath.slice('docs/internal/'.length)}`;
  assert.equal(report.items[0].sourceFile, moved);
  assert(read(f.root, moved).includes('state: historical'));
  assert.equal(f.success(f.captureArgs()).recordPath, moved);
  const help = f.success(['help']);
  assert(
    help.commands.find((command: any) => command.name === 'work').subcommands.includes('archive'),
  );
  assert(help.notes.some((note: string) => note.includes('work archive --id')));
});
