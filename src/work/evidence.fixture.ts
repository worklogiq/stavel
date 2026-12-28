import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { digest, jsonText, targetRoot } from '../filesystem/filesystem.service.js';
import { discoveryFixture } from './query.fixture.js';
import { queryWork } from './query.service.js';
import { planWorkUpdate } from './update.service.js';
import { applyWorkPlan } from './application.service.js';
import { captureTask } from '../task/capture.service.js';

export function evidenceFixture(t: TestContext, backend: 'legacy-json' | 'markdown') {
  const f = discoveryFixture(t, backend);
  const { work, root, write } = f;
  const { issue, grants, candidate, install } = protectedProof(t, root, write, 'cli');
  const row = (itemId: string) => queryWork(work, { itemId }).items[0]!;
  const plan = (itemId: string, changes: Record<string, unknown>, source?: string) =>
    planWorkUpdate(work, {
      itemId,
      capabilityId: 'cli',
      source: 'review:triage',
      reason: 'Investigate reported mismatch',
      changes,
      ...(source
        ? {
            closureEvidence: [
              path.posix.relative(path.posix.dirname(row(itemId).sourceFile), source),
            ],
          }
        : {}),
    });
  const amend = (id: string, changes: Record<string, unknown>, source?: string) =>
    applyWorkPlan(plan(id, changes, source));
  const task = (id: string, acceptance: string[]) =>
    captureTask({
      root,
      ownerId: 'cli',
      text: 'Export ' + id,
      requestId: id,
      outcome: 'Preserve header',
      acceptance,
    }).id!;
  return { ...f, row, task, plan, issue, amend, install, grants, candidate };
}

function protectedProof(
  t: TestContext,
  root: string,
  write: (file: string, text: string) => void,
  owner: string,
) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-evidence-'));
  const before = process.env.STAVEL_REVIEW_AUTHORITY;
  const authority = path.join(directory, 'authority.json');
  process.env.STAVEL_REVIEW_AUTHORITY = authority;
  t.after(() => {
    if (before === undefined) delete process.env.STAVEL_REVIEW_AUTHORITY;
    else process.env.STAVEL_REVIEW_AUTHORITY = before;
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const controls = { 'control.ts': digest('protected') };
  write('control.ts', 'protected');
  const policy = {
    version: 1,
    repository: targetRoot(root),
    controls,
    grantors: ['qa'],
    design: 'required-for-substantial',
    allowTaskException: false,
  };
  const grants: Record<string, unknown>[] = [];
  const install = () => fs.writeFileSync(authority, jsonText({ policy, grants }));
  install();
  write('src/output.ts', 'merged');
  write('lock.json', '{}');
  const candidate = { 'src/output.ts': digest('merged'), 'lock.json': digest('{}') };
  const issue = (
    itemId: string,
    kind: string,
    revision: string,
    extra: Record<string, unknown> = {},
  ) => {
    const source = 'proof/run-' + (grants.length + 1) + '.json';
    const document = jsonText({
      schemaVersion: 1,
      itemId,
      kind,
      revision,
      capabilityId: owner,
      environment: 'Windows 11',
      version: 'v2',
      expected: 'CSV header',
      reproduction: 'Export empty table',
      result: 'passed',
      verifier: 'qa',
      implementers: ['dev'],
      candidate,
      scope: 'Export tests',
      base: 'abc',
      head: 'def',
      ...extra,
    });
    write(source, document);
    const sha256 = digest(document);
    grants.push({
      id: source,
      source,
      sha256,
      rule: 'work-verification',
      stage: 'REVIEW',
      owner,
      workId: itemId,
      kind,
      subject: revision,
      policy: digest(jsonText(policy)),
      grantor: 'qa',
      from: '2025-01-01T00:00:00Z',
      until: '2099-01-01T00:00:00Z',
      revoked: false,
    });
    install();
    return { source, sha256 };
  };
  return { issue, grants, candidate, install };
}
