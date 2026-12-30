import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIssuePolicy } from './issue-policy.service.js';

test('named issue routes preserve legacy choices but do not grant executable policy', () => {
  const destination = {
    provider: 'github',
    instance: 'github.com',
    project: 'example/project',
    bindings: { 'issue.read': 'reader' },
    marker: { storage: 'body-comment', format: 'stavel-v1' },
  };
  const task = { enabled: true, destinations: ['public'] };
  const policy = { task, destinations: { public: destination } };
  validateIssuePolicy(policy);
  validateIssuePolicy({
    idea: { enabled: false },
    task: { enabled: true, provider: 'jira', project: 'DEV', template: 'docs/work.md' },
  });
  for (const invalid of [
    { ...policy, task: { ...task, provider: 'github', project: 'example/other' } },
    { ...policy, task: { ...task, destinations: ['missing'] } },
    { ...policy, task: { ...task, destinations: ['public', 'public'] } },
    { ...policy, destinations: { public: destination, Public: destination } },
    ...[
      { token: 'secret' },
      { instance: 'user:pwd@foo' },
      { project: '../elsewhere' },
      { marker: { format: 'unknown' } },
      { bindings: { 'issue.read': 'gh issue list' } },
      { bindings: { 'issue.create': './checkout' } },
      { bindings: { 'issue.delete': 'oops' } },
    ].map((change) => ({ ...policy, destinations: { public: { ...destination, ...change } } })),
  ])
    assert.throws(() => validateIssuePolicy(invalid));
});
