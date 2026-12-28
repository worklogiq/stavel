import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { applyWorkPlan } from './application.service.js';
import { composeWorkCreate, composeWorkUpdate } from './composition.service.js';
import { planWorkCreate } from './creation.service.js';
import { planWorkMigration } from './migration.service.js';
import { readWork } from './reader.service.js';
import { planWorkUpdate } from './update.service.js';
import {
  parseMarkdownWork,
  rebaseMarkdownWorkReferences,
  replaceMarkdownWork,
} from './markdown-record.service.js';
import { nativeParticipation } from './participation.service.js';
import type { WorkItem, WorkOptions } from './work.types.js';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-native-work-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const options: WorkOptions = {
    target: root,
    backend: 'markdown',
    roots: ['docs/internal'],
    owners: [{ id: 'architecture', role: 'grouping', path: 'docs/internal/architecture' }],
  };
  const name = 'docs/internal/architecture/batch.recon.md';
  const write = (name: string, content: string) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
  };
  const item: WorkItem = {
    workType: 'task',
    source: 'user:test',
    outcome: 'Reject invalid batches',
    acceptance: ['Invalid input makes no writes'],
    id: 'BATCH-12',
    title: 'Batch validation',
    status: 'planned',
    phase: 'planning',
    mode: 'TASK',
    implementationStatus: 'not-started',
    record: 'batch.recon.md',
    blockers: [],
    nextAction: 'Plan validation.',
    history: [],
  };
  const create = () =>
    planWorkCreate(options, {
      capabilityId: 'architecture',
      statusFile: 'unused.json',
      recordFile: name,
      title: 'Architecture',
      owner: 'Maintainer',
      item,
    });
  return { root, options, name, write, item, create };
}

test('native capture composition creates one Markdown authority without registries or capability records', (t) => {
  const f = fixture(t);
  assert.equal(readWork(f.options).state, 'empty');
  const composed = composeWorkCreate(
    f.options,
    {
      capabilityId: 'architecture',
      statusFile: 'unused.json',
      recordFile: f.name,
      title: 'Architecture',
      owner: 'Maintainer',
      item: f.item,
    },
    { [f.name]: '# Task\n\nOriginal request.\n' },
  );
  assert.equal(composed.changes.length, 1);
  const plan = mutationPlan({
    root: f.root,
    alignment: { confirmed: true, instruction: 'user:fixture:native-capture' },
    ...composed,
  });
  assert.equal(plan.schemaVersion, 3);
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(f.root), []);
  applyPlan(plan);
  const report = readWork(f.options);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items[0].capabilityId, 'architecture');
  assert.equal(report.capabilities.length, 0);
  assert.equal(fs.existsSync(path.join(f.root, 'docs/internal/work-index.json')), false);
  assert.equal(
    fs.existsSync(path.join(f.root, 'docs/internal/architecture/architecture.status.json')),
    false,
  );
});

test('native writes bind discovery and all inspected bytes, including previously ordinary documents', (t) => {
  const f = fixture(t);
  f.write(f.name, '# Task\n');
  f.write('docs/internal/notes.guide.md', '# Ordinary\n');
  const prepared = f.create();
  f.write('docs/internal/new.recon.md', '# New\n');
  assert.throws(() => applyWorkPlan(prepared), /source inventory/);
  fs.unlinkSync(path.join(f.root, 'docs/internal/new.recon.md'));
  const next = f.create();
  f.write('docs/internal/notes.guide.md', '# Changed\n');
  assert.throws(() => applyWorkPlan(next), /stale work source/);
  assert.equal(fs.existsSync(path.join(f.root, '.stavel/runtime/writer.lock')), false);
});

test('native closure seals inline evidence without circular hashes and detects later evidence edits', (t) => {
  const f = fixture(t);
  f.item.workType = 'idea';
  f.write(
    f.name,
    '# Task\n\n<!-- stavel:evidence close -->\nObserved assertions passed.\n<!-- /stavel:evidence close -->\n',
  );
  applyWorkPlan(f.create());
  assert.throws(
    () =>
      planWorkUpdate(f.options, {
        capabilityId: 'architecture',
        itemId: f.item.id,
        changes: { status: 'completed' },
      }),
    /closure evidence/,
  );
  assert.throws(
    () =>
      planWorkUpdate(f.options, {
        capabilityId: 'architecture',
        itemId: f.item.id,
        changes: { status: 'completed' },
        closureEvidence: ['batch.recon.md'],
      }),
    /circular/,
  );
  const closed = planWorkUpdate(f.options, {
    capabilityId: 'architecture',
    itemId: f.item.id,
    changes: {
      status: 'completed',
      phase: 'closed',
      mode: 'REVIEW',
      implementationStatus: 'complete',
      nextAction: 'Done.',
    },
    closureEvidence: ['batch.recon.md#stavel-evidence=close'],
  });
  applyWorkPlan(closed);
  assert.equal(readWork(f.options).items[0].item.status, 'completed');
  let text = fs.readFileSync(path.join(f.root, f.name), 'utf8');
  f.write(f.name, text + '\nUnrelated prose evolves.\n');
  assert.equal(readWork(f.options).state, 'ready');
  f.write(f.name, text.replace('Observed assertions passed.', 'Changed result.'));
  assert.equal(readWork(f.options).state, 'invalid');
});

test('authority transfers to an actual plan while literal capture remains intact and uniquely discoverable', (t) => {
  const f = fixture(t);
  f.write(f.name, '# Original\n\nLiteral request.\n');
  applyWorkPlan(f.create());
  const destination = 'docs/internal/architecture/batch.execution-plan.md';
  const composed = composeWorkUpdate(
    f.options,
    {
      capabilityId: 'architecture',
      itemId: f.item.id,
      changes: { record: 'batch.execution-plan.md', phase: 'implementation', mode: 'EXECUTE' },
    },
    { [destination]: '# Delivery plan\n\nRequired mechanism.\n' },
  );
  applyPlan(
    mutationPlan({
      root: f.root,
      alignment: { confirmed: true, instruction: 'user:fixture:ready-plan' },
      ...composed,
    }),
  );
  const report = readWork(f.options);
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].sourceFile, destination);
  const original = fs.readFileSync(path.join(f.root, f.name), 'utf8');
  assert(original.includes('Literal request.'));
  assert.equal(parseMarkdownWork(original, f.name), undefined);
  assert(original.includes('batch.execution-plan.md'));
});

test('duplicate global identity and dependency cycles refuse without overwriting knowledge', (t) => {
  const f = fixture(t);
  f.write(f.name, '# One\n');
  applyWorkPlan(f.create());
  const first = parseMarkdownWork(
    fs.readFileSync(path.join(f.root, f.name), 'utf8'),
    f.name,
  )!.value;
  f.write(
    'docs/internal/other.recon.md',
    replaceMarkdownWork('# Duplicate\n', { ...first, id: 'batch-12' }, 'other.md'),
  );
  assert.equal(readWork(f.options).state, 'invalid');
  fs.unlinkSync(path.join(f.root, 'docs/internal/other.recon.md'));
  assert.throws(
    () =>
      planWorkUpdate(f.options, {
        capabilityId: 'architecture',
        itemId: f.item.id,
        changes: { dependencies: [f.item.id] },
      }),
    /cyclic/,
  );
});

test('existing JSON authority requires explicit migration and retains frozen closed history and proof bytes', (t) => {
  const f = fixture(t),
    registry = 'docs/internal/work-index.json',
    status = 'docs/internal/architecture/architecture.status.json';
  f.write(f.name, '# Active canonical request\n');
  f.write('docs/internal/architecture/old.recon.md', '# Historical request\n');
  f.write(
    registry,
    JSON.stringify({
      schemaVersion: 2,
      capabilities: [{ id: 'architecture', statusFile: 'architecture/architecture.status.json' }],
    }),
  );
  f.write(
    status,
    JSON.stringify({
      schemaVersion: 2,
      capabilityId: 'architecture',
      title: 'Architecture',
      owner: 'Maintainer',
      updated: '2026-12-06',
      items: [
        f.item,
        {
          ...f.item,
          id: 'OLD-1',
          status: 'completed',
          phase: 'closed',
          record: 'old.recon.md',
          history: [{ operation: 'old-closure', failedCheck: 'retained' }],
        },
      ],
    }),
  );
  const frozen = fs.readFileSync(path.join(f.root, status)),
    historical = fs.readFileSync(path.join(f.root, 'docs/internal/architecture/old.recon.md'));
  assert.equal(readWork(f.options).state, 'migration-needed');
  assert.throws(() => f.create(), /explicit work migrate/);
  const migration = planWorkMigration(f.options);
  applyWorkPlan(migration, { dryRun: true });
  assert.equal(readWork(f.options).state, 'migration-needed');
  applyWorkPlan(migration);
  const report = readWork(f.options);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items.length, 2);
  assert.equal(
    report.items.find((entry) => entry.item.id === 'OLD-1')!.item.historicalReadOnly,
    true,
  );
  assert(fs.readFileSync(path.join(f.root, status)).equals(frozen));
  assert(
    fs
      .readFileSync(path.join(f.root, 'docs/internal/architecture/old.recon.md'))
      .equals(historical),
  );
  assert.equal(planWorkMigration(f.options).changes.length, 0);
  f.write(status, frozen.toString('utf8') + ' ');
  assert.equal(readWork(f.options).state, 'invalid');
});

test('native participation remains dormant until actual canonical work exists', (t) => {
  const f = fixture(t),
    config = {
      schemaVersion: 1,
      documentation: { roots: ['docs/internal'] },
      workflow: { work: { backend: 'markdown', participation: 'on-demand' } },
    };
  assert.equal(nativeParticipation(f.root, config), false);
  f.write(f.name, '# Ordinary design\n');
  assert.equal(nativeParticipation(f.root, config), false);
  applyWorkPlan(f.create());
  assert.equal(nativeParticipation(f.root, config), true);
});

test('reopening and archival retain every sealed closure version and detect changes to older results', (t) => {
  const f = fixture(t);
  f.item.workType = 'idea';
  f.write(
    f.name,
    '# Task\n\n<!-- stavel:evidence first -->\nFirst observed result.\n' +
      '<!-- /stavel:evidence first -->\n\n<!-- stavel:evidence second -->\n' +
      'Second observed result.\n<!-- /stavel:evidence second -->\n',
  );
  applyWorkPlan(f.create());
  const close = (section: string) =>
    applyWorkPlan(
      planWorkUpdate(f.options, {
        capabilityId: 'architecture',
        itemId: f.item.id,
        changes: {
          status: 'completed',
          phase: 'closed',
          mode: 'REVIEW',
          implementationStatus: 'complete',
        },
        closureEvidence: [`batch.recon.md#stavel-evidence=${section}`],
      }),
    );
  const reopen = () =>
    applyWorkPlan(
      planWorkUpdate(f.options, {
        capabilityId: 'architecture',
        itemId: f.item.id,
        changes: { status: 'active', phase: 'implementation', mode: 'EXECUTE' },
        source: 'user:test',
        reason: 'New result to validate',
      }),
    );
  close('first');
  reopen();
  close('second');
  reopen();
  assert.equal(readWork(f.options).state, 'ready');
  const destination = 'docs/internal/_archive/batch.recon.md';
  let content = fs.readFileSync(path.join(f.root, f.name), 'utf8');
  f.write(
    destination,
    rebaseMarkdownWorkReferences(content, { [f.name]: destination }, destination),
  );
  fs.unlinkSync(path.join(f.root, f.name));
  assert.equal(readWork(f.options).state, 'ready');
  content = fs.readFileSync(path.join(f.root, destination), 'utf8');
  f.write(destination, content.replace('First observed result.', 'Changed oldest result.'));
  const report = readWork(f.options);
  assert.equal(report.state, 'invalid');
  assert.match(report.issues.join('; '), /integrity mismatch/);
});
