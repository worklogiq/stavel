import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { prepareSourceReference } from '../lifecycle/source-reference.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { mutationPlan } from './effects.service.js';

const alignment = { confirmed: true, instruction: 'user:fixture:checked-historical-source' };
function fixture(t: test.TestContext) {
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-source-preconditions-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'design.md'), '# Committed design\n\nRequired mechanism.\n');
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  git(['init']);
  git(['config', 'user.name', 'Fixture']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  git(['add', 'design.md']);
  git(['commit', '-m', 'test: source availability baseline']);
  return root;
}
const change = (name: string) => ({
  path: name,
  content: 'Actual checked result\n',
  reason: 'bounded fixture output',
});

test('Git availability is a sealed apply/dry-run precondition even if canonical source bytes remain', (t) => {
  const root = fixture(t),
    prepared = prepareSourceReference(root, 'design.md');
  const plan = mutationPlan({
    root,
    alignment,
    inputs: prepared.inputs,
    sourceReferences: [prepared.reference],
    changes: [change('result.txt')],
  });
  assert.equal(plan.schemaVersion, 4);
  assert.equal(fs.existsSync(path.join(root, 'result.txt')), false);
  fs.renameSync(path.join(root, '.git'), path.join(root, 'unavailable-git'));
  assert.throws(() => applyPlan(plan, { dryRun: true }), /historical source unavailable/);
  assert.throws(() => applyPlan(plan), /historical source unavailable/);
  assert.equal(fs.existsSync(path.join(root, 'result.txt')), false);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
});

test('forward recovery rechecks historical availability; rollback can restore without Git history', (t) => {
  const root = fixture(t),
    prepared = prepareSourceReference(root, 'design.md');
  const plan = mutationPlan({
    root,
    alignment,
    inputs: prepared.inputs,
    sourceReferences: [prepared.reference],
    changes: [change('first.txt'), change('second.txt')],
  });
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /apply stopped/);
  assert.equal(fs.existsSync(path.join(root, 'first.txt')), true);
  fs.renameSync(path.join(root, '.git'), path.join(root, 'unavailable-git'));
  const options = { root, journal: `.stavel/journals/${plan.id}.json` };
  assert.throws(() => resumeMigration(options), /historical source unavailable/);
  assert.equal(fs.existsSync(path.join(root, 'second.txt')), false);
  assert.equal(rollbackMigration(options).state, 'rolled-back');
  assert.equal(fs.existsSync(path.join(root, 'first.txt')), false);
  assert.equal(fs.existsSync(path.join(root, 'second.txt')), false);
});

test('checked retained object creation supports absent Git before apply without hidden snapshot writes', (t) => {
  const root = fixture(t),
    prepared = prepareSourceReference(root, 'design.md', true);
  const plan = mutationPlan({
    root,
    alignment,
    inputs: prepared.inputs,
    sourceReferences: [prepared.reference],
    changes: [...prepared.changes, change('result.txt')],
  });
  assert.equal(fs.existsSync(path.join(root, '.stavel-config')), false);
  fs.renameSync(path.join(root, '.git'), path.join(root, 'unavailable-git'));
  assert.equal(applyPlan(plan, { dryRun: true }).ok, true);
  assert.equal(fs.existsSync(path.join(root, '.stavel-config')), false);
  applyPlan(plan);
  assert.equal(fs.readFileSync(path.join(root, 'result.txt'), 'utf8'), 'Actual checked result\n');
  const fallback = prepared.reference.kind === 'git' ? prepared.reference.fallback! : '';
  assert.deepEqual(
    fs.readFileSync(path.join(root, fallback)),
    fs.readFileSync(path.join(root, 'design.md')),
  );
});

test('future object preconditions refuse an omitted object effect or forged retained bytes', (t) => {
  const root = fixture(t);
  fs.appendFileSync(path.join(root, 'design.md'), '\nUncommitted accepted detail.\n');
  const prepared = prepareSourceReference(root, 'design.md');
  assert.equal(prepared.reference.kind, 'object');
  assert.throws(
    () =>
      mutationPlan({
        root,
        alignment,
        inputs: prepared.inputs,
        sourceReferences: [prepared.reference],
        changes: [change('result.txt')],
      }),
    /historical source unavailable/,
  );
  assert.throws(
    () =>
      mutationPlan({
        root,
        alignment,
        inputs: prepared.inputs,
        sourceReferences: [prepared.reference],
        changes: [
          { ...prepared.changes[0]!, content: 'Forged source bytes\n' },
          change('result.txt'),
        ],
      }),
    /checked source preimage\/create/,
  );
  assert.equal(fs.existsSync(path.join(root, 'result.txt')), false);
  assert.equal(fs.existsSync(path.join(root, '.stavel-config')), false);
});
