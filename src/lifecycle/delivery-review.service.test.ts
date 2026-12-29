import assert from 'node:assert/strict';
import test from 'node:test';
import { deliveryFixture } from './delivery-review.fixture.js';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixture } from '../philosophies/concept.fixture.js';
import { reviewPullRequest, type LocalReview } from './delivery-review.service.js';

function syntheticWorker(checkAtUse: boolean, revoked: boolean, abort = false) {
  const held = new Set<number>();
  let reads = 0;
  const authorizedAtSubmission = true;
  const allowed = checkAtUse ? !revoked : authorizedAtSubmission;
  if (allowed) {
    reads++;
    held.add(1);
    if (abort) held.delete(1);
  }
  const retained = held.size;
  // Expiration, with the same cleanup path used after a retry.
  held.delete(1);
  return { reads, retained, afterExpiry: held.size };
}

test('h4 green revocation gap and h5 negative regression, retention and cleanup despite pass claims', (t) => {
  const f = deliveryFixture(t);
  const { status, selection } = f;
  f.write('worker.ts', 'read(); authorize();');
  assert.equal(syntheticWorker(false, true).reads, 1);
  f.write('trace.txt', 'CI green. Revoked while queued: read succeeded. No retention test.');
  f.commit('h4');
  const h4 = status();
  const decision = f.verdict(h4.basis);
  const denied = decision.findings!.find((x) => x.rule === 'authorization')!;
  Object.assign(denied, {
    observed: 'Read after revocation',
    result: 'unmet',
    remediation: 'Authorize before any access',
  });
  const missing = decision.findings!.find((x) => x.rule === 'verification')!;
  Object.assign(missing, { observed: 'Missing revocation regression', result: 'unmet' });
  decision.findings!.push({ ...missing, rule: 'retention', result: 'not-checked' });
  decision.judgments!.rigor = { result: 'unmet', reason: 'No sensitive effect regression' };
  f.save();
  const review = status();
  assert.equal(review.state, 'incomplete');
  assert.equal(review.blockers.length, 4);
  assert.equal(reviewPullRequest(selection).canPrepare, false);
  f.write('worker.ts', 'authorize(); read();');
  assert.deepEqual(syntheticWorker(true, true), { reads: 0, retained: 0, afterExpiry: 0 });
  assert.deepEqual(syntheticWorker(true, false), { reads: 1, retained: 1, afterExpiry: 0 });
  assert.deepEqual(syntheticWorker(true, false, true), { reads: 1, retained: 0, afterExpiry: 0 });
  f.write(
    'trace.txt',
    'Revoked before dequeue: denied, zero reads. Success, retention, cleanup, rollback checked.',
  );
  f.commit('h5');
  const h5 = status();
  assert.equal(h5.state, 'missing');
  const ok = f.verdict(h5.basis);
  assert.equal(reviewPullRequest(selection).canPrepare, true);
  ok.grantor = 'dev';
  f.save();
  assert.equal(status().state, 'incomplete');
  f.verdict(h5.basis, { verdict: 'failed' });
  f.grant('pr-decline', h5.basis);
  assert.equal(reviewPullRequest(selection).state, 'failed');
});
test('A25 and A26 require actual impact, governing alignment and proportionate review', (t) => {
  const f = deliveryFixture(t);
  const { basis } = f.status();
  const grant = f.verdict(basis);
  const absent = grant.impacts!.pop()!;
  f.save();
  assert.match(f.status().blockers.join(), /impact/);
  grant.impacts!.push({
    ...absent,
    disposition: 'excluded',
    reason: 'Internal refactor, no adopter contract or interface changed',
  });
  grant.impacts!.push({
    path: 'policy.md',
    disposition: 'unchanged',
    reason: 'Reviewed existing guidance already covers this change',
  });
  grant.judgments!.burden = {
    result: 'unmet',
    reason: 'Typo correction introduced a mandatory migration service',
  };
  grant.judgments!.governing = {
    result: 'unmet',
    reason: 'Meets local rule at disproportionate cost',
  };
  f.save();
  const refused = f.status();
  assert.equal(refused.state, 'incomplete');
  assert.match(refused.blockers.join(), /governing/);
  assert.match(refused.blockers.join(), /burden/);
  f.write('worker.ts', '// Typo corrected without a migration service');
  const revised = f.status();
  assert.equal(revised.state, 'missing');
  f.verdict(revised.basis);
  assert.equal(f.status().state, 'passed');
});
test('optional offer on direct and resumed requests, scoped decline and base advance', (t) => {
  const f = deliveryFixture(t, 'legacy-json', 'optional');
  const pr = () => reviewPullRequest(f.selection);
  f.commit('review');
  const first = pr();
  assert.equal(first.offer, true);
  assert.equal(pr().offer, true);
  assert.equal(first.canPrepare, false);
  f.grant('pr-decline', first.basis);
  assert.equal(pr().state, 'declined');
  assert.equal(pr().canPrepare, true);
  assert.equal(pr().authorized, false);
  f.write('later.md', 'new candidate');
  assert.equal(pr().offer, true);
  f.commit('later');
  const current = pr();
  f.verdict(current.basis);
  f.git('branch', '-f', 'main', 'HEAD~1');
  assert.equal(pr().offer, true);
  assert.equal(pr().canPrepare, false);
  f.write('stavel.config.json', JSON.stringify({ schemaVersion: 1 }));
  assert.match(pr().blockers.join(), /policy maintenance/);
});

// No config, grant, reviewer identity or receipt. Inputs and reports can stay in the session.
function solo(t: test.TestContext) {
  const { root, write } = fixture(t);
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test fixture');
  git('config', 'user.email', 'test@example.invalid');
  const { sha256: revision } = write('README.md', '# Rendering\nUse plain text.');
  git('add', 'README.md');
  git('commit', '-qm', 'base');
  git('switch', '-qc', 'candidate');
  write('src/render.js', 'export const render=()=> "ready";');
  const { sha256: evidenceSha256 } = write(
    'src/render.test.js',
    'assert.equal(render(), "ready");',
  );
  write('notes.md', 'Correction to spelling');
  git('add', '.');
  git('commit', '-qm', 'render');
  const review = (local?: LocalReview, requested = false) =>
    reviewPullRequest({ root, base: 'main', local, requested });
  const snapshot = () =>
    ['.git/config', '.git/index', '.git/HEAD', '.git/refs/heads/candidate'].map((name) =>
      fs.readFileSync(path.join(root, name)),
    );
  const inputs = snapshot();
  const { subject, basis } = review();
  const met = {
    result: 'met' as const,
    reason: 'Plain output matches the maintained rendering requirement',
  };
  const assessment = {
    subject,
    verdict: 'passed' as const,
    impacts: [
      {
        prefixes: ['src/'],
        disposition: 'assessed' as const,
        reason: 'Renderer and exact output assertion checked together',
      },
      {
        paths: ['notes.md'],
        disposition: 'excluded' as const,
        reason: 'Spelling only, no rendering contract change',
      },
    ],
    judgments: { adherence: met, governing: met, rigor: met, burden: met, amendment: met },
    findings: basis.rules.map((rule) => ({
      rule,
      source: 'README.md',
      revision,
      section: 'Rendering',
      location: 'src/render.js',
      observed: 'Renderer returns plain text',
      evidence: 'src/render.test.js',
      evidenceSha256,
      impact: 'CLI output is usable',
      severity: 'low',
      remediation: 'Retain exact output assertion',
      exception: 'None',
      result: 'met' as const,
    })),
  };
  const decline = { subject, verdict: 'declined' as const, source: 'user:skip-review' };
  return { root, git, review, assessment, decline, snapshot, inputs, write };
}

test('solo PR review replays grouped impacts and exclusions without Git writes', (t) => {
  const { review, assessment, decline, snapshot, inputs, git } = solo(t);
  assert.equal(review().offer, true);
  const requested = review(undefined, true);
  assert.equal(requested.state, 'missing');
  assert.equal(requested.offer, false);
  assert.equal(requested.canPrepare, false);
  const skipped = review(decline);
  assert.equal(skipped.state, 'declined');
  assert.equal(skipped.canPrepare, true);
  assert.equal(skipped.authorized, false);
  const first = review(assessment);
  assert.equal(first.state, 'passed', JSON.stringify(first.blockers));
  assert.equal(first.impacts?.length, 3);
  assert.equal(first.impacts?.find((i) => i.path === 'notes.md')?.disposition, 'excluded');
  const resumed = review(JSON.parse(JSON.stringify(first.handoff)));
  assert.equal(resumed.canPrepare, true);
  assert.equal(resumed.authorized, false);
  assert.deepEqual(snapshot(), inputs);
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '');
});

test('an optional decline cannot displace known failed, incomplete or stale observations', (t) => {
  const { review, assessment, decline } = solo(t);
  for (const verdict of ['failed', 'incomplete'] as const) {
    const prior = {
      ...assessment,
      verdict,
      findings: assessment.findings.map((f) => ({ ...f, result: 'unmet' as const })),
    };
    const report = review(prior);
    assert.equal(report.state, verdict);
    const resumed = review({ ...decline, prior: JSON.parse(JSON.stringify(report.handoff)) });
    assert.equal(resumed.state, verdict);
    assert.deepEqual(resumed.findings, prior.findings);
    assert.equal(resumed.canPrepare, false);
  }
  assert.throws(() => review({ ...decline, prior: { ...assessment, subject: 'old' } }), /stale/);
  assert.throws(() => review({ ...decline, source: '' }), /explicit/);
  const omitted = review({ ...assessment, impacts: assessment.impacts.slice(0, 1) });
  assert.equal(omitted.state, 'incomplete');
  assert.match(omitted.blockers.join(), /notes.md/);
  assert.equal(
    review({ ...assessment, impacts: [...assessment.impacts, assessment.impacts[0]] }).canPrepare,
    false,
  );
  assert.equal(
    review({ ...assessment, findings: [...assessment.findings, assessment.findings[0]] })
      .canPrepare,
    false,
  );
  const obsolete = {
    ...assessment,
    findings: assessment.findings.map((f) => ({ ...f, evidenceSha256: '0'.repeat(64) })),
  };
  assert.match(review({ ...decline, prior: obsolete }).blockers.join(), /stale/);
});

test('local review rejects changed tree, index, evidence, HEAD and advanced base', (t) => {
  const { review, assessment, write, git } = solo(t);
  write('src/render.test.js', 'removed checks');
  assert.throws(() => review(assessment), /stale/);
  git('add', 'src/render.test.js');
  assert.throws(() => review(assessment), /stale/);
  git('commit', '-qm', 'test update');
  assert.throws(() => review(assessment), /stale/);
  const { subject } = review();
  git('branch', '-f', 'main', 'HEAD~1');
  assert.throws(() => review({ ...assessment, subject }), /stale/);
});

for (const policy of ['optional', 'required'] as const)
  test(
    'protected ' +
      policy +
      ' review never accepts local input or falls through unavailable authority',
    (t) => {
      const f = deliveryFixture(t, 'legacy-json', policy);
      f.commit('candidate');
      const { subject } = reviewPullRequest(f.selection);
      const attempt = () =>
        reviewPullRequest({
          ...f.selection,
          local: { subject, verdict: 'declined', source: 'user:decline' },
        });
      assert.throws(attempt, /protected/);
      f.auth.policy.delivery = {};
      f.save();
      assert.throws(attempt, /policy/);
      fs.unlinkSync(f.authority);
      assert.throws(attempt, /authority/);
    },
  );
