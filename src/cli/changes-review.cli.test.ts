import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewFixture, charter, sibling } from '../configuration/change-review.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { runChangesCommand } from './changes.cli.js';
import { parse } from './arguments.cli.js';
test('changes review accepts only its checked preview and changes adopt never writes', (t) => {
  const { root, directory, input, approve, request } = reviewFixture(t);
  const file = path.join(directory, 'choice.json');
  const invoke = (...args: string[]) => {
    let text = '';
    const exit = runChangesCommand(
      parse(['changes', ...args, '--target', root, '--json', '--non-interactive']),
      (s) => (text += s),
    );
    assert.equal(exit, 0, text);
    return JSON.parse(text);
  };
  fs.writeFileSync(file, JSON.stringify(input()));
  const before = snapshot(root);
  const args = ['review', '--input', file];
  const proposed = invoke(...args, '--preview');
  assert.equal(proposed.state, 'preview');
  assert.throws(() => invoke(...args, '--apply'));
  fs.writeFileSync(file, JSON.stringify(proposed));
  assert.throws(() => invoke(...args, '--apply'), /approval/);
  assert.deepEqual(snapshot(root), before);
  approve(proposed);
  assert.equal(invoke(...args, '--apply').changed, 2);
  const after = snapshot(root);
  assert.equal(invoke(...args, '--apply').changed, 0);
  const expanded = structuredClone(proposed);
  expanded.input.items.push(request(sibling, 'evaluate'));
  fs.writeFileSync(file, JSON.stringify(expanded));
  assert.throws(() => invoke(...args, '--apply'), /replay/);
  const history = invoke('history', '--decision', 'decline');
  assert.equal(history.total, 1);
  assert.equal(history.items[0].reasonRecorded, true);
  assert(!Object.hasOwn(history.items[0], 'reason'));
  assert(invoke('adopt', '--all', '--preview').steps.length);
  assert(
    invoke('adopt', '--preview', '--id', charter).steps[0].blockers.includes(
      'explicit-reconsideration-needed',
    ),
  );
  for (const args of [
    ['review'],
    ['adopt'],
    ['review', '--preview', '--apply'],
    ['adopt', '--apply', '--id', charter],
    ['adopt', '--all', '--id', charter, '--preview'],
  ])
    assert.throws(() => invoke(...args));
  assert.deepEqual(snapshot(root), after);
});
