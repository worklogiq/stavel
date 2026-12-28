import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { execFileSync } from 'node:child_process';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { evidenceFixture } from '../work/evidence.fixture.js';
import { reviewDelivery, type ReviewBasis } from './delivery-review.service.js';
import {
  reviewHash,
  type DeliveryGrant,
  type DeliveryPolicy,
} from './delivery-authority.service.js';

export function deliveryFixture(
  t: TestContext,
  b: 'markdown' | 'legacy-json' = 'legacy-json',
  pr: DeliveryPolicy['pr'] = 'required',
) {
  const f = evidenceFixture(t, b);
  const { write } = f;
  const root = fs.realpathSync.native(f.root);
  const id = f.capture('close').id!;
  const authority = process.env.STAVEL_REVIEW_AUTHORITY!;
  const prior = process.env.STAVEL_REVIEW_REQUESTER;
  process.env.STAVEL_REVIEW_REQUESTER = 'owner';
  t.after(() => {
    if (prior === undefined) delete process.env.STAVEL_REVIEW_REQUESTER;
    else process.env.STAVEL_REVIEW_REQUESTER = prior;
  });
  const auth = JSON.parse(fs.readFileSync(authority, 'utf8'));
  const delivery: DeliveryPolicy = {
    pr,
    close: 'required',
    base: 'main',
    implementers: ['dev'],
    receipts: ['ticket'],
    rules: ['authorization'],
  };
  auth.policy.delivery = delivery;
  auth.policy.grantors = ['qa', 'dev', 'owner'];
  const evidence = { source: 'proof/observation.md' };
  write(evidence.source, 'Observed denial before reading.');
  const policy = reviewHash(auth.policy);
  const grants: DeliveryGrant[] = [];
  const save = () =>
    fs.writeFileSync(
      authority,
      jsonText({
        policy: auth.policy,
        grants: [...f.grants.map((g) => ({ ...g, policy })), ...grants],
      }),
    );
  save();
  f.amend(id, { status: 'active' });
  const update = {
    itemId: id,
    capabilityId: 'cli',
    changes: { status: 'completed', implementationStatus: 'complete', phase: 'closed' },
    closureEvidence: [
      path.posix.relative(path.posix.dirname(f.row(id).sourceFile), evidence.source),
    ],
  };
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true }).trim();
  const commit = (label: string) => {
    git('add', '--all');
    git(
      '-c',
      'user.name=fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '-qm',
      label,
    );
  };
  write('.gitignore', '.stavel/runtime/\n');
  write(
    'policy.md',
    '# Access\n\n## Worker execution\nDeny before reading, check retention and cleanup.\n',
  );
  git('init', '-q', '-b', 'main');
  commit('baseline');
  git('switch', '-q', '-c', 'candidate');
  const selection = { root, base: 'main' };
  const grant = (
    rule: DeliveryGrant['rule'],
    basis: ReviewBasis,
    extra: Partial<DeliveryGrant> = {},
  ) => {
    const subject = reviewHash(basis);
    const prior = grants
      .filter((g) => g.subject === subject && g.rule === rule && g.receipt === extra.receipt)
      .at(-1);
    const g: DeliveryGrant = {
      rule,
      subject,
      grantor: rule === 'delivery-review' ? 'qa' : 'owner',
      policy,
      stage: rule === 'delivery-review' ? 'REVIEW' : rule === 'pr-decline' ? 'PR' : 'CLOSE',
      source: 'host:decision',
      from: '2025-01-01T00:00:00Z',
      until: '2099-01-01T00:00:00Z',
      revoked: false,
      id: 'decision-' + grants.length,
      supersedes: prior?.id,
      ...extra,
    };
    grants.push(g);
    save();
    return g;
  };
  const verdict = (basis: ReviewBasis, extra: Partial<DeliveryGrant> = {}) => {
    const met = {
      result: 'met' as const,
      reason: 'Reviewed the authorization regression and bounded local scope',
    };
    return grant('delivery-review', basis, {
      verdict: 'passed',
      judgments: { adherence: met, governing: met, rigor: met, burden: met, amendment: met },
      impacts: basis.paths.map((path) => ({
        path,
        disposition: 'assessed',
        reason: 'Included in the observed candidate',
      })),
      findings: basis.rules.map((rule) => ({
        rule,
        source: 'policy.md',
        revision: digest(f.read('policy.md')),
        section: 'Worker execution',
        location: 'worker.ts',
        observed: 'Denied before reading, verified expiration and rollback',
        evidence: 'trace.txt',
        evidenceSha256: digest(f.read('trace.txt')),
        impact: 'Permission enforced',
        severity: 'high',
        remediation: 'Regression retained',
        exception: 'No waiver',
        result: 'met',
      })),
      ...extra,
    });
  };
  write('worker.ts', 'authorize(); read();');
  write(
    'trace.txt',
    'Revoked: zero reads. Authorized: one read. Retention, cleanup and rollback passed.',
  );
  const status = () => reviewDelivery(selection);
  return {
    ...f,
    workGrants: f.grants,
    root,
    selection,
    update,
    commit,
    git,
    id,
    save,
    grants,
    grant,
    verdict,
    status,
    auth,
    authority,
  };
}
