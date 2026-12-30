import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileHash } from '../filesystem/filesystem.service.js';
import { applyPlan, rollbackMigration } from '../migration/migration.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import { annotateEffects, bindPlanInputs, mutationPlan } from './effects.service.js';
import { AI_EFFECT_WARNING, effectProvenance } from './provenance.service.js';

const alignment = { confirmed: true, instruction: 'user:fixture:effect-scope' };

test('mutation previews require the same explicit alignment as saved plan application', () => {
  for (const invalid of [
    { ...alignment, confirmed: 'false' },
    { ...alignment, confirmed: 1 },
    { ...alignment, instruction: 12 },
    { ...alignment, instruction: '  ' },
  ]) {
    assert.throws(
      () =>
        mutationPlan({ root: process.cwd(), changes: [], alignment: invalid as typeof alignment }),
      /requires actual alignment/,
    );
  }
});

test('mutation plans use the runtime distribution version and preserve explicit historical versions', (t) => {
  const packageRoot = process.cwd();
  const expected = fs.readFileSync(path.join(packageRoot, 'VERSION'), 'utf8').trim();
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version,
    expected,
  );
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-effect-version-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'VERSION'), '99.0.0\n');
  const base = {
    root,
    alignment,
    changes: [{ path: 'owned.txt', content: 'retained result', reason: 'version fixture' }],
  };
  try {
    process.chdir(root);
    assert.equal(mutationPlan(base).frameworkVersion, expected);
    assert.equal(mutationPlan(base).profileVersion, 'default@1');
    assert.equal(
      mutationPlan({ ...base, profileVersion: 'default@2' }).profileVersion,
      'default@2',
    );
    const historical = mutationPlan({ ...base, version: '0.1.0' });
    assert.equal(historical.frameworkVersion, '0.1.0');
    const original = JSON.stringify(historical);
    validatePlan(historical);
    const result = applyPlan(historical);
    rollbackMigration({ root, journal: result.journal! });
    assert.equal(JSON.stringify(historical), original);
    assert.equal(fs.existsSync(path.join(root, 'owned.txt')), false);
  } finally {
    process.chdir(packageRoot);
  }
});
test('effect provenance separates AI judgment from deterministic application and requires source', () => {
  assert.deepEqual(effectProvenance(), { kind: 'deterministic', warnings: [] });
  assert.throws(() => effectProvenance('agent-assisted'), /actual instruction|source/);
  assert.deepEqual(effectProvenance('agent-assisted', 'user:fixture').warnings, [
    AI_EFFECT_WARNING,
  ]);
});
test('mutation preview protects binary originals, stale edits, checksum and recoverable application', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-effect-'));
  fs.writeFileSync(path.join(root, 'source.bin'), Buffer.from([0, 254, 128]));
  const plan = mutationPlan({
    root,
    alignment,
    changes: [
      { path: 'source.bin', content: Buffer.from([255, 1]), reason: 'bounded fixture transform' },
    ],
  });
  applyPlan(plan, { dryRun: true });
  assert.equal(fs.readFileSync(path.join(root, 'source.bin')).toString('hex'), '00fe80');
  const agentPlan = annotateEffects(
    plan,
    'agent-assisted',
    'user:fixture:reviewed-semantic-transform',
  );
  validatePlan(agentPlan);
  const tampered = structuredClone(plan);
  tampered.projectName = 'silently changed';
  assert.throws(() => annotateEffects(tampered, 'agent-assisted', 'user:fixture'), /checksum/);
  assert.deepEqual(agentPlan.execution?.warnings, [AI_EFFECT_WARNING]);
  assert.notEqual(agentPlan.id, plan.id);
  assert.throws(() => annotateEffects(agentPlan, 'deterministic'), /cannot be downgraded/);
  const applied = applyPlan(agentPlan);
  assert.equal(fs.readFileSync(path.join(root, 'source.bin')).toString('hex'), 'ff01');
  rollbackMigration({ root, journal: applied.journal! });
  assert.equal(fs.readFileSync(path.join(root, 'source.bin')).toString('hex'), '00fe80');
  fs.writeFileSync(path.join(root, 'source.bin'), 'later');
  assert.throws(() => applyPlan(plan), /stale|precondition/);
  assert.equal(fs.readFileSync(path.join(root, 'source.bin'), 'utf8'), 'later');
});
test('mutation preview refuses unaligned, duplicate and escaped changes before target writes', () => {
  const root = path.join(os.tmpdir(), `stavel-effect-missing-${Date.now()}`);
  assert.throws(
    () => mutationPlan({ root, alignment: { confirmed: false, instruction: '' }, changes: [] }),
    /alignment/,
  );
  assert.throws(
    () =>
      mutationPlan({
        root,
        alignment,
        changes: [{ path: '../bad', content: 'x', reason: 'invalid' }],
      }),
    /relative path/,
  );
  assert.throws(
    () =>
      mutationPlan({
        root,
        alignment,
        changes: [
          { path: 'a', content: 'x', reason: 'duplicate' },
          { path: 'a', content: 'y', reason: 'duplicate' },
        ],
      }),
    /duplicate/,
  );
  assert.equal(fs.existsSync(root), false);
});
test('binding resolved policy inputs rejects changed configuration before saved plan application', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-policy-binding-'));
  fs.writeFileSync(path.join(root, 'stavel.config.json'), '{}');
  const plan = mutationPlan({
    root,
    alignment,
    changes: [{ path: 'output.txt', content: 'selected result', reason: 'bounded fixture' }],
  });
  const bound = bindPlanInputs(plan, {
    'stavel.config.json': fileHash(root, 'stavel.config.json'),
  });
  fs.writeFileSync(path.join(root, 'stavel.config.json'), '{"changed":true}');
  assert.throws(() => applyPlan(bound), /stale plan/);
  assert.equal(fs.existsSync(path.join(root, 'output.txt')), false);
});
