import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { discoverIssueTools } from './issue-host.service.js';
import { inspectAssociations } from './associations.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planTaskPromotion } from '../task/promotion.service.js';
import {
  previewIssueExport,
  reserveIssueExport,
  prepareIssueExport,
  applyIssueExport,
  recoverIssueExport,
} from './issue-export.service.js';

import { exportFixture as fixture } from './issue-export.fixture.js';
for (const backend of ['legacy-json', 'markdown'] as const) {
  test(backend + ' disabled tracking skips the host before discovery or export', async (t) => {
    const { input, config, save, host, ledger } = fixture(t, backend);
    const { root, workflow, audience, destination } = input;
    config.workflow.issueTracking.idea = { enabled: false };
    save();
    let accesses = 0;
    const unused = new Proxy(host, {
      get() {
        accesses++;
        throw Error('host accessed');
      },
    });
    const discovery = discoverIssueTools({ root, workflow, audience, destination }, unused);
    assert.equal(discovery.state, 'disabled');
    assert.deepEqual(discovery.candidates, []);
    for (const route of [undefined, unused]) {
      assert.equal((await previewIssueExport(input, route)).state, 'disabled');
      assert.equal(
        (await reserveIssueExport(input, route, { approved: 'stale' })).state,
        'disabled',
      );
    }
    assert.equal(accesses, 0);
    assert.deepEqual(ledger().operations, []);
  });

  test(
    backend +
      ' verified receipt precedes link, promotion keeps one reservation, and repeated dispatch is inert',
    async (t) => {
      const { input, root, host, writer, ledger, reserve, prepare, launch, calls, denied } =
        fixture(t, backend);
      const operation = await reserve();
      const first = await prepare(operation);
      applyPlan(
        planTaskPromotion({
          root,
          itemId: input.workId,
          source: 'user:promote',
          outcome: 'Deliver',
          acceptance: ['Verify archive'],
        }),
      );
      const next = { ...input, workflow: 'task' as const, body: 'Explain folder extraction.' };
      assert.equal(await reserve(next), operation);
      const result = await prepare(operation);
      assert.notEqual(result.digest, first.digest);
      assert.deepEqual(result.rows[0].payload, {
        title: next.title,
        body: next.body + '\n\n<!-- stavel:operation=' + operation + ' -->',
      });
      await assert.rejects(
        applyIssueExport({ root, operations: [operation] }, host, { approved: first.digest }),
        /approve/,
      );
      const run = await launch(operation);
      denied.add('link');
      await run();
      assert.equal(ledger().operations[0].state, 'confirmed');
      assert.equal(inspectAssociations({ root }).items!.length, 0);
      denied.clear();
      await run();
      await run();
      assert.equal(ledger().operations[0].state, 'linked');
      assert.equal(inspectAssociations({ root }).items!.length, 1);
      assert.deepEqual(calls(), { sends: 1, verifies: 1 });
      writer.epoch++;
      await assert.rejects(run(), /custody/);
    },
  );
  test(
    backend +
      ' lost response requires unique raw marker, matching immutable event and full inventory',
    async (t) => {
      const { root, host, reserve, launch, calls, ledger, issues, proofs } = fixture(t, backend);
      const operation = await reserve();
      const run = await launch(operation),
        create = host.create;
      host.create = async (...args) => {
        await create(...args);
        throw Error('lost response');
      };
      await run();
      await run();
      assert.equal(ledger().operations[0].state, 'claimed');
      const query = { root, operation, verify: true as const };
      const hold = async () =>
        assert.equal((await recoverIssueExport(query, host)).state, 'pending');
      const original = issues[0].body;
      issues[0].body = 'marker removed';
      await hold();
      issues[0].body = 'rewritten ' + original;
      await hold();
      issues[0].body = original;
      issues.push({
        ...issues[0],
        id: '82',
        objectId: 'I82',
        url: issues[0].url.slice(0, -1) + '2',
      });
      await hold();
      issues.pop();
      const previous = host.read;
      host.read = async (...args) => ({ ...(await previous(...args)), complete: false });
      await hold();
      host.read = previous;
      proofs[0].actor = 'unrelated';
      await hold();
      proofs[0].actor = 'publisher';
      const recovery = await recoverIssueExport(query, host);
      if (recovery.state !== 'preview' || !recovery.digest) throw Error('unique recovery failed');
      assert.equal(
        (await recoverIssueExport(query, host, { approved: recovery.digest })).state,
        'linked',
      );
      assert.equal(calls().sends, 1);
    },
  );
}

test('refuse unsafe, denied, disconnected, ambiguous or unqualified operations before sending', async (t) => {
  const { input, host, calls, denied, reserve, launch, writer, config, save, routes, ledger } =
    fixture(t);
  for (const body of [
    '<!-- stavel:operation=fake -->',
    '@team',
    'fixes #9',
    'C:\\private',
    'Bearer abc',
    'Fixes: #42',
    'Closes: demo/sample#1',
    'Doc [x][1]\n[1]: mailto:name',
    'Describe ![x][y]\n[y]: data:image/png;base64,AA',
    'ssh://private/path',
  ])
    await assert.rejects(previewIssueExport({ ...input, body }, host));
  assert.equal((await previewIssueExport(input)).state, 'unavailable');
  denied.add('reserve');
  await assert.rejects(reserve(), /grant/);
  denied.clear();
  routes[0].guarantees.oneAttempt = false;
  assert.equal((await previewIssueExport(input, host)).state, 'blocked');
  routes[0].guarantees.oneAttempt = true;
  config.workflow.issueTracking.destinations.public.marker.storage = 'field';
  config.workflow.issueTracking.destinations.public.marker.field = 'custom';
  save();
  assert.equal((await previewIssueExport(input, host)).state, 'blocked');
  config.workflow.issueTracking.destinations.public.marker = {
    storage: 'body-comment',
    format: 'stavel-v1',
  };
  save();
  const operation = await reserve(),
    run = await launch(operation);
  denied.add('send');
  await run();
  assert.equal(ledger().operations[0].state, 'prepared');
  writer.root = path.dirname(writer.root);
  await assert.rejects(run(), /custody/);
  assert.equal(calls().sends, 0);
});
test('concurrent submissions share one claim and a failed receipt commit cannot authorize another send', async (t) => {
  const { host, reserve, launch, ledger, calls } = fixture(t);
  const op = await reserve(),
    run = await launch(op),
    commit = host.commit;
  host.commit = (expected, next) =>
    next.operations[0].state !== 'confirmed' && commit(expected, next);
  await Promise.all([run(), run()]);
  assert.equal(calls().sends, 1);
  assert.equal(ledger().operations[0].state, 'claimed');
  await run();
  assert.equal(calls().sends, 1);
});
test('explicit manual handoff with independent duplicate evidence is held after one release', async (t) => {
  const { input, host, page, write, reserve, launch, calls, ledger } = fixture(t);
  const source = 'manual.json',
    body = jsonText(page());
  write(source, body);
  const op = await reserve({ ...input, mode: 'manual', manual: { source, sha256: digest(body) } }),
    run = await launch(op);
  await run();
  await run();
  assert.equal(ledger().operations[0].state, 'claimed');
  assert.equal(calls().sends, 0);
});

test('editing A to B and back never revives an old approval', async (t) => {
  const { input, reserve, prepare, launch, calls } = fixture(t);
  const id = await reserve(),
    run = await launch(id),
    a = await prepare(id);
  await reserve({ ...input, title: 'Change archives' });
  await reserve();
  assert.notEqual((await prepare(id)).digest, a.digest);
  await assert.rejects(run(), /approve/);
  assert.equal(calls().sends, 0);
});
test('retained receipt does not permit a stale link under revoked policy or changed owner', async (t) => {
  const { input, config, save, reserve, launch, host, ledger, denied, root, update, calls } =
    fixture(t);
  const operation = await reserve(),
    run = await launch(operation);
  denied.add('link');
  await run();
  denied.clear();
  config.workflow.issueTracking.idea.enabled = false;
  save();
  await run();
  assert.equal(ledger().operations[0].state, 'confirmed');
  config.workflow.issueTracking.idea.enabled = true;
  save();
  update(input.workId, { nextAction: 'Review folder permissions' });
  await run();
  assert.equal(ledger().operations[0].state, 'confirmed');
  const preview = await recoverIssueExport({ root, operation }, host);
  if (preview.state !== 'preview' || !preview.digest) throw Error('link recovery required');
  assert.equal(
    (await recoverIssueExport({ root, operation }, host, { approved: preview.digest })).state,
    'linked',
  );
  assert.equal(calls().sends, 1);
});
test('manual proof binds a complete independently corroborated inventory', async (t) => {
  const { root, host, write, reserve, launch, page, issues, proofs } = fixture(t);
  const operation = await reserve(),
    run = await launch(operation),
    create = host.create;
  host.create = async (...args) => {
    await create(...args);
    throw Error();
  };
  await run();
  const source = 'receipt.json';
  const check = async (value: unknown) => {
    const body = jsonText(value);
    write(source, body);
    return (
      await recoverIssueExport(
        { root, operation, evidence: { source, sha256: digest(body) } },
        host,
      )
    ).state;
  };
  const proof = proofs[0],
    inventory = page();
  assert.equal(await check({ inventory, proof }), 'pending');
  host.corroborate = (observation, sha) => sha === digest(jsonText(observation));
  assert.equal(await check({ issues, proof }), 'pending');
  assert.equal(await check({ inventory: { ...inventory, complete: false }, proof }), 'pending');
  assert.equal(await check({ inventory, proof }), 'preview');
});
test('handover requires protected attestation and preserves linked history without resend', async (t) => {
  const { host, writer, reserve, launch, ledger, calls } = fixture(t);
  const operation = await reserve(),
    run = await launch(operation);
  await run();
  const original = ledger(),
    head = digest(jsonText(original));
  writer.writerId = 'successor';
  writer.epoch++;
  assert.ok(host.commit(head, { ...original, revision: original.revision + 1, writer }));
  await assert.rejects(run(), /custody/);
  host.attestHandover = (current, history) =>
    current.epoch === 2 && jsonText(history) === jsonText(original.operations);
  assert.equal((await run()).state, 'complete');
  assert.equal(calls().sends, 1);
});
test('approved batch keeps earlier receipt and stops at the first denied row', async (t) => {
  const { host, input, capture, reserve, launch, calls } = fixture(t);
  const ids = [input.workId, capture('b').id!, capture('c').id!],
    ops = [];
  for (const workId of ids)
    ops.push(await reserve({ ...input, workId, title: input.title + ' ' + ops.length }));
  const run = await launch(...ops),
    grant = host.grant;
  let attempts = 0;
  host.grant = (req) => (req.effect === 'send' && ++attempts === 2 ? undefined : grant(req));
  const result = await run();
  if (result.state !== 'partial') throw Error('expected partial');
  assert.deepEqual(
    result.rows.map((row) => row.state),
    ['linked', 'refused', 'unattempted'],
  );
  assert.equal(attempts, 2);
  assert.equal(calls().sends, 1);
});
