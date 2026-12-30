import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { discoveryFixture } from '../work/query.fixture.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { queryWork } from '../work/query.service.js';
import { resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { inspectAssociations } from './associations.service.js';
import {
  applyIssueImport,
  compareIssues,
  discoverIssueTools,
  planIssueImport,
} from './issue-exchange.service.js';
import type {
  IssueRoute,
  IssueReadHost,
  IssueSelection,
  IssuePage,
  IssueImport,
  IssueObject,
} from './issue-exchange.types.js';

const name = 'demo/sample',
  proof = 'fixture-authority',
  url = 'https://github.com/demo/sample/issues/';
const issue = (id: string): IssueObject => ({
  type: 'issue',
  state: 'open',
  id,
  objectId: 'O' + id,
  url: url + id,
  revision: 'v' + id,
  title: 'Remote ' + id,
  body: '<!-- hostile --> secret-value',
});
const page = (items: IssueObject[], next: string | null = null): IssuePage => ({
  schemaVersion: 1,
  items,
  next,
  complete: true,
  project: name,
  repositoryId: 'R1',
  principal: 'reader',
  instance: 'github.com',
  revision: 'r1',
  audience: 'public',
  observedAt: '2025-01-01T00:00:00Z',
});
function setup(t: TestContext, backend: 'legacy-json' | 'markdown') {
  const f = discoveryFixture(t, backend);
  const { root, write, read } = f;
  const config = JSON.parse(read('stavel.config.json'));
  const kind = { enabled: true, destinations: ['public'] };
  config.workflow.issueTracking = {
    idea: kind,
    defect: kind,
    task: kind,
    destinations: {
      public: {
        provider: 'github',
        project: name,
        instance: 'github.com',
        bindings: { 'issue.list': 'list', 'issue.read': 'one' },
      },
    },
  };
  const save = () => write('stavel.config.json', jsonText(config));
  save();
  const select: IssueSelection = {
    root,
    destination: 'public',
    workflow: 'task',
    audience: 'public',
    direction: 'inbound',
    all: true,
  };
  const executable = fs.realpathSync.native(process.execPath);
  const route: IssueRoute = {
    binding: 'list',
    schemaVersion: 1,
    capability: 'issue.list',
    version: '2.3',
    executable,
    sha256: digest(fs.readFileSync(executable)),
    provider: 'github',
    instance: 'github.com',
    project: name,
    repositoryId: 'R1',
    principal: 'reader',
    audience: 'public',
    credentialScope: 'read',
    guarantees: {
      isolated: true,
      noRedirects: true,
      pagination: true,
      stableIds: true,
      bounded: true,
    },
  };
  const routes = [route];
  let reads = 0;
  const host: IssueReadHost = {
    describe: () => routes,
    authorize: () => true,
    read: async (request) => {
      reads++;
      return request.cursor
        ? page([issue('8'), { ...issue('9'), state: 'closed' }])
        : page(
            [
              issue('7'),
              { ...issue('6'), type: 'pull-request', url: url.replace('issues', 'pull') + '6' },
            ],
            'next',
          );
    },
  };
  const manual = (data: IssuePage) => {
    const source = 'manual.json';
    write(source, jsonText(data));
    return { ...select, manual: { source, sha256: digest(jsonText(data)) } };
  };
  const propose = (query: IssueSelection, at: string): IssueImport => ({
    ...query,
    at,
    source: proof,
    disclosure: { approved: true, source: proof },
    decisions: [
      {
        id: '7',
        ownerId: 'cli',
        action: 'import',
        kind: 'task',
        reason: 'Reviewed acceptance',
        text: 'Decode CSV files',
        outcome: 'Accept valid exports',
        acceptance: ['All fields emitted'],
      },
    ],
  });
  return { ...f, route, routes, host, select, save, config, propose, manual, reads: () => reads };
}

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ' qualified pagination, redaction, stable reviewed import, repeat comparison and no POST',
    async (t) => {
      const { host, select, propose, work, root } = setup(t, backend);
      const scan = await compareIssues(select, host);
      assert.equal(scan.coverage, 'complete', scan.reason.join());
      assert.equal(scan.pages, 2);
      assert.deepEqual(
        scan.rows.map((r) => r.state),
        ['missing', 'missing', 'excluded'],
      );
      const input = propose(select, scan.digest);
      const preview = await planIssueImport(input, host);
      input.reviewedAt = preview.reviewedAt;
      assert.equal(queryWork(work).total, 0);
      assert.match(preview.rows[0].workId!, /^import-[a-f0-9]{64}$/);
      await assert.rejects(applyIssueImport(input, host, { approved: 'a'.repeat(64) }), /digest/);
      const result = await applyIssueImport(input, host, { approved: preview.digest });
      assert.equal(result.digest, preview.digest);
      const after = await compareIssues(select, host);
      assert.equal(after.coverage, 'complete', after.reason.join());
      assert.equal(after.rows[0].state, 'associated');
      const retry = await planIssueImport(propose(select, after.digest), host);
      assert.equal(retry.rows[0].action, 'existing');
      assert.equal(retry.paths.length, 0);
      assert.equal(queryWork(work).items[0].item.status, 'planned');
      assert.equal(inspectAssociations({ root }).items![0].lastGood?.objectId, 'O7');
      assert.equal(
        (await compareIssues({ ...select, direction: 'outbound' }, host)).rows[0].state,
        'tracked',
      );
      assert(
        !JSON.stringify([result, scan, after, readJournal(root, result.journal)]).includes(
          'secret-value',
        ),
      );
    },
  );
  test(backend + ' manual batch, exact identity and checked rollback and resume', async (t) => {
    const { manual, propose, work, root, reads } = setup(t, backend);
    const query = manual(page([issue('7'), issue('8')]));
    const input = propose(query, (await compareIssues(query)).digest);
    input.decisions.push({
      id: '8',
      action: 'import',
      kind: 'defect',
      ownerId: 'cli',
      reason: 'Captured discrepancy',
      text: 'Archive omits row',
      observed: 'Row omitted',
      expected: 'Row retained',
    });
    const preview = await planIssueImport(input);
    input.reviewedAt = preview.reviewedAt;
    await assert.rejects(
      applyIssueImport(input, undefined, { approved: preview.digest, failAfterOperations: 1 }),
      /injected/,
    );
    const options = { root, journal: preview.journal, approvedIssueImport: preview.digest };
    assert.throws(() => resumeMigration({ root, journal: preview.journal }), /approval/);
    resumeMigration(options);
    assert.equal(queryWork(work).total, 2);
    assert.equal(inspectAssociations({ root }).items?.length, 2);
    rollbackMigration(options);
    assert.equal(queryWork(work).total, 0);
    assert.equal(reads(), 0);
  });
  test(
    backend + ' title collisions, reviewed link, prior evidence and stale targets',
    async (t) => {
      const { manual, propose, capture, work, root, update } = setup(t, backend);
      const id = capture('first').id!;
      const query = manual(page([{ ...issue('7'), title: 'Offline docs' }]));
      const scan = await compareIssues(query);
      assert.equal(scan.rows[0].state, 'possible-match');
      const input = propose(query, scan.digest);
      await assert.rejects(planIssueImport(input), /ambiguous/);
      input.decisions = [
        { id: '7', action: 'link', workId: id, ownerId: 'cli', reason: 'Existing record matches' },
      ];
      const preview = await planIssueImport(input);
      input.reviewedAt = preview.reviewedAt;
      update(id, { nextAction: 'Review new evidence' });
      await assert.rejects(
        applyIssueImport(input, undefined, { approved: preview.digest }),
        /stale/,
      );
      delete input.reviewedAt;
      input.at = (await compareIssues(query)).digest;
      const fresh = await planIssueImport(input);
      await applyIssueImport({ ...input, reviewedAt: fresh.reviewedAt }, undefined, {
        approved: fresh.digest,
      });
      assert.equal(queryWork(work).total, 1);
      assert.equal(inspectAssociations({ root, workId: id }).items!.length, 1);
      rollbackMigration({ root, journal: fresh.journal, approvedIssueImport: fresh.digest });
      assert.equal(inspectAssociations({ root, workId: id }).items!.length, 0);
    },
  );
}
function readJournal(root: string, journal: string) {
  return fs.readFileSync(path.join(root, journal), 'utf8');
}

test('A04 discovery and denial cannot select a fallback, mutate targets or issue unqualified reads', async (t) => {
  const { config, save, route, routes, host, select, reads, root, manual } = setup(
    t,
    'legacy-json',
  );
  const discovery = discoverIssueTools({ root, workflow: 'task', audience: 'public' }, host);
  assert.equal(discovery.available, true);
  assert.equal(discovery.dispatch, false);
  assert.equal(reads(), 0);
  const absent = await compareIssues(select);
  assert.equal(absent.coverage, 'unavailable');
  routes.push(route);
  assert.equal((await compareIssues(select, host)).coverage, 'unavailable');
  routes.pop();
  const pin = route.sha256;
  route.sha256 = '0'.repeat(64);
  assert.equal((await compareIssues(select, host)).coverage, 'unavailable');
  route.sha256 = pin;
  host.authorize = () => {
    route.credentialScope = 'other';
    return true;
  };
  assert.equal((await compareIssues(select, host)).coverage, 'unavailable');
  assert.equal(reads(), 0);
  delete config.workflow.issueTracking.destinations.public.bindings;
  save();
  assert.equal((await compareIssues(select, host)).coverage, 'unavailable');
  assert.equal((await compareIssues(manual(page([issue('7')])), host)).coverage, 'complete');
  assert.equal(reads(), 0);
});
test('exact read and explicit archived/closed comparison never issue unreviewed imports', async (t) => {
  const { host, routes, route, select, propose } = setup(t, 'legacy-json');
  routes.push({ ...route, binding: 'one', capability: 'issue.read' });
  let calls = 0;
  host.read = async (request) => {
    calls++;
    assert.equal(request.capability, 'issue.read');
    assert.equal(request.id, '7');
    return page([{ ...issue('7'), state: 'closed' }]);
  };
  const { all, ...other } = select;
  const query = { ...other, external: ['demo/sample#7'] };
  const result = await compareIssues(query, host);
  assert.equal(result.coverage, 'complete');
  assert.equal(result.rows[0].state, 'excluded');
  assert.equal(calls, 1);
  await assert.rejects(planIssueImport(propose(query, result.digest), host), /excluded/);
  assert.equal(
    (await compareIssues({ ...query, includeClosed: true }, host)).rows[0].state,
    'missing',
  );
  await assert.rejects(compareIssues({ ...query, external: ['demo/other#7'] }, host));
});
test('coverage refuses partial cursor, redirects, changed audience and authorization drift', async (t) => {
  const { host, select, config, save } = setup(t, 'markdown');
  for (const patch of [
    { next: 'https://unknown.invalid/' },
    { audience: 'different' },
    { next: 'repeat' },
    { complete: false },
    { project: 'demo/unrelated' },
  ]) {
    const result = await compareIssues(select, {
      ...host,
      read: async () => ({ ...page([issue('7')]), ...patch }),
    });
    assert.notEqual(result.coverage, 'complete');
  }
  let count = 0;
  await compareIssues(select, {
    ...host,
    read: async () => {
      count++;
      config.workflow.issueTracking.task.enabled = false;
      save();
      return page([issue('7')], 'second');
    },
  });
  assert.equal(count, 1);
});
