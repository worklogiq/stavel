import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { fixture } from '../philosophies/concept.fixture.js';
import { reviewAssessment } from './change-review-assessment.service.js';
import {
  previewChangeReview,
  type ChangeReviewInput,
  type ChangeReviewPreview,
} from './change-review.service.js';
export const charter = 'philosophy.governing',
  sibling = 'artifact.ownership';
export function reviewFixture(t: TestContext) {
  const f = fixture(t),
    { root, write, directory } = f;
  const original = process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
  delete process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
  t.after(() => {
    if (original === undefined) delete process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
    else process.env.STAVEL_CHANGE_REVIEW_AUTHORITY = original;
  });
  const topic = '.stavel-config/local/decisions.json',
    history = '.stavel-config/change-reviews.config.json';
  const set = (n: string, d: unknown) => write(n, JSON.stringify(d));
  const read = (n: string) => fs.readFileSync(path.join(root, n));
  set('.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    topics: { decisions: 'local/decisions.json', philosophies: 'philosophies.json' },
  });
  set(topic, { schemaVersion: 1, decisions: [] });
  set('.stavel-config/philosophies.json', { schemaVersion: 1, philosophies: { packs: [] } });
  set('.stavel.json', {
    product: 'stavel',
    framework_version: '0.4.0',
    format: 2,
    entrypoint: 'AGENTS.md',
    framework_path: 'docs',
    track: 'existing',
    files: {},
    alignment: { confirmed: true, instruction: 'user:accepted-setup' },
    decisions: {
      'project.name': 'Reports',
      'project.intent': 'Support secure report downloads',
      'project.owner': 'team',
      'workflow.mode': 'bootstrap',
      'documentation.taxonomy': 'default',
      'documentation.audiences': 'public-and-internal',
      'documentation.lifecycle': 'default',
      'documentation.naming.style': 'kebab-case',
      'verification.commands': 'npm test',
      'tooling.modules': 'markdown-defaults',
      'verification.testPlacement': 'profile-default',
    },
  });
  write('AGENTS.md', 'Follow the project instructions.');
  const { report, rows } = reviewAssessment({ root });
  assert.equal(report.coverage, 'complete');
  const byId = (id: string) => rows.find((x) => x.id === id)!;
  function request(
    id = charter,
    decision: ChangeReviewInput['items'][number]['decision'] = 'decline',
  ) {
    const { basis, revision } = byId(id);
    return {
      id,
      basis,
      revision,
      decision,
      ...(decision === 'adopt'
        ? { option: 'bind' }
        : decision === 'evaluate'
          ? {}
          : { reason: 'Keep the current selection' }),
    };
  }
  const input = (...items: ChangeReviewInput['items']): ChangeReviewInput => ({
    items: items.length ? items : [request()],
    authority: 'decision:42',
    scope: report.scope,
    source: report.source,
  });
  const preview = (...items: ChangeReviewInput['items']) =>
    previewChangeReview({ root, input: input(...items) });
  const store = path.join(directory, 'protected.json');
  function approve(p: ChangeReviewPreview, parents: string[] = [], revoked = false) {
    process.env.STAVEL_CHANGE_REVIEW_AUTHORITY = store;
    fs.writeFileSync(
      store,
      JSON.stringify({
        schemaVersion: 1,
        repository: root,
        parents,
        grants: p.approval
          ? [
              {
                authority: p.input.authority,
                approval: p.approval,
                expiresAt: new Date(Date.now() + 600000).toISOString(),
                result: 'approved',
                revoked,
              },
            ]
          : [],
      }),
    );
  }
  return { ...f, topic, history, input, read, set, preview, approve, request, store };
}
