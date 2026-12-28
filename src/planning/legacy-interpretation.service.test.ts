import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fixture, write, snapshot, sha } from '../configuration/configuration.fixture.js';
import { replaceMarkdownWork } from '../work/markdown-record.service.js';
import { applyWorkPlan, recoverWork } from '../work/application.service.js';
import { jsonText } from '../filesystem/filesystem.service.js';
import { planWorkUpdate } from '../work/update.service.js';
import { inspectLegacyReferences } from './legacy-inventory.service.js';
import { planLegacyInterpretation } from './legacy-interpretation.service.js';

const authority = 'user:fixture-maintainer:interpret-only';
const carrier = 'TASK-1';
const decision = 'docs/internal/review.decision.md';
const status = 'docs/internal/api/status.json';
const ids = [carrier, 'IDEA-2', 'TASK-3'];
const story = (id: string) => 'docs/internal/_archive/' + id + '.story.md';
const capture = (id: string) => 'docs/internal/tasks/' + id + '.md';

function setup(t: test.TestContext, backend: 'legacy-json' | 'markdown') {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const put = (file: string, value: unknown) => write(root, file, value);
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  const work = { target: root, backend };
  const inspect = () => inspectLegacyReferences({ root });
  put('stavel.config.json', { schemaVersion: 1, workflow: { work: { backend } } });
  const storyRef = story(carrier) + '#terms';
  const items = ids.map((id) => {
    const idea = id === 'IDEA-2';
    const historical = id === carrier ? { storyRef } : {};
    const item = {
      id,
      title: 'Evaluate terms ' + id,
      workType: idea ? 'idea' : 'task',
      mode: idea ? 'IDEA' : 'TASK',
      status: id === carrier ? 'active' : 'blocked',
      phase: 'verification',
      implementationStatus: 'partial',
      blockers: [],
      nextAction: 'Read preserved terms.',
      acceptance: ['Keep original terms for ' + id],
      history: [{ operation: 'create', changes: historical }],
      ...historical,
    };
    put(
      story(id),
      '# Historical terms\n\n<!-- mdcomposer:meta\nkind: story\nowner: former-team\nstate: draft\nworkId: ' +
        id +
        '\n-->\n\n## Terms\n\nRetain the prior scope.\n',
    );
    const body = '# Original work\n\nPreserve this text.\n';
    put(
      capture(id),
      backend === 'markdown'
        ? replaceMarkdownWork(body, { ...item, recordType: 'capture', ownerId: 'api' }, capture(id))
        : body,
    );
    return { ...item, record: '../tasks/' + id + '.md' };
  });
  if (backend === 'legacy-json') {
    put('docs/internal/work-index.json', {
      schemaVersion: 2,
      capabilities: [{ id: 'api', statusFile: 'api/status.json' }],
    });
    put(status, {
      schemaVersion: 2,
      capabilityId: 'api',
      owner: 'api',
      title: 'API',
      updated: '2026-12-26',
      items,
    });
  }
  const baseline = inspect();
  assert.equal(baseline.findings.length, 5, baseline.findings.join('\n'));
  assert.equal(baseline.unresolved.length, 2);
  assert.equal(baseline.groups.length, 3);
  const references = baseline.unresolved.map(({ id, from, field, schema, raw, workId }) => ({
    id,
    from,
    field,
    schema,
    raw,
    workId,
    base: 'repository',
    target: story(carrier),
    sha256: sha(read(story(carrier))),
  }));
  const owners = ids.map((workId) => ({
    source: story(workId),
    sha256: sha(read(story(workId))),
    owner: 'former-team',
    workId,
    capabilityId: 'api',
  }));
  const full = { schemaVersion: 1, scope: '.', carrier, authority, references, owners };
  const record = (body: unknown = full, source = decision) => {
    const content =
      '# Review\n\n<!-- mdcomposer:meta\nkind: decision\nstate: accepted\nowner: maintainer\nacceptance: "' +
      authority +
      '"\n-->\n\n## Sources\n\n```json\n' +
      JSON.stringify(body, null, 2) +
      '\n```\n';
    put(source, content);
    return { ref: source + '#sources', sha256: sha(content), authority };
  };
  const request = (binding: ReturnType<typeof record>) => ({
    at: inspect().digest,
    carrier,
    binding,
    instruction: authority,
  });
  const propose = (input: ReturnType<typeof request>) => planLegacyInterpretation({ root }, input);
  return { root, work, inspect, put, read, baseline, full, record, request, propose };
}

function preserved(f: ReturnType<typeof setup>) {
  const report = f.inspect();
  assert(report.ok, report.findings.join('\n'));
  assert.equal(report.unresolved.length, 0);
  assert.equal(report.groups.length, 3);
  for (const group of report.groups) {
    assert(group.archived);
    assert.equal(group.owner, 'former-team');
    assert.equal(group.interpretedOwner, 'api');
    assert.equal(group.sha256, f.baseline.inputs[group.source]);
  }
  const references = report.groups.find((g) => g.source === story(carrier))!.references;
  assert.equal(references.length, 2);
  assert(
    references.every(
      (edge) => edge.base === 'repository' && edge.anchor === 'terms' && edge.interpreted,
    ),
  );
  assert.equal(references.filter((edge) => edge.retained).length, 1);
  for (const prior of f.baseline.work) {
    const current = report.work.find((w) => w.id === prior.id)!;
    assert.equal(current.owner, prior.owner);
    if (prior.id !== carrier) assert.deepEqual(current, prior);
    else {
      const { legacyInterpretation, history, ...rest } = current.item;
      assert(legacyInterpretation);
      assert.deepEqual(
        { ...rest, history: history!.slice(0, prior.item.history!.length) },
        prior.item,
      );
      assert.match(f.read(capture(carrier)), /^# Original work\n\nPreserve this text\./);
    }
  }
}
for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend + ': resolve one occurrence then all five, retaining original facts and prior review',
    (t) => {
      const f = setup(t, backend);
      const { root, record, propose, inspect, full, request, read } = f;
      const partial = record(
        { ...full, references: [full.references[0]], owners: [] },
        'docs/internal/partial.decision.md',
      );
      const before = snapshot(root);
      const initial = propose(request(partial));
      assert.equal(applyWorkPlan(initial, { dryRun: true }).dryRun, true);
      assert.deepEqual(snapshot(root), before);
      applyWorkPlan(initial);
      const after = inspect();
      assert.equal(after.findings.length, 4, after.findings.join('\n'));
      assert.equal(after.unresolved.length, 1);
      assert.notEqual(after.unresolved[0]!.id, full.references[0]!.id);
      const accepted = record();
      const input = request(accepted);
      assert.throws(() => propose(input));
      const incorrect = { ...input, supersedes: accepted.sha256 };
      assert.throws(() => propose(incorrect));
      const replacement = { ...input, supersedes: partial.sha256 };
      const complete = propose(replacement);
      const saved: typeof complete = JSON.parse(jsonText(complete));
      const tampered = structuredClone(saved);
      tampered.interpretation!.preimage = Buffer.from('substitute rollback').toString('base64');
      const original = snapshot(root);
      assert.throws(() => applyWorkPlan(tampered), /checksum/);
      const { id: _id, ...body } = tampered;
      assert.throws(
        () => applyWorkPlan({ ...body, id: sha(jsonText(body)) }),
        /preview changed|preimage/,
      );
      assert.deepEqual(snapshot(root), original);
      applyWorkPlan(saved);
      assert(inspectLegacyReferences({ root, scope: 'repository' }).ok);
      assert(!inspectLegacyReferences({ root, scope: 'elsewhere' }).ok);
      assert.throws(() => applyWorkPlan(saved));
      preserved(f);
      const priorFile = 'docs/internal/partial.decision.md';
      const prior = read(priorFile);
      assert.equal(sha(prior), partial.sha256);
      f.put(priorFile, prior + '\n');
      assert.match(inspect().findings.join(' '), /superseded interpretation/);
      f.put(priorFile, prior);
      assert(inspect().ok);
      const item = inspect().work.find((w) => w.id === carrier)!.item;
      assert.deepEqual(item.legacyInterpretation, accepted);
      assert(JSON.stringify(item.history).includes(partial.sha256));
      const done = snapshot(root);
      const repeat = propose(request(accepted));
      assert.equal(repeat.changes.length, 0);
      assert.equal(applyWorkPlan(repeat).changed, 0);
      assert.deepEqual(snapshot(root), done);
      applyWorkPlan(
        planWorkUpdate(f.work, {
          itemId: carrier,
          capabilityId: 'api',
          changes: { nextAction: 'Reinspect accepted claims.' },
        }),
      );
      assert(inspect().ok);
    },
  );

  test(
    backend + ': require exact reviewed sources, scoped authority and occurrence bindings',
    (t) => {
      const { root, record, request, propose, full, work } = setup(t, backend);
      const edge = full.references[0]!,
        owner = full.owners[0]!;
      const invalid = [
        { ...full, scope: 'other' },
        { ...full, authority: 'user:other' },
        { ...full, carrier: 'TASK-3' },
        { ...full, owners: [], references: [] },
        { ...full, owners: [...full.owners, owner] },
        { ...full, references: [...full.references, { ...edge, base: 'document' }] },
        ...[
          { id: sha('other') },
          { from: decision },
          { field: 'items.TASK-1.history[1].storyRef' },
          { schema: 'other' },
          { workId: 'IDEA-2' },
          { raw: edge.raw + '-changed' },
          { target: story('IDEA-2') },
          { target: '../outside.story.md' },
          { base: 'document' },
          { sha256: sha('stale') },
        ].map((fields) => ({ ...full, references: [{ ...edge, ...fields }] })),
        ...[
          { workId: 'IDEA-2' },
          { source: story('IDEA-2') },
          { owner: 'another-team' },
          { capabilityId: 'web' },
          { sha256: sha('stale') },
        ].map((fields) => ({ ...full, owners: [{ ...owner, ...fields }] })),
      ];
      for (const bad of invalid) {
        const input = request(record(bad));
        const before = snapshot(root);
        assert.throws(() => propose(input), JSON.stringify(bad));
        assert.deepEqual(snapshot(root), before);
      }
      const binding = record();
      const input = request(binding);
      const before = snapshot(root);
      assert.throws(() => propose({ ...input, instruction: '' }));
      assert.throws(() => propose({ ...input, instruction: 'user:other' }));
      assert.throws(() => propose({ ...input, carrier: 'TASK-3' }));
      assert.throws(() => propose({ ...input, binding: { ...binding, ref: decision + '#other' } }));
      assert.throws(() => propose({ ...input, binding: { ...binding, sha256: sha('changed') } }));
      assert.throws(() =>
        planWorkUpdate(work, {
          itemId: carrier,
          capabilityId: 'api',
          changes: { legacyInterpretation: binding },
        }),
      );
      assert.deepEqual(snapshot(root), before);
    },
  );

  test(
    backend + ': reject drift at preview and apply, and reopen stale facts after application',
    (t) => {
      const f = setup(t, backend);
      const { root, read, put, inspect, propose, request, record } = f;
      const input = request(record());
      const plan = propose(input);
      const drift = [decision, ...ids.map(story)];
      for (const file of drift) {
        const original = read(file);
        put(file, original + '\n');
        const before = snapshot(root);
        assert.throws(() => propose(input));
        assert.throws(() => applyWorkPlan(plan));
        assert.deepEqual(snapshot(root), before);
        put(file, original);
      }
      const added = 'docs/internal/late.story.md';
      put(added, '# Late\n\nOrphaned story.\n');
      assert.throws(() => applyWorkPlan(plan));
      fs.unlinkSync(path.join(root, added));
      applyWorkPlan(plan);
      preserved(f);
      for (const file of drift) {
        const original = read(file);
        put(file, original + '\n');
        const stale = inspect();
        assert(!stale.ok);
        assert(stale.findings.length > 0);
        assert.throws(() => propose({ ...input, at: stale.digest }));
        put(file, original);
      }
      const source = backend === 'markdown' ? capture(carrier) : status;
      const original = read(source);
      const raw = story(carrier) + '#terms';
      for (const position of [original.indexOf(raw), original.lastIndexOf(raw)]) {
        assert(position >= 0);
        put(
          source,
          original.slice(0, position) + raw + '-changed' + original.slice(position + raw.length),
        );
        assert(!inspect().ok);
        put(source, original);
      }
      preserved(f);
    },
  );

  for (const operation of ['rollback', 'resume'] as const) {
    test(
      backend + ': interrupted interpretation requires exact, current authority for ' + operation,
      (t) => {
        const f = setup(t, backend);
        const { root, read, put, work, record, request, propose, inspect } = f;
        const binding = record();
        const plan = propose(request(binding));
        const reviewed = snapshot(root);
        const source = backend === 'markdown' ? capture(carrier) : status;
        const rename = fs.renameSync;
        t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
          const selected = path.resolve(String(args[1])) === path.resolve(root, source);
          if (selected && operation === 'resume') throw new Error('fixture stop before transition');
          rename(...args);
          if (selected) throw new Error('fixture stop after transition');
        });
        try {
          assert.throws(() => applyWorkPlan(plan), /fixture stop/);
        } finally {
          t.mock.restoreAll();
        }
        assert.equal(sha(read(source)) === f.baseline.inputs[source], operation === 'resume');
        const interpretation = { operation, planId: plan.id, instruction: authority };
        const pending = snapshot(root);
        assert.throws(() => recoverWork(work));
        assert.throws(
          () => recoverWork({ ...work, associationScope: 'elsewhere' }, { interpretation }),
          /scope/,
        );
        for (const extra of [{ planId: sha('other') }, { instruction: 'user:other' }]) {
          assert.throws(() =>
            recoverWork(work, { interpretation: { ...interpretation, ...extra } }),
          );
        }
        const accepted = read(decision);
        put(decision, accepted.replaceAll(authority, 'withdrawn'));
        assert.throws(() => recoverWork(work, { interpretation }));
        put(decision, accepted);
        const added = 'docs/internal/another.md';
        put(added, '# Additional reading\n');
        assert.throws(() => recoverWork(work, { interpretation }), /inventory|stale|discovery/i);
        fs.unlinkSync(path.join(root, added));
        assert(recoverWork(work, { interpretation, dryRun: true }).dryRun);
        assert.deepEqual(snapshot(root), pending);
        assert(recoverWork(work, { interpretation }).recovered);
        assert.throws(() => recoverWork(work, { interpretation }));
        if (operation === 'rollback') {
          const files = (tree: Record<string, string>) =>
            Object.fromEntries(Object.entries(tree).filter(([, bytes]) => bytes !== 'directory'));
          assert.deepEqual(files(snapshot(root)), files(reviewed));
          assert.equal(inspect().findings.length, 5);
          applyWorkPlan(propose(request(binding)));
        }
        preserved(f);
        assert.equal(propose(request(binding)).changes.length, 0);
      },
    );
  }
}
