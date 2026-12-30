import { parseMetadata } from '@worklogiq/mdcomposer';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bindPlanInputs } from '../effects/effects.service.js';
import { fileHash } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { reviewFixture } from '../work/markdown-review.fixture.js';
import { planPacketArchive } from './packet-archive.service.js';
import { readExecutionPacket } from './packet-reading.service.js';

test('archive applies the selected story authority policy after preview serialization', (t) => {
  const { root, write, config, manifestFile, alignment, finishPacket } = reviewFixture(t);
  const { manifest } = readExecutionPacket(root, manifestFile);
  const story = path.posix.dirname(manifestFile) + '/first.story.md';
  const original =
    '# Existing member\n\n<!-- mdcomposer:meta\nkind: story\nstate: accepted\n' +
    'approval: owner-review\naudience: internal\nowner: fixture\n-->\n\n[Slice](' +
    path.posix.basename(manifest.slices[0].path) +
    ')\n';
  write(story, original);
  write(
    manifestFile,
    JSON.stringify({
      ...JSON.parse(fs.readFileSync(path.join(root, manifestFile), 'utf8')),
      stories: [story],
    }),
  );
  finishPacket('complete');
  const preview = () => planPacketArchive({ root, manifestFile, config, alignment });
  assert.throws(preview, /required in acceptance/);
  const metadata = { acceptedRequires: 'approval' };
  config.documentation!.metadata = metadata;
  const selected = JSON.stringify(config);
  const entry = 'stavel.config.json';
  write(entry, selected);
  const plan = bindPlanInputs(preview(), { [entry]: fileHash(root, entry) });
  metadata.acceptedRequires = 'other';
  const saved: MigrationPlan = JSON.parse(JSON.stringify(plan));
  const changed = structuredClone(saved);
  delete changed.decisions.archiveStoryMetadata;
  assert.throws(() => applyPlan(changed), /plan checksum/);
  write(entry, JSON.stringify(config));
  assert.throws(() => applyPlan(saved), /stale|changed/i);
  write(entry, selected);
  applyPlan(saved, { dryRun: true });
  assert.equal(fs.readFileSync(path.join(root, story), 'utf8'), original);
  applyPlan(saved);
  const archived = saved.operations.find(
    (op) => op.kind === 'create' && op.path.endsWith('/first.story.md'),
  )!;
  const data = parseMetadata(fs.readFileSync(path.join(root, archived.path), 'utf8')).data;
  assert.equal(data.state, 'complete');
  assert.equal(data.approval, 'owner-review');
  assert.equal(data.acceptance, undefined);
});
