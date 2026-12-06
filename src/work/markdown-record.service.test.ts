import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseMarkdownWork,
  rebaseMarkdownWorkReferences,
  removeMarkdownWork,
  replaceMarkdownWork,
} from './markdown-record.service.js';
import type { MarkdownWorkRecord } from './markdown.types.js';

const value: MarkdownWorkRecord = {
  id: 'TASK-12',
  ownerId: 'architecture',
  recordType: 'capture',
  title: 'Preserve | `literal` <text>',
  status: 'planned',
  phase: 'planning',
  mode: 'TASK',
  implementationStatus: 'not-started',
  blockers: [],
  nextAction: 'Inspect.\nThen plan.',
  history: [],
};

test('canonical work table round trips typed values and preserves unrelated exact source', () => {
  const source = '# Original\n\nKeep these bytes.\n';
  const rendered = replaceMarkdownWork(source, value, 'docs/task.recon.md');
  assert.deepEqual(parseMarkdownWork(rendered, 'docs/task.recon.md')!.value, value);
  assert(rendered.startsWith(source));
  assert.equal(removeMarkdownWork(rendered, 'docs/task.recon.md'), source);
  assert.equal(parseMarkdownWork(`\`\`\`markdown\n${rendered}\n\`\`\`\n`, 'example.md'), undefined);
});

test('unsupported duplicate or malformed authority refuses instead of choosing a record', () => {
  const rendered = replaceMarkdownWork('# Task\n', value, 'task.md');
  for (const text of [
    rendered + rendered,
    rendered.replace('stavel:work v1', 'stavel:work v99'),
    rendered.replace('<!-- /stavel:work -->', ''),
    rendered.replace('| id | `"TASK-12"` |', '| id | `invalid` |'),
  ])
    assert.throws(() => parseMarkdownWork(text, 'task.md'), /work|typed value/);
  assert.throws(
    () =>
      replaceMarkdownWork(
        '# Plan\n',
        { ...value, recordType: 'initiative', packetFile: 'docs/packet.manifest.json' },
        'plan.md',
      ),
    /duplicate lifecycle/,
  );
});

test('archive rebase changes current owner references while retaining historical observations', () => {
  const rendered = replaceMarkdownWork(
    '# Task\n',
    { ...value, sourceIdea: 'docs/idea.recon.md', history: [{ source: 'docs/idea.recon.md' }] },
    'task.md',
  );
  const rebased = rebaseMarkdownWorkReferences(
    rendered,
    { 'docs/idea.recon.md': 'archive/idea.recon.md' },
    'task.md',
  );
  const parsed = parseMarkdownWork(rebased, 'task.md')!.value;
  assert.equal(parsed.sourceIdea, 'archive/idea.recon.md');
  assert.deepEqual(parsed.history, [{ source: 'docs/idea.recon.md' }]);
});
