import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture, subject } from './concept.fixture.js';
import type { ConceptBinding, ConceptPolicy } from './concept.types.js';
import { resolvePhilosophies } from './concept-resolution.service.js';

test('foreign library has no implicit intent and may bind one existing qualified heading', (t) => {
  const { root, configure, write } = fixture(t);
  const options = { root, stage: 'design', concept: 'testing' };
  const absent = resolvePhilosophies(options);
  assert.equal(absent.governing.state, 'unconfigured');
  assert.equal(absent.governing.head, null);
  assert.equal(absent.gate.result, 'satisfied');
  const passage =
    '## Principles\nUse small reversible changes.\n\n### Limits\nPreserve required tests.\n\n';
  const local = write('CONTRIBUTING.md', passage + '## Tests\nExercise the real command.\n');
  const role: ConceptBinding = {
    schemaVersion: 1,
    id: 'library.intent',
    role: 'governing',
    relation: 'bind',
    scope: 'repository',
    source: { kind: 'local', ...local, ref: 'CONTRIBUTING.md#principles' },
    decision: write('review.md', 'Adopt existing principles.'),
  };
  const save = (binding: ConceptBinding) =>
    configure({ schemaVersion: 1, baseline: ['testing'], bindings: [binding, subject('testing')] });
  save({ ...role, disposition: 'proposed' });
  const proposed = resolvePhilosophies(options);
  assert.equal(proposed.subjects[0].governedBy, null);
  assert.equal(proposed.governing.state, 'unconfigured');
  save(role);
  const chosen = resolvePhilosophies(options);
  assert.notEqual(chosen.inputsDigest, absent.inputsDigest);
  assert.equal(chosen.governing.lineage[0].text, passage);
  assert.equal(chosen.subjects[0].governedBy, role.id);
  assert.throws(() => resolvePhilosophies({ ...options, text: 'testing' }), /--at/);
  const retrieved = resolvePhilosophies({ ...options, text: 'testing', at: chosen.inputsDigest });
  assert.equal(retrieved.subjects[0].sources[0].text, '## Tests\nExercise the real command.\n');
  write('CONTRIBUTING.md', passage.replace('Principles', 'Guidance') + '## Tests\nStill test.\n');
  const stale = resolvePhilosophies(options);
  assert.equal(stale.governing.state, 'unavailable');
  assert.equal(stale.governing.head, null);
  assert.throws(() => resolvePhilosophies({ ...options, at: chosen.inputsDigest }), /Stale/);
});

test('unavailable specialist, contested replacement and mandatory gap survive narrow filters', (t) => {
  const { root, configure, write } = fixture(t);
  const options = { root, scope: 'packages/api', stage: 'design', concept: 'backend.api' };
  write('CONTRIBUTING.md', '## Tests\nExercise failure modes.\n');
  const testRule = subject('testing');
  const policy: ConceptPolicy = {
    schemaVersion: 1,
    surfaces: { repository: ['service-api'] },
    bindings: [testRule],
  };
  configure(policy);
  const warn = resolvePhilosophies(options);
  assert.equal(warn.gate.result, 'warning');
  assert.deepEqual(warn.unresolvedSources, ['architecture', 'backend.api']);
  const advice = resolvePhilosophies({
    ...options,
    candidates: [{ surface: 'browser-ui', reason: 'Possible dashboard' }],
  });
  assert.equal(advice.inputsDigest, warn.inputsDigest);
  assert.ok(!advice.obligations.includes('ui.frontend'));
  const supplement: ConceptBinding = {
    ...testRule,
    id: 'a.extra',
    scope: options.scope,
    relation: 'supplement',
    parent: testRule.id,
    source: { kind: 'local', ref: 'packages/api/README.md#contract-tests' },
  };
  const save = (entry: ConceptBinding) =>
    configure({ ...policy, mode: 'enforce', bindings: [entry, testRule] });
  save(supplement);
  assert.equal(resolvePhilosophies(options).gate.result, 'blocked');
  const section = '## Contract tests\nTest errors at the API boundary.\n';
  write('packages/api/README.md', section + section);
  assert.match(resolvePhilosophies(options).diagnostics.join(' '), /ambiguous/);
  write('packages/api/README.md', section);
  assert.equal(
    resolvePhilosophies(options).relationships.find((s) => s.id === 'testing')?.state,
    'verified',
  );
  save({ ...supplement, parent: undefined, relation: 'bind' });
  assert.equal(
    resolvePhilosophies(options).relationships.find((s) => s.id === 'testing')?.state,
    'conflicting',
  );
  const replacement: ConceptBinding = {
    ...supplement,
    relation: 'replace',
    decision: {
      ...write('choice.md', 'Select scoped equivalent suite.'),
      compatibility: 'compatible',
    },
    source: { kind: 'local', ...write('new.md', 'Check errors through live service fixture.') },
  };
  save(replacement);
  const effective = resolvePhilosophies({ ...options, concept: 'testing' });
  assert.equal(effective.subjects[0].sources[0].displaced, true);
  write('new.md', 'Unreviewed change');
  assert.equal(
    resolvePhilosophies({ ...options, concept: 'testing' }).subjects[0].state,
    'unavailable',
  );
});

// Explicitly select the maintainer's Stavel governing intent for these four synthetic review challenges.
// A reviewer supplies observations and dispositions. A resolver cannot infer them from document shape.
const proposal = [
  'Establish a rigorous and pragmatic approach to AI-assisted software engineering that preserves',
  'engineering intent, architectural integrity, maintainability and verifiable outcomes while minimizing',
  'unnecessary complexity, ceremony and operational burden.',
].join(' ');

test('independent observations preserve subject results, conflicts and required amendments', (t) => {
  const { root, write, configure } = fixture(t);
  const options = { root, stage: 'review' };
  const binding: ConceptBinding = {
    id: 'stavel.intent',
    scope: 'repository',
    relation: 'bind',
    role: 'governing',
    source: { kind: 'local', ...write('intent.md', proposal) },
    decision: write('decision.md', 'Use the Stavel proposal here.'),
  };
  const before = { exit: 0, options: ['--help'], message: 'Show hepl' };
  const after = { ...before, message: before.message.replace('hepl', 'help') };
  assert.deepEqual(after, { exit: 0, options: ['--help'], message: 'Show help' });
  let protectedReads = 0;
  function exportData(allowed: boolean, checked: boolean) {
    if (!allowed && checked) return;
    protectedReads++;
    return 'protected';
  }
  assert.equal(exportData(false, false), 'protected');
  assert.equal(protectedReads, 1);
  protectedReads = 0;
  assert.equal(exportData(false, true), undefined);
  assert.equal(protectedReads, 0);
  const payload = { marker: 'reviewed', body: 'test' };
  const deliveries = new Map<string, typeof payload>();
  function qualifiedTool(authorized: boolean, interrupted: boolean) {
    if (!authorized) return;
    deliveries.set(payload.marker, payload);
    if (interrupted) throw new Error('Lost reply');
  }
  qualifiedTool(false, false);
  assert.equal(deliveries.size, 0);
  assert.throws(() => qualifiedTool(true, true), /Lost reply/);
  qualifiedTool(true, false);
  assert.deepEqual([...deliveries.values()], [payload]);
  const copies = ['rev1', 'rev1', 'rev1'];
  assert.deepEqual(copies, ['rev1', 'rev1', 'rev1']);
  copies[0] = 'rev2';
  assert.equal(copies.filter((c) => c !== copies[0]).length, 2);
  const rows = [
    [
      'documentation',
      'Require dossier, runbook and test plan for every edit.',
      'Focused help assertion preserved exit and options. Three documents add no operational evidence.',
      'Request owner amendment before using just the defect note and assertion.',
    ],
    [
      'security.authorization',
      'Run successful export test.',
      'The revoked user still receives data. Allowed reads alone conceal one unauthorized read.',
      'Block acceptance. Require denial at use and zero protected reads.',
    ],
    [
      'tooling',
      'Require a provider client for each project.',
      'Qualified tool denied unauthorized writes and replayed the reviewed payload once after a lost reply.',
      'Prefer delegation. Ask the owner to justify duplicated credentials, retries and client maintenance.',
    ],
    [
      'verification',
      'Copy every decision into three registers.',
      'All three matched initially. Changing the canonical fixture left two stale copies.',
      'Hold acceptance. Request stable references from the rule owner.',
    ],
  ] as const;
  const policy: ConceptPolicy = {
    schemaVersion: 1,
    mode: 'enforce',
    baseline: rows.map(([id]) => id),
    bindings: [
      binding,
      subject('security', write('security.md', 'Check access controls at use.').ref),
      subject('testing', write('testing.md', 'Exercise both denial and allowed access.').ref),
      ...rows.map(([id, rule]) => subject(id, write(id + '.md', rule).ref)),
    ],
  };
  configure(policy);
  const first = resolvePhilosophies(options);
  assert.equal(first.governing.state, 'effective');
  assert.equal(first.gate.result, 'satisfied');
  policy.findings = rows.map(([id, , observation, nextAction]) => ({
    scope: 'repository',
    subject: id,
    subjectRevision: first.subjects.find((s) => s.id === id)!.revision!,
    governingRevision: first.governing.revision!,
    subjectResult: 'met',
    observation,
    nextAction,
    evidence: write(id + '.review.md', observation),
  }));
  configure(policy);
  const result = resolvePhilosophies({ ...options, concept: 'verification' });
  assert.equal(result.gate.result, 'blocked');
  assert.equal(result.governing.head, binding.id);
  assert.equal(result.alignmentFindings.length, 4);
  assert.ok(
    result.alignmentFindings.every(
      (f) => f.alignment === 'conflicting' && f.subjectResult === 'met' && !f.stale,
    ),
  );
  assert.equal(result.subjects[0].governedBy, binding.id);
  binding.source = { kind: 'local', ...write('intent.md', proposal + '\nRevised local intent.') };
  configure(policy);
  const revised = resolvePhilosophies(options);
  assert.notEqual(result.inputsDigest, revised.inputsDigest);
  assert.ok(revised.alignmentFindings.every((f) => f.stale));
});
