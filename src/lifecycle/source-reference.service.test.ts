import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import {
  evidenceLocator,
  evidenceSection,
  prepareSourceReference,
  readSourceReference,
  transformOutsideEvidence,
  validateSourceReference,
} from './source-reference.service.js';

const alignment = { confirmed: true, instruction: 'user:fixture:retain-actual-source' };
function fixture(t: test.TestContext): string {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-source-ref-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'design.md'), '# Original design\n\nRequired mechanism.\n');
  return root;
}
const section =
  '<!-- stavel:evidence checks -->\nFailed first; fixed the mechanism.\n' +
  '3 checks passed; independent review passed.\n<!-- /stavel:evidence checks -->';

test('bounded evidence hashes exact body bytes independently of surrounding updates', (t) => {
  const root = fixture(t),
    name = 'design.md#stavel-evidence=checks';
  const original = '# Report\n\n' + section + '\n\nNext action: continue.\n';
  fs.writeFileSync(path.join(root, 'design.md'), original);
  const prepared = prepareSourceReference(root, name);
  assert.equal(prepared.reference.kind, 'section');
  assert.equal(prepared.changes.length, 0);
  assert.equal(
    prepared.reference.sha256,
    digest('Failed first; fixed the mechanism.\n3 checks passed; independent review passed.\n'),
  );
  fs.writeFileSync(
    path.join(root, 'design.md'),
    original.replace('continue.', 'archive after closure.'),
  );
  assert.equal(
    readSourceReference(root, prepared.reference).bytes.toString(),
    'Failed first; fixed the mechanism.\n3 checks passed; independent review passed.\n',
  );
  fs.writeFileSync(path.join(root, 'design.md'), original.replace('3 checks', '30 checks'));
  assert.throws(() => readSourceReference(root, prepared.reference), /integrity mismatch/);
});

test('section parsing refuses duplicate, nested, missing, empty and self-identifying bodies', () => {
  for (const body of [
    section + '\n' + section,
    section.replace('Failed first;', '<!-- stavel:evidence inner -->\nFailed first;'),
    section.replace('<!-- /stavel:evidence checks -->', ''),
    '<!-- stavel:evidence checks -->\n\n<!-- /stavel:evidence checks -->',
    '<!-- stavel:evidence checks -->\n<!-- stavel:execution\n{}\n-->\n<!-- /stavel:evidence checks -->',
  ])
    assert.throws(() => evidenceSection(Buffer.from(body), 'checks'), /evidence/);
  assert.throws(() => evidenceLocator('design.md#stavel-evidence=../bad'), /locator/);
  assert.throws(() => evidenceLocator('../design.md#stavel-evidence=checks'), /relative path/);
  const original = '# Before\n' + section + '\nOutside before\n';
  assert.equal(
    evidenceSection(Buffer.from('```md\n' + section + '\n```\n' + section), 'checks').toString(),
    'Failed first; fixed the mechanism.\n3 checks passed; independent review passed.\n',
  );
  assert.throws(
    () => evidenceSection(Buffer.from('```md\n' + section + '\n```\n'), 'checks'),
    /unavailable/,
  );
  assert.equal(
    transformOutsideEvidence(original, (text) =>
      text.replaceAll('Before', 'After').replaceAll('Failed', 'False'),
    ),
    '# After\n' + section + '\nOutside before\n',
  );
});

test('uncommitted sources plan tracked exact objects without hidden writes and bind stale inputs', (t) => {
  const root = fixture(t),
    original = fs.readFileSync(path.join(root, 'design.md'));
  const prepared = prepareSourceReference(root, 'design.md');
  assert.equal(prepared.reference.kind, 'object');
  assert.equal(prepared.changes.length, 1);
  assert.deepEqual(fs.readdirSync(root), ['design.md']);
  const plan = mutationPlan({ root, alignment, ...prepared, changes: prepared.changes });
  fs.appendFileSync(path.join(root, 'design.md'), '\nConcurrent edit\n');
  assert.throws(() => applyPlan(plan), /changed|stale/);
  fs.writeFileSync(path.join(root, 'design.md'), original);
  applyPlan(plan);
  fs.writeFileSync(path.join(root, 'design.md'), '# Evolved canonical design\n');
  assert.deepEqual(readSourceReference(root, prepared.reference).bytes, original);
  assert.equal(prepareSourceReference(root, prepared.reference.path).reference.kind, 'object');
  assert.throws(
    () =>
      validateSourceReference({
        ...prepared.reference,
        object: '../outside',
      } as typeof prepared.reference),
    /object/,
  );
});

test('committed sources use full Git identities; canonical edits do not change historical meaning', (t) => {
  const root = fixture(t),
    original = fs.readFileSync(path.join(root, 'design.md'));
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git(['init']);
  git(['config', 'user.name', 'Fixture']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  git(['add', 'design.md']);
  git(['commit', '-m', 'test: committed design baseline']);
  const prepared = prepareSourceReference(root, 'design.md');
  assert.equal(prepared.reference.kind, 'git');
  assert.equal(prepared.changes.length, 0);
  fs.writeFileSync(path.join(root, 'design.md'), '# Current design may evolve\n');
  assert.deepEqual(readSourceReference(root, prepared.reference).bytes, original);
  fs.renameSync(path.join(root, '.git'), path.join(root, 'retained-git'));
  assert.throws(() => readSourceReference(root, prepared.reference), /unavailable/);
});

test('explicit retained Git fallback survives missing history and refuses corrupt object bytes', (t) => {
  const root = fixture(t),
    original = fs.readFileSync(path.join(root, 'design.md'));
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  git(['init']);
  git(['config', 'user.name', 'Fixture']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  git(['add', 'design.md']);
  git(['commit', '-m', 'test: portable baseline']);
  const prepared = prepareSourceReference(root, 'design.md', true);
  assert.equal(prepared.reference.kind, 'git');
  applyPlan(mutationPlan({ root, alignment, inputs: prepared.inputs, changes: prepared.changes }));
  fs.renameSync(path.join(root, '.git'), path.join(root, 'retained-git'));
  assert.deepEqual(readSourceReference(root, prepared.reference).bytes, original);
  const fallback = prepared.reference.kind === 'git' ? prepared.reference.fallback! : '';
  fs.writeFileSync(path.join(root, fallback), 'Corrupt retained evidence');
  assert.throws(() => readSourceReference(root, prepared.reference), /integrity mismatch/);
});
