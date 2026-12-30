import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { locateDistribution } from '../distribution/distribution.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planExecutionPacket } from '../lifecycle/packet-planning.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { planSliceTransition } from '../lifecycle/slice-transition.service.js';
import { applyWorkPlan } from './application.service.js';
import { planWorkCreate } from './creation.service.js';
import { guardOrdinaryMutation } from './selection-guards.service.js';
import { planWorkUpdate, updateWorkPlan } from './update.service.js';

const registryFile = 'docs/internal/work-index.json';
const statusFile = 'docs/internal/owner.status.json';
const itemId = 'task-1',
  capabilityId = 'owner';
const selection = { registryFile, statusFile, itemId, capabilityId };
const alignment = { confirmed: true, instruction: 'user:fixture:selection-guard' };
const packetFile = (id: string) => 'docs/internal/execution/' + id + '/packet.manifest.json';

function fixture(t: test.TestContext) {
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-selection-guard-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'design.md'), '# Scoped design\n');
  for (const packetId of ['before', 'after']) {
    const preview = planExecutionPacket({
      root,
      packetId,
      config: locateDistribution().config,
      ownerPath: 'docs/internal',
      owner: 'maintainer',
      title: 'Selection guard',
      stories: false,
      designs: ['design.md'],
      alignment,
      slices: [
        {
          id: 'first',
          title: 'First task',
          objective: 'Prove preservation',
          endpoint: 'No unselected transitions',
          checks: ['Check stale transitions'],
        },
      ],
    });
    applyPlan(preview.plan!);
  }
  const predecessor = packetFile('before'),
    successor = packetFile('after');
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  const write = (file: string, value: unknown) =>
    fs.writeFileSync(path.join(root, file), JSON.stringify(value));
  const work = { target: root, registryFile };
  const tracker = (name: string) => path.posix.relative('docs/internal', read(name).macro);
  applyWorkPlan(
    planWorkCreate(work, {
      capabilityId,
      statusFile: 'owner.status.json',
      title: 'Owner',
      owner: 'maintainer',
      item: {
        id: itemId,
        workType: 'task',
        title: 'Pending',
        record: '../../design.md',
        tracker: tracker(predecessor),
        status: 'active',
        phase: 'planning',
        mode: 'PLAN',
        implementationStatus: 'not-started',
        blockers: [],
        nextAction: 'Review',
      },
    }),
  );
  const transition = (manifestFile: string) =>
    planSliceTransition({
      root,
      manifestFile,
      alignment,
      status: 'in-progress',
      sliceId: 'first',
    });
  const receipt = { predecessor, successor, request: 'a'.repeat(64) };
  // Seed representative interrupted and published states without invoking the selector under test.
  const materialize = () => write(successor, { ...read(successor), selection, predecessor });
  const publish = () => {
    const owner = read(statusFile);
    const changes = { tracker: tracker(successor), packetSelection: receipt };
    Object.assign(owner.items[0], changes, { history: [{ operation: 'update', changes }] });
    write(statusFile, owner);
  };
  return {
    root,
    work,
    tracker,
    transition,
    receipt,
    predecessor,
    successor,
    materialize,
    publish,
    read,
    write,
  };
}

test('an unselected candidate stays readable and cannot execute, even via a saved predecessor plan', (t) => {
  const f = fixture(t);
  const stale = f.transition(f.predecessor);
  f.materialize();
  assert.deepEqual(readExecutionPacket(f.root, f.successor).ready, ['first']);
  assert.throws(() => f.transition(f.successor), /unselected packet/);
  f.publish();
  const old = fs.readFileSync(path.join(f.root, f.predecessor));
  assert.throws(() => f.transition(f.predecessor), /superseded packet/);
  assert.throws(() => applyPlan(stale), /superseded packet|stale plan/);
  assert.deepEqual(readExecutionPacket(f.root, f.predecessor).ready, ['first']);
  assert.deepEqual(fs.readFileSync(path.join(f.root, f.predecessor)), old);
  applyPlan(f.transition(f.successor));
  assert.equal(readExecutionPacket(f.root, f.successor).states[0]?.status, 'in-progress');
});

test('work updates cannot replace canonical trackers or fabricate selection history', (t) => {
  const f = fixture(t);
  const input = { itemId, capabilityId, changes: { tracker: f.tracker(f.successor) } };
  assert.throws(() => planWorkUpdate(f.work, input), /checked successor selection/);
  // Simulate a previously saved work update that predates the planner guard.
  const forged = updateWorkPlan(f.work, input);
  assert.throws(() => applyWorkPlan(forged), /checked successor selection/);
  const auth = { precursor: 'a'.repeat(64) };
  applyWorkPlan(
    planWorkUpdate(f.work, { itemId, capabilityId, changes: { executionAuthorization: auth } }),
  );
  assert.throws(() => f.transition(f.predecessor), /held for checked/);
  assert.throws(
    () =>
      planWorkUpdate(f.work, { itemId, capabilityId, changes: { executionAuthorization: null } }),
    /pending packet/,
  );
  f.materialize();
  f.publish();
  for (const packetSelection of [null, { ...f.receipt, request: 'b'.repeat(64) }])
    assert.throws(
      () => planWorkUpdate(f.work, { itemId, capabilityId, changes: { packetSelection } }),
      /checked successor/,
    );
  applyWorkPlan(
    planWorkUpdate(f.work, { itemId, capabilityId, changes: { nextAction: 'Integrate' } }),
  );
  assert.deepEqual(f.read(statusFile).items[0].packetSelection, f.receipt);
  for (const operation of [
    { path: registryFile, content: JSON.stringify({ schemaVersion: 2, capabilities: [] }) },
    { path: 'elsewhere.json', from: statusFile },
    { path: statusFile },
  ])
    assert.throws(() => guardOrdinaryMutation(f.root, [operation]), /packet selection/);
  const copy = f.read(statusFile);
  copy.items.push({
    ...copy.items[0],
    id: 'competing',
    history: [],
    packetSelection: undefined,
    executionAuthorization: undefined,
  });
  assert.throws(
    () =>
      guardOrdinaryMutation(f.root, [
        {
          path: statusFile,
          encoding: 'base64',
          content: Buffer.from(JSON.stringify(copy)).toString('base64'),
        },
      ]),
    /another selected packet owner/,
  );
  f.write(statusFile, copy);
  assert.throws(() => f.transition(f.successor), /conflicting selection/);
});
