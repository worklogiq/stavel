import { planWorkCreate } from '../work/creation.service.js';
import { planWorkUpdate } from '../work/update.service.js';
import { queryWork } from '../work/query.service.js';
import { applyWorkPlan } from '../work/application.service.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileHash, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { activationFile, activationFixture } from './activation.fixture.js';
import { activationGate, planActivation } from './activation.service.js';
import { snapshot } from './configuration.fixture.js';

for (const selection of ['foreign', 'content'] as const) {
  test('A23 ' + selection + ' does not select enforcement implicitly', (t) => {
    const f = activationFixture(t, selection);
    const original = snapshot(f.root);
    assert.equal(f.status().activated, false);
    assert.equal(f.status().effective, false);
    assert.equal(activationGate(f.root), undefined);
    assert.throws(f.plan);
    assert.deepEqual(snapshot(f.root), original);
  });
}

test('A23 qualification requires independent, current positive and denial trials on every route', (t) => {
  const f = activationFixture(t);
  const before = snapshot(f.root);
  assert.equal(f.status().activation, 'blocked');
  assert.throws(f.plan);
  const originalPolicy = f.read('.stavel-config/ops.json');
  const changedPolicy = JSON.parse(originalPolicy);
  delete changedPolicy.workflow.review;
  f.local('.stavel-config/ops.json', jsonText(changedPolicy));
  assert.equal(f.status().subject, undefined);
  f.local('.stavel-config/ops.json', originalPolicy);
  const { qualification, promotion } = f.authorize();
  assert.throws(() => planActivation({ root: f.root, approval: 'wrong' }));
  assert.throws(() => planActivation({ root: f.root, scope: 'other', approval: promotion.id }));
  const original = qualification.trials;
  for (const [control, route] of [
    ['strict', 'direct'],
    ['vibe', 'resume'],
    ['review', 'skill'],
    ['close', 'direct'],
  ]) {
    qualification.trials = original.filter((r) => r.control !== control || r.route !== route);
    f.save();
    assert.throws(f.plan, control + '/' + route);
  }
  qualification.trials = [...original, original[0]];
  f.save();
  assert.throws(f.plan);
  qualification.trials = [{ ...original[0], negative: original[0].positive }, ...original.slice(1)];
  f.save();
  assert.throws(f.plan);
  qualification.trials = original;
  qualification.grantor = 'owner';
  f.save();
  assert.throws(f.plan);
  qualification.grantor = 'external';
  qualification.until = '2025-01-02T00:00:00.000Z';
  f.save();
  assert.throws(f.plan);
  assert.deepEqual(snapshot(f.root), before);
});

test('A23 exact promotion, concurrent proposals, drift and isolated review history', (t) => {
  const f = activationFixture(t);
  const { root, status, local, read } = f;
  const { qualification, promotion } = f.authorize();
  const initial = snapshot(root);
  const plan = f.plan();
  const competitor = f.plan();
  assert.equal(activationGate(root), undefined);
  assert.deepEqual(
    plan.operations.map((op) => op.path),
    [activationFile],
  );
  assert.equal(applyPlan(plan, { dryRun: true }).changed, 1);
  assert.deepEqual(snapshot(root), initial);
  promotion.revoked = true;
  f.save();
  assert.throws(() => applyPlan(plan));
  assert.deepEqual(snapshot(root), initial);
  promotion.revoked = false;
  f.save();
  assert.equal(applyPlan(plan).changed, 1);
  const receipt = read(activationFile);
  const current = activationGate(root)!;
  assert.equal(current.activated, true);
  assert.equal(current.effective, true);
  assert.equal(current.activation, 'effective');
  const execute = () => resolveEngineeringContext({ root, stage: 'execute' });
  const direct = execute();
  assert.equal(direct.gate.mode, 'enforce');
  assert.equal(direct.gate.result, 'blocked');
  assert.equal(direct.confirmation.execution, 'unverified');
  assert.equal(direct.authorized, false);
  assert.throws(() => applyPlan(competitor));
  assert.equal(read(activationFile), receipt);

  const workflow = '.stavel-config/ops.json';
  const original = read(workflow);
  const proposed = JSON.parse(original);
  assert.equal(status().proposedSubject, status().subject);
  proposed.workflow.context.pending.selection = 'next';
  local(workflow, jsonText(proposed));
  assert.equal(status().proposedSubject, undefined);
  assert.equal(status().effective, true);
  assert.throws(f.plan);
  local(workflow, original);
  const target = 'guide/tests.md';
  const text = read(target);
  local(target, text + 'drift');
  assert.equal(status().effective, false);
  local(target, text);
  const topic = '.stavel-config/answers.json';
  const prior = JSON.parse(read(topic));
  local(
    '.stavel-config/change-reviews.config.json',
    jsonText({ schemaVersion: 1, changeReviews: [] }),
  );
  local(topic, jsonText({ ...prior, schemaVersion: 2, reviewRef: 'change-reviews.config.json' }));
  assert.equal(status().effective, true);
  const degrade = () => {
    const current = status();
    assert.equal(current.activated, true);
    assert.equal(current.effective, false);
    assert.equal(current.activation, 'degraded');
    assert.throws(() => activationGate(root));
    assert.equal(read(activationFile), receipt);
  };
  const trial = qualification.trials[0];
  const proof = trial.negative;
  trial.negative = 'b'.repeat(64);
  f.save();
  degrade();
  trial.negative = proof;
  f.save();
  assert.equal(status().effective, true);
  const host = f.policy.activation;
  for (const key of ['host', 'skill', 'source', 'scope'] as const) {
    const old = host[key];
    host[key] = key === 'scope' || key === 'host' ? 'other' : 'a'.repeat(64);
    f.save();
    degrade();
    host[key] = old;
  }
  f.save();
  assert.equal(status().effective, true);
  delete process.env.STAVEL_REVIEW_AUTHORITY;
  degrade();
  const resumed = execute();
  assert.equal(resumed.gate.mode, 'enforce');
  assert.equal(resumed.gate.result, 'blocked');
  assert.equal(resumed.authorized, false);
});

test('A23 a replacement can restore only a compatible verified prior selection', (t) => {
  const f = activationFixture(t);
  const { root } = f;
  const { qualification, promotion, restore } = f.authorize();
  applyPlan(f.plan());
  const prior = fileHash(root, activationFile);
  f.grants.push({ ...promotion, id: 'p2', prior });
  f.save();
  const result = applyPlan(planActivation({ root, approval: 'p2' }));
  const request = { root, journal: result.journal! };
  const replacement = fileHash(root, activationFile);
  assert.notEqual(prior, replacement);
  assert.throws(() => rollbackMigration(request));
  f.grants.push({ ...restore, promotion: 'p2', prior });
  qualification.revoked = true;
  f.save();
  assert.throws(() => rollbackMigration(request));
  assert.equal(fileHash(root, activationFile), replacement);
  qualification.revoked = false;
  f.save();
  assert.equal(rollbackMigration(request).state, 'rolled-back');
  assert.equal(fileHash(root, activationFile), prior);
  assert.equal(f.status().effective, true);
});

test('A23 a generic migration cannot inject a tampered promotion receipt', (t) => {
  const f = activationFixture(t);
  f.authorize();
  const [op] = f.plan().operations;
  const receipt = JSON.parse(Buffer.from(op.content!, 'base64').toString('utf8'));
  receipt.evidence = 'b'.repeat(64);
  const forged = mutationPlan({
    root: f.root,
    changes: [{ path: activationFile, content: jsonText(receipt), reason: 'test substitution' }],
    alignment: { confirmed: true, instruction: 'fixture:generic' },
  });
  const before = snapshot(f.root);
  assert.throws(() => applyPlan(forged));
  assert.deepEqual(snapshot(f.root), before);
});

for (const recovery of ['resume', 'restore']) {
  test('A23 interrupted promotion requires checked authority to ' + recovery, (t) => {
    const f = activationFixture(t);
    const { root } = f;
    const { qualification, restore } = f.authorize();
    const plan = f.plan();
    const other = f.plan();
    const request = { root, journal: '.stavel/journals/' + plan.id + '.json' };
    assert.throws(() => applyPlan(plan, { failAfterOperations: 0 }), /injected/);
    assert.equal(fileHash(root, activationFile), null);
    assert.throws(() => applyPlan(other));
    assert.throws(() => rollbackMigration(request));
    if (recovery === 'resume') {
      qualification.revoked = true;
      f.save();
      assert.throws(() => resumeMigration(request));
      assert.equal(fileHash(root, activationFile), null);
      qualification.revoked = false;
      f.save();
      assert.equal(resumeMigration(request).state, 'complete');
      assert.equal(f.status().effective, true);
      assert.equal(fileHash(root, activationFile), plan.operations[0].afterHash);
    } else {
      f.grants.push(restore);
      f.save();
      assert.equal(rollbackMigration(request).state, 'rolled-back');
      assert.equal(fileHash(root, activationFile), null);
      assert.equal(f.status().activated, false);
      assert.equal(activationGate(root), undefined);
      assert.throws(() => resumeMigration(request));
    }
    assert.equal(JSON.parse(f.read(request.journal)).plan.id, plan.id);
  });
}

test('A23 protected closure cannot be replaced by a raw write after verifier loss', (t) => {
  const f = activationFixture(t);
  const delivery = f.policy.delivery;
  const verifier = f.policy.activation.verifier;
  f.policy.activation.verifier = ' OWNER ';
  f.policy.grantors.push(' OWNER ');
  f.save();
  assert.equal(f.status().subject, undefined);
  f.policy.activation.verifier = verifier;
  Reflect.deleteProperty(f.policy, 'delivery');
  f.save();
  assert.equal(f.status().subject, undefined);
  f.policy.delivery = delivery;
  f.save();
  f.authorize();
  applyPlan(f.plan());
  const plan = mutationPlan({
    root: f.root,
    changes: [
      {
        path: 'test.status.json',
        content: jsonText({
          capabilityId: 'test',
          items: [{ id: 'a', status: 'completed' }],
        }),
        reason: 'test bypass',
      },
    ],
    alignment: { confirmed: true, instruction: 'fixture:closure' },
  });
  for (const present of [true, false]) {
    if (!present) delete process.env.STAVEL_REVIEW_AUTHORITY;
    assert.throws(() => applyPlan(plan, { dryRun: true }), /checked CLOSE/);
    assert.throws(() => applyPlan(plan), /checked CLOSE/);
    assert.equal(fileHash(f.root, 'test.status.json'), null);
  }
});

test('WorkLogiq enforcement still guides VIBE when a user finishes a local TASK', (t) => {
  const f = activationFixture(t);
  f.authorize();
  applyPlan(f.plan());
  const work = { target: f.root, registryFile: 'docs/local/work-index.json' };
  const itemId = 'local-task',
    capabilityId = 'cli';
  f.local('docs/local/trace.md', 'Pending offline check');
  applyWorkPlan(
    planWorkCreate(work, {
      capabilityId,
      statusFile: 'cli.status.json',
      owner: 'demo',
      title: 'Demo',
      item: {
        id: itemId,
        workType: 'task',
        title: 'Inspect reader',
        outcome: 'Undo test',
        source: 'user:fixture',
        acceptance: ['Undo passes'],
        status: 'active',
        phase: 'implementation',
        mode: 'VIBE',
        implementationStatus: 'partial',
        record: 'trace.md',
        blockers: ['Undo failed'],
        verification: { result: 'passed', state: 'failed' },
        nextAction: 'Retest',
        history: [],
      },
    }),
  );
  const row = () => queryWork(work, { itemId }).items[0]!;
  const input = {
    itemId,
    capabilityId,
    expectedRevision: row().assessment.workRevision,
    changes: { status: 'completed' },
    source: 'user:finish this task',
  };
  assert.throws(() => planWorkUpdate(work, input), /completion/);
  applyWorkPlan(planWorkUpdate(work, { ...input, completion: 'user-directed' }));
  assert.equal(row().assessment.completion, 'user-directed');
  assert.equal(row().item.mode, 'VIBE');
  assert.match(row().assessment.findings.join(' '), /conflicting result/);
  assert.deepEqual(row().item.blockers, ['Undo failed']);
  assert.equal(resolveEngineeringContext({ root: f.root, stage: 'execute' }).gate.mode, 'enforce');
});
