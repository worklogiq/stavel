import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import { fixture, subject } from '../philosophies/concept.fixture.js';
import {
  resolveEngineeringContext as read,
  ContextSelectionError,
} from './engineering-context.service.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { resolveLintConfiguration } from '../lint/lint-configuration.service.js';

test('governing lineage survives filtering and bounded retrieval rejects stale principal, scope and bytes', (t) => {
  const { root, write, configure } = fixture(t);
  const guidance = '## Tests\n' + '🧰'.repeat(20000) + '\n';
  write('CONTRIBUTING.md', guidance + '## Private\nOther text.\n');
  const umbrella = write('policy.md', 'Protect intent.');
  const child = write('api.md', 'Verify response integrity.');
  const decision = write('decision.md', 'Apply both.');
  configure({
    schemaVersion: 1,
    baseline: ['testing'],
    bindings: [
      subject('testing'),
      {
        role: 'governing',
        id: 'org.intent',
        scope: 'org',
        relation: 'bind',
        decision,
        source: { kind: 'local', ...umbrella },
      },
      {
        role: 'governing',
        id: 'api.intent',
        scope: 'api',
        parent: 'org.intent',
        relation: 'refine',
        decision: { ...decision, compatibility: 'compatible' },
        source: { kind: 'local', ...child },
      },
    ],
  });
  const opts = { root, scope: 'api', limit: 1, concept: 'testing' };
  const first = read(opts),
    at = first.inputsDigest;
  assert.equal(first.rows.length, 1);
  assert.equal(first.governing.head, 'api.intent');
  assert(!JSON.stringify(first).includes('Protect intent.'));
  const cursor = first.nextCursor!;
  const next = read({ ...opts, cursor });
  assert.equal(next.inputsDigest, at);
  assert.equal(next.governing.head, first.governing.head);
  assert.equal(next.blockerCount, first.blockerCount);
  assert.throws(() => read({ ...opts, scope: 'other', cursor }), /cursor/);
  assert.throws(() => read({ ...opts, concept: undefined, cursor }), /cursor/);
  assert.throws(() => read({ ...opts, text: 'testing' }), /--at/);
  assert.throws(() => read({ ...opts, text: 'policy.md', at }), /unauthorized/);
  assert.equal(
    read({ ...opts, text: 'api.intent', at }).text,
    'Protect intent.\nVerify response integrity.',
  );
  const page = read({ ...opts, text: 'testing', at });
  assert(Buffer.byteLength(page.text!) <= 65536);
  const end = read({ ...opts, text: 'testing', at, cursor: page.nextCursor! });
  assert.equal(page.text! + end.text!, guidance);
  assert.equal(end.nextCursor, null);
  const principal = os.userInfo();
  const identity = t.mock.method(os, 'userInfo', () => ({
    ...principal,
    username: 'another-runner',
  }));
  assert.throws(() => read({ ...opts, cursor }), /cursor/);
  identity.mock.restore();
  write('api.md', 'Changed intent.');
  assert.throws(() => read({ ...opts, cursor }), /cursor/);
  assert.throws(() => read({ ...opts, at }), /Stale/);
  assert.equal(read(opts).governing.state, 'unavailable');
});

test('A24 checks only, disabled rules, historical allowances and unverified stage readers stay distinct', (t) => {
  const { root, write } = fixture(t);
  const empty = read({ root });
  assert(empty.readiness.authoring && !empty.readiness.execute);
  assert.equal(empty.governing.state, 'unconfigured');
  const alias = 'prompts-v2:5:philosophy';
  const decision = write('stage.md', 'Apply ' + alias + ' as a check within review.');
  const config = {
    schemaVersion: 1,
    workflow: {
      context: {
        schemaVersion: 1,
        mode: 'off',
        use: 'checks-only',
        legacyStages: [
          {
            source: 'prompts',
            version: 2,
            phase: 5,
            label: 'philosophy',
            stage: 'review',
            decision,
          },
        ],
      },
      work: { participation: 'disabled' },
    },
    rules: { encoding: false },
    tooling: { lint: { baseline: 'debt.json', ratchet: 'no-new-or-worse' } },
  };
  write('stavel.config.json', JSON.stringify(config));
  const { policyHash, ruleVersions } = resolveLintConfiguration({ root });
  write(
    'debt.json',
    JSON.stringify({
      schemaVersion: 1,
      policyHash,
      ruleVersions,
      entries: [{ ruleId: 'encoding', path: 'old.md', message: 'Old debt', count: 1 }],
    }),
  );
  const before = snapshot(root);
  const view = read({ root, stage: 'design' });
  assert.deepEqual(view.questions, []);
  assert.equal(view.gate.result, 'skipped');
  assert.equal(view.associations.coverage, 'disabled');
  assert.equal(view.associations.items, null);
  assert(
    view.rows.some(
      (row) =>
        row.kind === 'rule' &&
        row.id === 'encoding' &&
        JSON.stringify(row.details).includes('skipped'),
    ),
  );
  assert(view.rows.some((row) => row.kind === 'debt-entry' && row.id === 'encoding'));
  assert.equal(read({ root, mode: 'DESIGN' }).inputsDigest, view.inputsDigest);
  assert.throws(() => read({ root, mode: 'VIBE' }), ContextSelectionError);
  assert.equal(read({ root, stage: 'plan', mode: 'VIBE' }).stage, 'plan');
  for (const stage of ['5', 'process-v1:5:verification', 'prompts-v2:5:security'])
    assert.throws(() => read({ root, stage }), ContextSelectionError);
  const mapped = read({ root, stage: alias });
  assert.equal(mapped.stage, 'review');
  assert.equal(mapped.legacy?.decision.sha256, decision.sha256);
  assert.throws(() => read({ root, mode: 'plan', stage: alias }), ContextSelectionError);
  assert.equal(
    read({ root, mode: 'EXECUTE STRICT', proposalRef: 'existing' }).gate.result,
    'blocked',
  );
  assert.equal(read({ root, stage: 'close' }).gate.result, 'blocked');
  assert.deepEqual(snapshot(root), before);
  write('stage.md', 'Changed decision.');
  assert.throws(() => read({ root, stage: alias }));
});

test('missing required local association inventory blocks a gate even with no external access', (t) => {
  const { root, write } = fixture(t);
  write(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: {
        context: { schemaVersion: 1, mode: 'enforce' },
        associations: { enabled: true },
        work: { backend: 'legacy-json' },
      },
    }),
  );
  const report = read({ root, stage: 'plan' });
  assert.equal(report.inspectionCoverage, 'unavailable');
  assert.equal(report.associations.coverage, 'unavailable');
  assert.equal(report.associations.items, null);
  assert.equal(report.associations.absenceEstablished, false);
  assert.equal(report.gate.result, 'blocked');
});
