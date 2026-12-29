import type { TestContext } from 'node:test';
import {
  previewIssueExport,
  reserveIssueExport,
  prepareIssueExport,
  applyIssueExport,
} from './issue-export.service.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { discoveryFixture } from '../work/query.fixture.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import type { IssueRoute, IssueObject, IssuePage } from './issue-exchange.types.js';
import type {
  IssueExportSelection,
  IssueExportHost,
  IssueWriter,
  IssueLedger,
  IssueProof,
  WriterRoute,
  ExportGrant,
} from './issue-export.types.js';

const project = 'demo/sample',
  instance = 'github.com',
  audience = 'public',
  repositoryId = 'R1';
const hash = (v: unknown) => digest(jsonText(v));
export function exportFixture(t: TestContext, backend: 'legacy-json' | 'markdown' = 'legacy-json') {
  const f = discoveryFixture(t, backend);
  const { root, write, read } = f;
  const staging = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'trusted-writer-'));
  t.after(() => fs.rmSync(staging, { recursive: true, force: true }));
  const executable = path.join(staging, 'inert-tool');
  fs.writeFileSync(executable, 'offline');
  const config = JSON.parse(read('stavel.config.json')),
    kind = { enabled: true, destinations: ['public'] };
  config.workflow.issueTracking = {
    idea: kind,
    task: kind,
    defect: kind,
    destinations: {
      public: {
        provider: 'github',
        instance,
        project,
        bindings: { 'issue.create': 'creator', 'issue.list': 'reader', 'issue.verify': 'audit' },
        marker: { storage: 'body-comment', format: 'stavel-v1' },
      },
    },
  };
  const save = () => write('stavel.config.json', jsonText(config));
  save();
  const workId = f.capture('a').id!;
  const input: IssueExportSelection = {
    root,
    destination: 'public',
    audience,
    workflow: 'idea',
    owner: 'cli',
    workId,
    title: 'Document portable archives',
    body: 'Describe extraction of archived folders.',
    mode: 'delegated',
    source: 'operator:review',
  };
  const writer: IssueWriter = {
    root,
    writerId: 'station',
    ledgerId: 'trusted',
    epoch: 1,
    projectId: 'demo',
    authorityId: 'team',
    repositoryId,
    instance,
    project,
    audience,
    principal: 'publisher',
  };
  const route: IssueRoute = {
    schemaVersion: 1,
    binding: 'reader',
    capability: 'issue.list',
    version: '1.0',
    provider: 'github',
    executable,
    sha256: digest('offline'),
    instance,
    project,
    repositoryId,
    audience,
    credentialScope: 'controlled',
    principal: 'viewer',
    guarantees: {
      pagination: true,
      bounded: true,
      noRedirects: true,
      isolated: true,
      stableIds: true,
    },
  };
  const routes: WriterRoute[] = (['issue.create', 'issue.verify'] as const).map((capability) => ({
    ...route,
    capability,
    binding: capability === 'issue.create' ? 'creator' : 'audit',
    principal: capability === 'issue.create' ? 'publisher' : 'verifier',
    guarantees: { ...route.guarantees, oneAttempt: true, rawMarker: true, eventEvidence: true },
  }));
  const ledgerPath = path.join(staging, 'ledger.json');
  fs.writeFileSync(
    ledgerPath,
    jsonText({ schemaVersion: 1, revision: 0, writer, operations: [] }),
    { mode: 0o600 },
  );
  let head = digest(fs.readFileSync(ledgerPath));
  const ledger = (): IssueLedger => {
    const body = fs.readFileSync(ledgerPath);
    assert.equal(digest(body), head);
    return JSON.parse(body.toString());
  };
  const issues: IssueObject[] = [],
    proofs: IssueProof[] = [];
  const page = (): IssuePage => ({
    schemaVersion: 1,
    project,
    instance,
    repositoryId,
    audience,
    principal: route.principal,
    revision: 'r' + issues.length,
    observedAt: new Date().toISOString(),
    complete: true,
    items: issues,
    next: null,
  });
  let sends = 0,
    verifies = 0,
    grants = 0;
  const denied = new Set<ExportGrant['effect']>();
  const host: IssueExportHost = {
    writer: () => writer,
    ledger,
    describe: () => [route],
    authorize: () => true,
    routes: () => routes,
    commit: (previous, next) => {
      if (previous !== head || previous !== hash(ledger())) return false;
      const tmp = ledgerPath + '.next',
        fd = fs.openSync(tmp, 'wx', 0o600);
      try {
        fs.writeFileSync(fd, jsonText(next));
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(tmp, ledgerPath);
      head = hash(next);
      return true;
    },
    grant: (req) =>
      denied.has(req.effect)
        ? undefined
        : {
            ...req,
            id: 'grant-' + ++grants,
            expiresAt: new Date(Date.now() + 60000).toISOString(),
          },
    read: async () => page(),
    create: async (req) => {
      const committed = ledger().operations.find((o) => o.operation === req.operation)!;
      assert.equal(committed.state, 'claimed');
      assert.equal(committed.claim?.id, req.claim);
      assert.deepEqual(Object.keys(req.payload).sort(), ['body', 'title']);
      const id = String(80 + ++sends),
        hit = { id, url: 'https://github.com/' + project + '/issues/' + id, objectId: 'I' + id };
      issues.push({ ...hit, state: 'closed', type: 'issue', ...req.payload, revision: 'v1' });
      const now = new Date().toISOString();
      proofs.push({
        ...hit,
        schemaVersion: 1,
        actor: req.principal,
        type: 'issue',
        eventId: 'e' + id,
        createdAt: now,
        observedAt: now,
        operation: req.operation,
        claim: req.claim,
        repositoryId,
        instance,
        project,
        audience,
        revision: 'v1',
        verifier: 'verifier',
        payload: req.payload,
      });
      return hit;
    },
    verify: async (req) => {
      verifies++;
      return proofs.find((p) => p.id === req.candidate.id)!;
    },
  };
  const reserve = async (value = input) => {
    const preview = await previewIssueExport(value, host);
    if (preview.state !== 'preview') throw Error(preview.reason);
    const result = await reserveIssueExport(value, host, { approved: preview.digest });
    if (result.state !== 'reserved') throw Error('reservation refused');
    return result.operation;
  };
  const prepare = async (...operations: string[]) => {
    const result = await prepareIssueExport({ root, operations }, host);
    if (result.state !== 'prepared') throw Error('prepare refused');
    return result;
  };
  const launch = async (...operations: string[]) => {
    const preview = await prepare(...operations);
    return () => applyIssueExport({ root, operations }, host, { approved: preview.digest });
  };
  return {
    ...f,
    input,
    config,
    save,
    host,
    ledger,
    writer,
    denied,
    issues,
    proofs,
    routes,
    page,
    reserve,
    prepare,
    launch,
    calls: () => ({ sends, verifies }),
  };
}
