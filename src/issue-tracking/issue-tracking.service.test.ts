import {
  Refused,
  digest,
  jsonText,
  fileBytes,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import type { CreateTrackedIssueOptions } from './issue-tracking.types.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import {
  createTrackedIssue,
  planExternalReferences,
  planIssueReceiptReconciliation,
  prepareIssueDraft,
  validateExternalReferences,
} from './issue-tracking.service.js';
import type { IssueDraft } from './issue-tracking.types.js';

function fixture(t: any) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-tracking-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
const issue = { provider: 'github', id: '42', url: 'https://github.com/example/project/issues/42' };
const draft: IssueDraft = {
  state: 'ready',
  workflow: 'task',
  provider: 'github',
  project: 'example/project',
  title: 'Fix scan',
  body: 'Retain tracked files',
  requestId: 'one',
};

// Simulate the former transport when building legacy complete and interrupted receipts.
async function historicalReceiptFixture(options: CreateTrackedIssueOptions) {
  const root = targetRoot(options.root);
  if (options.authorization.confirmed !== true || !options.authorization.source?.trim())
    throw new Refused('external creation requires explicit scoped authorization');
  if (options.draft.state !== 'ready') throw new Refused('external issue draft is not ready');
  const identity = digest(
    jsonText({
      workflow: options.draft.workflow,
      provider: options.draft.provider,
      project: options.draft.project,
      requestId: options.draft.requestId,
    }),
  );
  const name = `.stavel/issues/${identity}.json`;
  const fingerprint = digest(jsonText(options.draft));
  const existing = fileBytes(root, name);
  if (existing) {
    let receipt;
    try {
      receipt = JSON.parse(existing.toString('utf8'));
    } catch {
      throw new Refused('issue receipt is invalid; reconcile it before retry');
    }
    if (receipt.fingerprint !== fingerprint)
      throw new Refused('issue request ID conflicts with its recorded draft');
    if (receipt.state !== 'complete')
      throw new Refused(
        'issue creation outcome is uncertain; reconcile provider evidence ' +
          'instead of retrying creation',
      );
    return validateExternalReferences([receipt.reference])[0];
  }
  const write = (receipt: unknown, expected: string | null) =>
    applyPlan(
      mutationPlan({
        root,
        inputs: { [name]: expected },
        alignment: { confirmed: true, instruction: options.authorization.source },
        changes: [
          {
            path: name,
            content: jsonText(receipt),
            reason:
              'Record explicitly authorized external issue outcome without replaying uncertain requests',
          },
        ],
      }),
    );
  const pending = { schemaVersion: 1, state: 'pending', fingerprint };
  write(pending, null);
  const reference = validateExternalReferences([await options.create(options.draft)])[0];
  if (reference.provider !== options.draft.provider)
    throw new Refused(
      'provider response identity differs; pending receipt retained for reconciliation',
    );
  write({ schemaVersion: 1, state: 'complete', fingerprint, reference }, digest(jsonText(pending)));
  return reference;
}

test('tracking distinguishes unanswered, disabled and incomplete destination without effects', (t) => {
  const root = fixture(t);
  const options = {
    root,
    workflow: 'idea' as const,
    title: 'Thought',
    text: 'Original text',
    requestId: 'one',
    config: { schemaVersion: 1 },
  };
  assert.equal(prepareIssueDraft(options).state, 'input-required');
  assert.equal(
    prepareIssueDraft({
      ...options,
      config: { schemaVersion: 1, workflow: { issueTracking: { idea: { enabled: false } } } },
    }).state,
    'disabled',
  );
  assert.equal(
    prepareIssueDraft({
      ...options,
      config: { schemaVersion: 1, workflow: { issueTracking: { idea: { enabled: true } } } },
    }).state,
    'input-required',
  );
  assert.deepEqual(fs.readdirSync(root), []);
});

test('custom issue templates are read and preserved; unresolved fields refuse', (t) => {
  const root = fixture(t);
  fs.writeFileSync(
    path.join(root, 'issue.template.md'),
    'Custom {{TITLE}}\n{{TEXT}}\n{{REQUEST_ID}}',
  );
  const config = {
    schemaVersion: 1,
    workflow: {
      issueTracking: {
        task: { enabled: true, provider: 'jira', project: 'APP', template: 'issue.template.md' },
      },
    },
  };
  const result = prepareIssueDraft({
    root,
    workflow: 'task',
    title: 'Fix',
    text: 'Original',
    requestId: 'two',
    config,
  });
  assert.equal(result.state, 'ready');
  if (result.state === 'ready') assert.equal(result.body, 'Custom Fix\nOriginal\ntwo');
  assert.equal(
    fs.readFileSync(path.join(root, 'issue.template.md'), 'utf8'),
    'Custom {{TITLE}}\n{{TEXT}}\n{{REQUEST_ID}}',
  );
  fs.writeFileSync(path.join(root, 'issue.template.md'), '{{UNKNOWN}}');
  assert.throws(
    () =>
      prepareIssueDraft({
        root,
        workflow: 'task',
        title: 'Fix',
        text: 'Original',
        requestId: 'two',
        config,
      }),
    /unresolved/,
  );
});

test('installed default issue templates honor adopter edits and relocated naming', (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'manual/templates/execution'), { recursive: true });
  const filename = path.join(root, 'manual/templates/execution/task_issue.template.md');
  fs.writeFileSync(filename, 'Adopter: {{TITLE}}\n{{TEXT}}\n');
  const config = {
    schemaVersion: 1,
    documentation: {
      roots: ['manual'],
      naming: { shape: 'typed' as const, identifierCase: 'snake' as const },
    },
    workflow: {
      issueTracking: { task: { enabled: true, provider: 'github', project: 'owner/project' } },
    },
  };
  const result = prepareIssueDraft({
    root,
    workflow: 'task',
    title: 'Keep edits',
    text: 'Original',
    requestId: 'default-edits',
    config,
  });
  assert.equal(result.state, 'ready');
  if (result.state === 'ready') assert.equal(result.body, 'Adopter: Keep edits\nOriginal\n');
  assert.equal(fs.readFileSync(filename, 'utf8'), 'Adopter: {{TITLE}}\n{{TEXT}}\n');
});

test('explicit transport boundary deduplicates completed requests and refuses uncertain retries', async (t) => {
  const root = fixture(t);
  let calls = 0;
  const create = async () => {
    calls++;
    return issue;
  };
  const options = {
    root,
    draft,
    authorization: { confirmed: true, source: 'user:test:external-create' },
    create,
  };
  await assert.rejects(createTrackedIssue(options), /protected writer/);
  assert.equal(calls, 0);
  assert.deepEqual(await historicalReceiptFixture(options), issue);
  assert.deepEqual(await createTrackedIssue(options), issue);
  assert.equal(calls, 1);
  await assert.rejects(
    createTrackedIssue({ ...options, draft: { ...draft, title: 'Changed' } }),
    /conflicts/,
  );
  await assert.rejects(
    createTrackedIssue({ ...options, authorization: { confirmed: false, source: '' } }),
    /authorization/,
  );
  const uncertain = {
    ...options,
    draft: { ...draft, requestId: 'uncertain' },
    create: async () => {
      calls++;
      throw new Error('connection lost');
    },
  };
  await assert.rejects(historicalReceiptFixture(uncertain), /connection lost/);
  await assert.rejects(createTrackedIssue(uncertain), /uncertain/);
  assert.equal(calls, 2);
});

test('metadata reference plan preserves local tracker/body and refuses stale or unsafe amendments', (t) => {
  const root = fixture(t),
    name = 'work.recon.md';
  const before =
    '# Work\n\n<!-- mdcomposer:meta\ntitle: Work\nkind: recon\nstate: draft\ntracker: local.execution-plan.md\ncustom: preserve\n-->\n\nOriginal body.\n';
  fs.writeFileSync(path.join(root, name), before);
  const options = { root, path: name, references: [issue], source: 'user:test:references' };
  const plan = planExternalReferences(options);
  assert.equal(fs.readFileSync(path.join(root, name), 'utf8'), before);
  applyPlan(plan);
  const after = fs.readFileSync(path.join(root, name), 'utf8');
  assert(after.includes('tracker: local.execution-plan.md\ncustom: preserve'));
  assert(after.endsWith('\nOriginal body.\n'));
  assert(after.includes('externalIssues: [{"provider":"github"'));
  assert.throws(() => planExternalReferences({ ...options, field: 'tracker' }), /distinct/);
  assert.throws(
    () => validateExternalReferences([{ ...issue, url: 'javascript:alert(1)' }]),
    /HTTP/,
  );
  assert.throws(() => validateExternalReferences([issue, issue]), /duplicate/);
  const stale = planExternalReferences({ ...options, references: [] });
  fs.appendFileSync(path.join(root, name), 'new');
  assert.throws(() => applyPlan(stale), /changed|stale|hash/);
});

test('pending requests refuse concurrent replay and reconcile only from supplied evidence', async (t) => {
  const root = fixture(t);
  let finish!: (value: typeof issue) => void;
  let calls = 0;
  const create = () => {
    calls++;
    return new Promise<typeof issue>((resolve) => {
      finish = resolve;
    });
  };
  const options = {
    root,
    draft,
    authorization: { confirmed: true, source: 'user:test:create' },
    create,
  };
  const first = historicalReceiptFixture(options);
  await assert.rejects(createTrackedIssue(options), /uncertain/);
  assert.equal(calls, 1);
  finish(issue);
  await first;
  const uncertain = { ...draft, requestId: 'connection-failure' };
  await assert.rejects(
    historicalReceiptFixture({
      ...options,
      draft: uncertain,
      create: async () => {
        throw new Error('lost response');
      },
    }),
    /lost response/,
  );
  const plan = planIssueReceiptReconciliation({
    root,
    draft: uncertain,
    reference: issue,
    source: 'user:test:provider-observed-42',
  });
  applyPlan(plan);
  assert.deepEqual(await createTrackedIssue({ ...options, draft: uncertain }), issue);
  assert.equal(calls, 1);
  assert.throws(
    () =>
      planIssueReceiptReconciliation({
        root,
        draft: uncertain,
        reference: issue,
        source: 'user:test:already-complete',
      }),
    /exact pending/,
  );
});

test('reference amendment replaces complete multiline fields and refuses ambiguous blocks', (t) => {
  const root = fixture(t),
    name = 'multiline.recon.md';
  const before =
    '<!-- mdcomposer:meta\ntitle: Existing\nexternalIssues:\n  - provider: old\n    id: old\n    url: https://example.com/old\ncustom: untouched\n-->\n\nBody remains.\n';
  fs.writeFileSync(path.join(root, name), before);
  const options = { root, path: name, references: [issue], source: 'user:test:replace-links' };
  applyPlan(planExternalReferences(options));
  const after = fs.readFileSync(path.join(root, name), 'utf8');
  assert(!after.includes('provider: old'));
  assert(after.includes('custom: untouched\n-->\n\nBody remains.\n'));
  fs.writeFileSync(
    path.join(root, name),
    before.replace('custom: untouched', 'externalIssues: []'),
  );
  assert.throws(() => planExternalReferences(options), /duplicate/);
  fs.writeFileSync(path.join(root, name), before + '<!-- mdcomposer:meta\nstate: draft\n-->');
  assert.throws(() => planExternalReferences(options), /exactly one/);
});
