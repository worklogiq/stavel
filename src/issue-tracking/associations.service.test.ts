import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { discoveryFixture } from '../work/query.fixture.js';
import { queryWork } from '../work/query.service.js';
import { applyWorkPlan } from '../work/application.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { inspectAssociations, planAssociation } from './associations.service.js';
import { planExternalReferences, validateExternalReferences } from './issue-tracking.service.js';
import type { AssociationEdit, AssociationObservation } from './associations.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';
import { planWorkArchive } from '../work/archive.service.js';
import { associationContext } from './association-projection.service.js';
import { planTaskPromotion } from '../task/promotion.service.js';

const ref = 'EXample/Tools#7',
  other = 'example/tools#9',
  url = 'https://github.com/example/tools/issues/7';
const issue = { provider: 'github', url, id: '7', relationship: 'tracks' };
function fixture(t: TestContext, backend: 'legacy-json' | 'markdown') {
  const f = discoveryFixture(t, backend);
  const { root, read, write } = f;
  const inspect = (reference?: string) => inspectAssociations({ root, reference });
  const start = inspect();
  assert.equal(start.coverage, 'complete', start.reason.join());
  assert.equal(start.absenceEstablished, true);
  const { id: workId, recordPath } = f.capture('issue-a');
  const source = 'user:link';
  const edit = (input: Partial<AssociationEdit> = {}) =>
    planAssociation({
      root,
      owner: 'cli',
      workId: workId!,
      reference: ref,
      source,
      at: inspect().digest,
      reason: 'Track rollout',
      operation: 'link',
      disclosure: { approved: true, source },
      ...input,
    });
  const run = (input: Partial<AssociationEdit> = {}) =>
    applyWorkPlan(JSON.parse(JSON.stringify(edit(input))));
  const config = (patch: Record<string, unknown>) => {
    const cfg = JSON.parse(read('stavel.config.json'));
    Object.assign(cfg.workflow, patch);
    write('stavel.config.json', jsonText(cfg));
  };
  const observe = (
    availability: AssociationObservation['availability'],
    day: number,
    reference = ref,
    objectId = 'o1',
  ) => {
    const data = {
      availability,
      observedAt: '2026-01-0' + day + 'T09:00:00Z',
      ...(availability === 'denied' ? {} : { objectId, repositoryId: 'r1', revision: 'v' + day }),
    };
    const source = 'evidence/' + day + '.json',
      body = jsonText({ reference, ...data });
    write(source, body);
    return { ...data, source, sha256: digest(body) };
  };
  return {
    ...f,
    workId: workId!,
    recordPath: recordPath!,
    inspect,
    edit,
    run,
    source,
    config,
    observe,
  };
}
for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend + ' checked many-to-many edges, reverse, tombstones, replacement and stale previews',
    (t) => {
      const { root, inspect, run, edit, workId, update, recordPath, capture, work } = fixture(
        t,
        backend,
      );
      let calls = 0;
      t.mock.method(globalThis, 'fetch', () => {
        calls++;
        throw Error('unexpected provider access');
      });
      assert.throws(() => edit({ reference: '#7' }), /destination/);
      assert.throws(() => edit({ operation: ['replace'] as never }), /unsupported/);
      assert.throws(() => edit({ reason: '<!-- pending -->' }));
      assert.throws(() => edit({ disclosure: undefined }));
      assert.throws(() => update(workId, { associations: [] }), /association/);
      const first = edit({ primary: true });
      assert.equal(first.schemaVersion, 3);
      assert.equal(applyWorkPlan(first, { dryRun: true }).changed, 1);
      assert(inspect().absenceEstablished);
      run({ primary: true });
      assert.equal(run({ primary: true, reference: url + '/#comment' }).changed, 0);
      assert.throws(() => applyWorkPlan(first), /stale/);
      assert.throws(() => edit({ primary: true, reference: other }), /primary/);
      run({ reference: other });
      run({ operation: 'replace', previous: ref, reference: other, primary: true });
      assert.equal(inspect(ref).items![0].primary, false);
      run({ reference: 'example/else#7', primary: true });
      const second = capture('issue-b').id!;
      run({ workId: second });
      assert.equal(inspect(ref).items!.length, 2);
      assert.equal(inspect().items!.length, 4);
      const stale = edit({ operation: 'unlink' });
      update(workId, { nextAction: 'Retest.' });
      assert.throws(() => applyWorkPlan(stale), /stale/);
      run({ operation: 'unlink' });
      assert.equal(inspect(ref).historical[0].workId, workId);
      assert.throws(() => run(), /restore/);
      run({ operation: 'restore' });
      assert.equal(inspect(ref).items!.length, 2);
      assert.throws(
        () =>
          planExternalReferences({ root, path: recordPath, source: 'user:raw', references: [] }),
        /association/,
      );
      const rows = queryWork(work, { itemId: workId }).items[0].item;
      assert(rows.history!.length >= 6);
      assert.equal(calls, 0);
    },
  );
  test(
    backend + ' preserve cached observations, failed refresh, old names and constrain moves',
    (t) => {
      const { inspect, run, edit, observe, capture } = fixture(t, backend);
      run();
      const closed = observe('closed', 1);
      run({ operation: 'observe', observation: closed });
      const second = capture('also').id!;
      run({ workId: second });
      assert.throws(
        () =>
          edit({
            workId: second,
            operation: 'observe',
            observation: observe('open', 5, ref, 'different'),
          }),
        /stable/,
      );
      const denied = observe('denied', 2);
      run({ operation: 'observe', observation: denied });
      const current = inspect().items![0];
      assert.equal(current.lastGood?.availability, 'closed');
      assert.equal(current.availability, 'denied');
      assert.throws(() => edit({ operation: 'observe', observation: closed }), /stale/);
      const moved = 'example/new-name#7';
      assert.throws(
        () =>
          edit({
            operation: 'move',
            previous: ref,
            reference: moved,
            observation: observe('open', 3, moved, 'not-original'),
          }),
        /stable/,
      );
      run({
        operation: 'move',
        previous: ref,
        reference: moved,
        observation: observe('open', 4, moved),
      });
      assert.equal(inspect(ref).items![0].project, 'example/new-name');
      assert.equal(inspect(ref).historical[0].availability, 'moved');
      assert.throws(() => edit(), /ambiguous/);
    },
  );
  test(
    backend + ' adoption on promoted work binds legacy fields and preserves original on unlink',
    (t) => {
      const { root, inspect, edit, run, config, recordPath, read, write, source, workId } = fixture(
        t,
        backend,
      );
      applyPlan(
        planExternalReferences({
          root,
          path: recordPath,
          field: 'tickets',
          references: [issue],
          source,
        }),
      );
      config({
        associations: { legacyFields: ['tickets'] },
        issueTracking: { idea: { enabled: true, provider: 'github', project: 'example/tools' } },
      });
      const original = read(recordPath);
      const input = {
        root,
        itemId: workId,
        outcome: 'Export correctly',
        acceptance: ['Verify archive'],
        source,
      };
      applyPlan(planTaskPromotion(input));
      const legacy = inspect('#7').items![0];
      assert.equal(legacy.location, recordPath);
      assert.equal(legacy.role, 'tracking');
      assert.throws(() => edit(), /fingerprint/);
      run({ legacy: [legacy.fingerprint!] });
      run({ operation: 'unlink' });
      assert.equal(inspect().items!.length, 0);
      assert(!inspect().absenceEstablished);
      assert(read(recordPath).includes(original.match(/tickets: .*$/m)![0]));
      write(recordPath, read(recordPath).replace('tracks', 'informational'));
      assert.equal(inspect(ref).items![0].role, 'informational');
      assert.equal(inspect(ref).coverage, 'partial');
    },
  );
  test(backend + ' legacy primary blocks a conflicting managed primary until reviewed', (t) => {
    const { read, write, recordPath, inspect, edit, run } = fixture(t, backend);
    write(
      recordPath,
      editDocumentMetadata(read(recordPath), { externalIssues: [{ ...issue, primary: true }] }),
    );
    const legacy = inspect().items![0];
    assert.throws(() => edit({ reference: other, primary: true }), /primary/);
    run({ operation: 'exclude', legacy: [legacy.fingerprint!] });
    run({ reference: other, primary: true });
    assert.equal(inspect(ref).historical[0].url, url);
  });
  test(
    backend + ' checked edges survive promotion and physical archival without retargeting',
    (t) => {
      const { root, workId, work, inspect, run, source, update, capture } = fixture(t, backend);
      run();
      applyPlan(
        planTaskPromotion({
          root,
          itemId: workId,
          source,
          outcome: 'Export',
          acceptance: ['Decode output'],
        }),
      );
      assert.equal(inspect(ref).items![0].workId, workId);
      assert.equal(
        queryWork(work, { itemId: workId }).items[0].edges.externallyTrackedBy!.associations![0]
          .url,
        url,
      );
      update(workId, { status: 'cancelled' });
      const { resolution } = associationContext({ root });
      applyPlan(
        planWorkArchive({
          root,
          resolution,
          input: { id: workId, instruction: 'Archive fixture', documentState: 'deprecated' },
        }),
      );
      const result = inspect(ref);
      assert.equal(result.coverage, 'complete', result.reason.join());
      assert.equal(result.items!.length, 0);
      assert.equal(result.historical[0].workId, workId);
      assert(!result.absenceEstablished);
      assert.throws(() => run({ operation: 'unlink' }), /archived/);
      run({ workId: capture('remaining').id! });
    },
  );
  test(
    backend + ' incomplete, disabled, uncertain receipt and external-only remain distinct',
    (t) => {
      const { root, write, inspect, config, work } = fixture(t, backend);
      write(
        '.stavel/issues/pending.json',
        jsonText({ state: 'pending', schemaVersion: 1, fingerprint: digest('pending') }),
      );
      assert.equal(inspect().coverage, 'partial');
      assert(!inspect().absenceEstablished);
      config({ associations: { enabled: false } });
      assert.equal(inspect().coverage, 'disabled');
      assert.equal(inspect().items, null);
      config({ work: { backend, participation: 'disabled' }, associations: { enabled: true } });
      const evidence = { reference: ref, criteria: ['Verify API'], revision: 'release' };
      write('cache.json', jsonText(evidence));
      const external = { ...evidence, source: 'cache.json', sha256: digest(jsonText(evidence)) };
      const observed = inspectAssociations({ root, external });
      assert.equal(observed.items, null);
      assert.equal(observed.external?.revision, 'release');
      assert.equal(queryWork(work).total, 1);
      assert.throws(() =>
        inspectAssociations({ root, external: { ...external, criteria: ['different'] } }),
      );
    },
  );
}
test('reject unsafe URLs and distinguish scoped identities', () => {
  assert.equal(
    validateExternalReferences([issue, { ...issue, url: url.replace('tools', 'alt') }]).length,
    2,
  );
  for (const value of [
    url + '?token=private',
    url.replace('github.com', 'github.com.invalid'),
    url.replace('issues', 'pull'),
    url.replace('/example', '/%65xample'),
  ])
    assert.throws(() => validateExternalReferences([{ ...issue, url: value }]));
});
