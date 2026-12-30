import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../philosophies/concept.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { discoverChanges } from '../distribution/release.service.js';
import { parse } from './arguments.cli.js';
import { runChangesCommand } from './changes.cli.js';

test('changes projects identical agent and CLI facts on quiet and explicitly requested reads', (t) => {
  const { root, write } = fixture(t);
  write('AGENTS.md', 'Private configuration.');
  const invoke = (...args: string[]) => {
    let text = '';
    const exit = runChangesCommand(
      parse(['changes', ...args, '--target', root]),
      (chunk) => (text += chunk),
    );
    return { exit, text };
  };
  const before = snapshot(root);
  const id = 'philosophy.governing';
  const args = ['explain', '--id', id];
  const api = discoverChanges({ root, operation: 'explain', id });
  const plain = invoke(...args, '--json');
  assert.equal(plain.exit, 0, plain.text);
  assert.deepEqual(JSON.parse(plain.text), JSON.parse(JSON.stringify(api)));
  assert.deepEqual(invoke(...args, '--quiet', '--non-interactive', '--json'), plain);
  const human = invoke(...args);
  assert(human.text.includes(api.items[0].basis) && human.text.includes(id));
  assert(!human.text.includes('Private configuration.'));
  const first = invoke('--view', 'all', '--limit', '1', '--json');
  const { nextCursor, items } = JSON.parse(first.text);
  assert(nextCursor);
  assert.equal(items.length, 1);
  const next = () => invoke('--view', 'all', '--limit', '1', '--cursor', nextCursor, '--json');
  assert.notEqual(JSON.parse(next().text).items[0].id, items[0].id);
  assert.equal(invoke('history', '--decision', 'decline').exit, 0);
  for (const args of [
    ['review'],
    ['adopt'],
    ['--apply'],
    ['--view', 'private'],
    ['explain'],
    ['--id', id],
    ['--limit', '0'],
    ['history', '--decision', 'invalid'],
    ['--intent', 'a', '--intent-ref', 'b'],
  ])
    assert.throws(() => invoke(...args));
  assert.deepEqual(snapshot(root), before);
  write('current.md', 'A material change.');
  assert.equal(next().exit, 1);
});
