import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { planSliceTransition } from './slice-transition.service.js';
import { protectedReviewAuthority } from './review-policy.service.js';

test('reject candidate hard links and ambiguous protected review policy', (t) => {
  const f = fixture(t);
  const original = fs.readFileSync(f.file, 'utf8');
  fs.writeFileSync(f.file, original.replace('{', '{"grants": [],'));
  assert.throws(() => protectedReviewAuthority(f.root), /ambiguous protected review/);
  fs.writeFileSync(f.file, original);
  fs.linkSync(f.file, path.join(f.root, 'copy.json'));
  assert.throws(() => protectedReviewAuthority(f.root), /linked review/);
});

function fixture(t: test.TestContext) {
  const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-review-')));
  const root = path.join(base, 'repo');
  fs.mkdirSync(root);
  const file = path.join(base, 'protected.json');
  for (const [key, value] of Object.entries({
    STAVEL_REVIEW_AUTHORITY: file,
    STAVEL_REVIEW_REQUESTER: 'coordinator',
  })) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  function put(name: string, value: unknown) {
    fs.writeFileSync(path.join(root, name), typeof value === 'string' ? value : jsonText(value));
  }
  const config = {
    schemaVersion: 1 as const,
    workflow: { review: { design: 'required-for-substantial', allowTaskException: true } },
  };
  put('stavel.config.json', config);
  put('test.ts', 'test control');
  put('design.md', '# Contract\n');
  put('approval.md', '# Approval for limited design review exception\n');
  const item = {
    id: 'task-example',
    workType: 'task',
    title: 'Task',
    record: 'design.md',
    mode: 'TASK',
    status: 'active',
    phase: 'planning',
    implementationStatus: 'not-started',
    blockers: [],
    history: [],
    nextAction: 'Prepare plan',
  };
  const record = {
    schemaVersion: 2,
    capabilityId: 'cli',
    title: 'CLI',
    owner: 'team',
    updated: '2026-01-01',
    items: [item],
  };
  put('cli.status.json', record);
  const policy = {
    repository: root,
    version: 1,
    controls: { 'test.ts': digest('test control') },
    grantors: ['maintainer'],
    ...config.workflow.review,
  };
  const grant = {
    id: 'approved-1',
    task: item.id,
    owner: 'cli',
    statusFile: 'cli.status.json',
    rule: 'design-review',
    stage: 'DESIGN',
    requester: 'coordinator',
    grantor: 'maintainer',
    subject: '',
    kind: 'task-exception',
    source: 'approval.md',
    sha256: digest(fs.readFileSync(path.join(root, 'approval.md'))),
    policy: digest(jsonText(policy)),
    reason: 'Existing bounded contract',
    safeguards: 'Independent testing',
    residualRisk: 'Edge behavior',
    from: '2020-01-01T00:00:00Z',
    until: '2099-01-01T00:00:00Z',
    revoked: false,
  };
  const save = (patch = {}) =>
    fs.writeFileSync(file, jsonText({ policy, grants: [{ ...grant, ...patch }] }));
  const alignment = { confirmed: true, instruction: 'Approved synthetic plan fixture' };
  const options = {
    root,
    config,
    alignment,
    packetId: 'scope',
    ownerPath: 'docs/internal/cli',
    owner: 'team',
    stories: false,
    title: 'Scope',
    designs: ['design.md'],
    review: { kind: 'task-exception' as const, source: 'approval.md' },
    slices: [
      {
        id: 'one',
        title: 'Change',
        objective: 'Fix defect',
        endpoint: 'Fixed defect',
        checks: ['Actual check'],
      },
    ],
  };
  const preview = () => planExecutionPacket(options).plan!;
  const manifestFile = options.ownerPath + '/execution/scope/packet.manifest.json';
  save();
  assert.throws(preview, (error: Error) => {
    const subject = /subject ([a-f0-9]{64})/.exec(error.message)?.[1];
    if (!subject) return false;
    grant.subject = subject;
    return true;
  });
  save();
  return {
    root,
    file,
    policy,
    put,
    record,
    config,
    options,
    preview,
    save,
    manifestFile,
    read: () => readExecutionPacket(root, manifestFile),
    start: () =>
      planSliceTransition({ root, manifestFile, alignment, sliceId: 'one', status: 'in-progress' }),
  };
}

test('protected scope binds requester, controls, TASK, reason and rendered obligations', (t) => {
  const f = fixture(t);
  const plan = f.preview();
  for (const patch of [
    { revoked: true },
    { until: '2021-01-01T00:00:00Z' },
    { grantor: 'unknown' },
    { requester: 'other' },
    { task: 'other' },
    { subject: 'unrelated' },
    { policy: 'invalid' },
    { reason: '' },
    { safeguards: '' },
    { residualRisk: '' },
    { stage: 'REVIEW' },
    { from: '2025-02-30T00:00:00Z' },
  ]) {
    f.save(patch);
    assert.throws(f.preview);
    assert.throws(() => applyPlan(plan));
  }
  f.save();
  f.save({ id: 'replacement' });
  assert.throws(() => applyPlan(plan), /grant changed/);
  f.save();
  f.options.slices[0]!.checks = ['Different obligation'];
  assert.throws(f.preview, /subject/);
  for (const mode of ['IDEA', 'DEFECT', '']) {
    f.put('cli.status.json', { ...f.record, items: [{ ...f.record.items[0], mode }] });
    assert.throws(() => applyPlan(plan), mode === 'IDEA' ? /TASK/ : /mode/);
  }
  for (const workType of ['idea', 'defect', undefined]) {
    f.put('cli.status.json', { ...f.record, items: [{ ...f.record.items[0], workType }] });
    assert.throws(() => applyPlan(plan), /TASK/);
  }
  f.put('cli.status.json', { ...f.record, items: [{ ...f.record.items[0], mode: 'EXECUTE' }] });
  assert.equal(applyPlan(plan, { dryRun: true }).ok, true);
  f.put('cli.status.json', f.record);
  fs.unlinkSync(path.join(f.root, 'test.ts'));
  assert.throws(() => applyPlan(plan), /protected review control/);
  f.put('test.ts', 'test control');
  for (const review of [
    { design: 'none', allowTaskException: true },
    { allowTaskException: false },
    {},
    { allowTaskException: 'true' },
  ]) {
    f.put('stavel.config.json', { schemaVersion: 1, workflow: { review } });
    assert.throws(f.preview);
    assert.throws(() => applyPlan(plan));
  }
  assert.ok(!fs.existsSync(path.join(f.root, 'docs')));
  assert.ok(!fs.existsSync(path.join(f.root, '.stavel')));
});

test('a narrow exception survives state changes but withdrawal withholds readiness without erasing history', (t) => {
  const f = fixture(t);
  applyPlan(f.preview());
  const packet = f.read();
  assert.equal(packet.designReview.disposition, 'exception');
  assert.equal(packet.designReview.grant, 'approved-1');
  assert.equal(packet.states[0]!.status, 'planned');
  assert.equal(packet.states[0]!.review, undefined);
  const plan = f.start();
  f.save({ revoked: true });
  assert.deepEqual(f.read().ready, []);
  assert.equal(f.read().manifest.review.kind, 'task-exception');
  assert.throws(f.start, /revoked/);
  assert.throws(() => applyPlan(plan), /revoked/);
  f.save();
  applyPlan(plan);
  assert.equal(f.read().designReview.disposition, 'exception');
  assert.equal(f.read().states[0]!.status, 'in-progress');
  assert.throws(
    () =>
      planSliceTransition({
        root: f.root,
        manifestFile: f.manifestFile,
        alignment: f.options.alignment,
        sliceId: 'one',
        status: 'complete',
      }),
    /completion/,
  );
});

test('trusted small impact is distinct from review and checked against the rendered change', (t) => {
  const f = fixture(t);
  const preview = () =>
    planExecutionPacket({ ...f.options, review: undefined, substantial: false }).plan!;
  let subject = '';
  assert.throws(preview, (error: Error) => {
    subject = /subject ([a-f0-9]{64})/.exec(error.message)?.[1] ?? '';
    return !!subject;
  });
  const grant = {
    kind: 'design-selection',
    source: 'design.md',
    sha256: digest('# Contract\n'),
    subject,
  };
  f.save(grant);
  assert.throws(preview, /requires actual design review/);
  f.save({ ...grant, impact: 'small' });
  applyPlan(preview());
  assert.equal(f.read().designReview.disposition, 'selection');
  assert.equal(f.read().manifest.review.kind, 'design-selection');
  f.put(f.read().manifest.plan!, 'changed scope');
  assert.equal(f.read().designReview.disposition, 'blocked');
});

test('resume revalidates grants after interruption, rollback retains original authority', (t) => {
  const f = fixture(t);
  const plan = f.preview();
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected/);
  const recovery = { root: f.root, journal: '.stavel/journals/' + plan.id + '.json' };
  f.save({ revoked: true });
  assert.throws(() => resumeMigration(recovery), /revoked/);
  rollbackMigration(recovery);
  assert.equal(fs.existsSync(path.join(f.root, f.manifestFile)), false);
  assert.throws(f.preview, /revoked/);
});
