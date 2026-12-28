import assert from 'node:assert/strict';
import test from 'node:test';
import { deliveryFixture } from './delivery-review.fixture.js';
import { reviewPullRequest } from './delivery-review.service.js';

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
