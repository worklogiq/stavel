import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import type { PacketManifest, SliceExecution, SourceReference } from './lifecycle.types.js';
import { manifestContent, packetGraph } from './packet-graph.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { planSliceTransition } from './slice-transition.service.js';

function fixture(t: test.TestContext, version: 1 | 2 = 2, newline = '\n') {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-proof-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = 'owner/execution/demo';
  const filename = home + '/packet.manifest.json';
  const write = (name: string, text: string) => {
    const dest = path.join(root, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
  };
  const content = (id: string) => id + newline + 'evidence' + newline;
  const pin = (name: string): SourceReference => ({
    schemaVersion: 1,
    kind: 'file',
    path: name,
    sha256: digest(content(name)),
  });
  const designs = Array.from({ length: 7 }, (_, i) => {
    const name = 'design-' + i + '.md';
    write(name, content(name));
    return {
      path: name,
      sha256: pin(name).sha256,
      ...(version === 2 ? { reference: pin(name) } : {}),
    };
  });
  const states: SliceExecution[] = [];
  const slices = Array.from({ length: 6 }, (_, i) => {
    const id = 's' + i;
    const name = 'proof-' + i + '.md';
    write(name, content(name));
    states.push({
      packetId: 'demo',
      sliceId: id,
      schemaVersion: version,
      status: 'complete',
      result: 'tested',
      evidence: [name],
      checks: [
        { id: 'c', state: 'passed', required: true, evidence: name, description: 'Check proof' },
      ],
      review: { state: 'passed', source: name },
      sourceHashes: { [name]: pin(name).sha256 },
      ...(version === 2 ? { sourceReferences: { [name]: pin(name) } } : {}),
    });
    return {
      id,
      path: home + '/' + id + '.md',
      dependencies: i > 0 && i < 4 ? ['s' + (i - 1)] : [],
    };
  });
  const manifest: PacketManifest = {
    schemaVersion: version,
    id: 'demo',
    ownerPath: 'owner',
    plan: home + '/plan.md',
    designs,
    review: {
      kind: 'design-selection',
      source: designs[0].path,
      sha256: designs[0].sha256,
      ...(version === 2 ? { reference: designs[0].reference } : {}),
    },
    slices,
    prerequisiteEvidence: {},
    macro: home + '/macro.md',
    stories: [],
  };
  const block = (st: SliceExecution) => '<!-- stavel:execution\n' + jsonText(st) + '-->\n';
  const save = () => {
    write(filename, manifestContent(manifest));
    write(manifest.plan!, version === 1 ? '# Plan' : packetGraph(manifest));
    write(manifest.macro, '# Macro');
    for (const [i, state] of states.entries()) write(slices[i].path, block(state));
  };
  save();
  function change() {
    for (const i of [0, 1]) write('proof-' + i + '.md', content('proof-' + i + '.md') + '\n');
    write('proof-2.md', content('proof-2.md').replace(/\r?\n/g, newline === '\n' ? '\r\n' : '\n'));
    for (let i = 3; i < 7; i++)
      write(designs[i].path, i % 2 ? 'Revised mechanism' : 'Revised [link](other.md)');
  }
  const snapshot = () =>
    fs
      .readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => [e.name, digest(fs.readFileSync(path.join(e.parentPath, e.name)))])
      .sort();
  return { root, filename, manifest, states, save, change, snapshot, write, block, content };
}

test('strict reads stop on first broken result and continue to refuse mutations', (t) => {
  const f = fixture(t);
  assert.equal(readExecutionPacket(f.root, f.filename).closed, true);
  f.change();
  const before = f.snapshot();
  assert.throws(() => readExecutionPacket(f.root, f.filename), /proof-0/);
  assert.throws(
    () =>
      planSliceTransition({
        root: f.root,
        manifestFile: f.filename,
        sliceId: 's5',
        status: 'complete',
        alignment: { confirmed: true, instruction: 'user:strict' },
      }),
    /proof-0/,
  );
  assert.deepEqual(f.snapshot(), before);
});

import { diagnoseExecutionPacket as diagnose } from './packet-diagnostics.service.js';
import { evidenceObjectPath } from './source-reference.service.js';

for (const version of [1, 2] as const)
  for (const line of ['\n', '\r\n']) {
    test(
      'diagnostic inventory v' +
        version +
        ' with ' +
        JSON.stringify(line) +
        ' separates representation and design drift',
      (t) => {
        const f = fixture(t, version, line);
        const valid = diagnose(f.root, f.filename);
        assert.ok(valid.ok);
        assert.equal('ready' in valid, false);
        f.change();
        const before = f.snapshot();
        const all = diagnose(f.root, f.filename);
        assert.equal(all.ok, false);
        assert.equal(all.failures, 7);
        assert.equal(
          all.findings.filter((row) => row.role === 'design' && row.status === 'different').length,
          4,
        );
        const proofs = all.findings.filter((row) => row.role === 'proof');
        assert.equal(proofs.length, 6);
        assert.deepEqual(
          proofs.filter((p) => p.status === 'different').map((p) => p.representation),
          ['remove-lf', 'remove-lf', line === '\n' ? 'lf' : 'crlf'],
        );
        assert.deepEqual(proofs[0].roles, ['check', 'proof', 'review']);
        assert.deepEqual(proofs[0].consumers, ['c']);
        assert.deepEqual(proofs[0].direct, ['s0']);
        assert.deepEqual(proofs[0].transitive, ['s1', 's2', 's3']);
        assert.doesNotMatch(JSON.stringify(all), /Revised|other\.md/);
        assert.throws(() => readExecutionPacket(f.root, f.filename), /proof-0/);
        assert.deepEqual(f.snapshot(), before);
      },
    );
  }

test('each page is bound to the entire inventory and failures on later pages remain visible', (t) => {
  const f = fixture(t);
  f.change();
  const all = diagnose(f.root, f.filename);
  const first = diagnose(f.root, f.filename, { limit: 2 });
  let page = first;
  const rows = [...first.findings];
  while (page.nextCursor) {
    page = diagnose(f.root, f.filename, { cursor: page.nextCursor, limit: 2 });
    assert.equal(page.failures, 7);
    assert.equal(page.total, all.total);
    rows.push(...page.findings);
  }
  assert.deepEqual(rows, all.findings);
  f.write('proof-5.md', 'changed');
  assert.throws(() => diagnose(f.root, f.filename, { cursor: first.nextCursor }), /stale/);
  assert.throws(() => diagnose(f.root, f.filename, { limit: 201 }), /limit/);
  assert.throws(() => diagnose(f.root, f.filename, { limit: 0 }), /limit/);
});

test('offline history requires exact fallback and distinguishes current applicability', (t) => {
  const f = fixture(t);
  const ref = f.manifest.designs[1].reference!;
  const historical: SourceReference = {
    ...ref,
    kind: 'git',
    commit: 'a'.repeat(40),
    blob: 'b'.repeat(40),
  };
  f.manifest.designs[1].reference = historical;
  f.save();
  const run = () => diagnose(f.root, f.filename).findings.filter((row) => row.locator === ref.path);
  assert.deepEqual(
    run().map((row) => row.status),
    ['verified', 'unavailable'],
  );
  historical.fallback = evidenceObjectPath(ref.sha256);
  f.save();
  assert.equal(run().find((row) => row.reference === 'git-fallback')?.status, 'absent');
  f.write(historical.fallback, 'wrong');
  assert.equal(run().find((row) => row.reference === 'git-fallback')?.status, 'different');
  f.write(historical.fallback, f.content(ref.path));
  f.write(ref.path, 'new obligation');
  assert.deepEqual(
    run().map((row) => row.status),
    ['different', 'verified'],
  );
  assert.ok(readExecutionPacket(f.root, f.filename).closed);
  assert.equal(diagnose(f.root, f.filename).ok, false);
});

test('changed bounded section, malformed sibling, escaping source and cycle leave safe branches visible', (t) => {
  const f = fixture(t);
  const state = f.states[0];
  const key = 'first.md#stavel-evidence=run';
  const ref: SourceReference = {
    schemaVersion: 1,
    path: 'first.md',
    kind: 'section',
    section: 'run',
    sha256: digest('old\n'),
  };
  state.evidence.push(key, '../outside');
  state.sourceHashes![key] = ref.sha256;
  state.sourceReferences![key] = ref;
  state.sourceReferences!['../outside'] = {
    schemaVersion: 1,
    path: '../outside',
    kind: 'file',
    sha256: digest('x'),
  };
  f.write('first.md', '<!-- stavel:evidence run -->\nnew\n<!-- /stavel:evidence run -->\n');
  f.manifest.slices[0].dependencies = ['s2'];
  f.manifest.designs[2].path = '../private-file';
  f.change();
  f.save();
  const before = f.snapshot();
  const report = diagnose(f.root, f.filename);
  assert.ok(
    report.findings.some(
      (row) =>
        row.locator === key && row.status === 'different' && row.observed === digest('new\n'),
    ),
  );
  assert.ok(report.findings.some((row) => row.status === 'unsafe'));
  assert.ok(report.findings.some((row) => row.roles.includes('cycle')));
  assert.equal(
    report.findings.filter((row) => row.role === 'design' && row.status === 'different').length,
    4,
  );
  assert.doesNotMatch(JSON.stringify(report), /outside|private-file/);
  assert.deepEqual(f.snapshot(), before);
  f.manifest.designs[2].path = 'design-2.md';
  f.save();
  assert.ok(diagnose(f.root, f.filename).findings.some((row) => row.role === 'cycle'));
});

test('external prerequisite uses canonical execution-state bytes and follows qualified proof consumers', (t) => {
  const f = fixture(t);
  const state = { ...f.states[4], packetId: 'other', sliceId: 'done' };
  const key = 'other/done',
    name = 'other.md';
  f.manifest.prerequisiteEvidence[key] = {
    path: name,
    scope: 'execution-state',
    sha256: digest(jsonText(state)),
  };
  f.manifest.slices[1].dependencies.push(key);
  f.write(name, '# other\n' + f.block(state));
  f.save();
  assert.ok(diagnose(f.root, f.filename).ok);
  f.write(name, '# new heading\n' + f.block(state));
  assert.ok(diagnose(f.root, f.filename).ok);
  f.write(name, f.block({ ...state, result: 'changed outcome' }));
  f.write('proof-4.md', 'changed proof');
  const rows = diagnose(f.root, f.filename).findings.filter((r) => r.producer === key);
  assert.deepEqual(
    rows.map((r) => r.status),
    ['different', 'different'],
  );
  assert.deepEqual(rows[1].transitive, ['s1', 's2', 's3']);
  assert.equal(rows[0].reference, 'execution-state');
});

test('opaque governing inputs invalidate only declared consumers and descendants, with no authority claim', (t) => {
  const f = fixture(t);
  const revisions = (['governing', 'policy', 'question', 'pack'] as const).map((kind) => ({
    kind,
    id: kind,
    expected: 'SECRET:prior',
    observed: 'SECRET:current',
    consumers: ['s1'],
  }));
  const rows = diagnose(f.root, f.filename, { revisions });
  assert.equal(rows.failures, 4);
  for (const row of rows.findings.filter((x) => x.reference === 'revision')) {
    assert.deepEqual(row.direct, ['s1']);
    assert.deepEqual(row.transitive, ['s2', 's3']);
  }
  assert.doesNotMatch(JSON.stringify(rows), /SECRET/);
  const same = diagnose(f.root, f.filename, {
    revisions: [{ ...revisions[0], observed: 'SECRET:prior' }],
  });
  assert.ok(same.ok);
  assert.equal('ready' in same, false);
  const missing = diagnose(f.root, f.filename, {
    revisions: [{ ...revisions[0], observed: null }],
  });
  assert.equal(missing.findings.find((x) => x.reference === 'revision')?.status, 'unknown');
});

test('diagnostics stay inside the selected scope with no access or authorization implied', (t) => {
  const f = fixture(t);
  f.manifest.review = { kind: 'task-exception', source: 'user:SECRET' };
  f.manifest.plan = '../private.md';
  f.write(f.filename, manifestContent(f.manifest));
  f.change();
  const result = diagnose(f.root, f.filename);
  assert.equal(result.ok, false);
  assert.ok(result.findings.some((r) => r.role === 'exception' && r.status === 'unknown'));
  assert.equal(
    result.findings.filter((r) => r.role === 'design' && r.status === 'different').length,
    4,
  );
  assert.doesNotMatch(JSON.stringify(result), /SECRET|private/);
});

test('retained objects keep original proof independently of checkout line endings', (t) => {
  const f = fixture(t);
  const key = 'proof-1.md';
  const state = f.states[1];
  const pin = state.sourceReferences![key];
  const object = evidenceObjectPath(pin.sha256);
  state.sourceReferences![key] = { ...pin, kind: 'object', object };
  f.write(object, f.content(key));
  f.write(key, f.content(key).slice(0, -1));
  f.save();
  const before = f.snapshot();
  const rows = diagnose(f.root, f.filename).findings.filter((row) => row.locator === key);
  assert.equal(rows.find((row) => row.reference === 'current')?.representation, 'add-lf');
  assert.equal(rows.find((row) => row.reference === 'object')?.status, 'verified');
  assert.deepEqual(f.snapshot(), before);
  f.write(object, 'corruption');
  assert.equal(
    diagnose(f.root, f.filename).findings.find((row) => row.reference === 'object')?.status,
    'different',
  );
});

test('size bounds and missing proof neither grant readiness nor mask intact inputs', (t) => {
  const f = fixture(t);
  fs.truncateSync(path.join(f.root, 'proof-1.md'), 32 * 1024 * 1024 + 1);
  fs.unlinkSync(path.join(f.root, 'proof-2.md'));
  const result = diagnose(f.root, f.filename);
  assert.equal(result.ok, false);
  assert.equal(result.findings.find((row) => row.locator === 'proof-1.md')?.status, 'unsupported');
  assert.equal(result.findings.find((row) => row.locator === 'proof-2.md')?.status, 'absent');
  assert.equal(result.findings.find((row) => row.locator === 'proof-3.md')?.status, 'verified');
  assert.equal('ready' in result, false);
});

test('untrusted query and credential locators are refused before observation or display', (t) => {
  const f = fixture(t, 1);
  for (const key of [
    'proof.md?token=PRIVATE-VALUE',
    'proof.md#secret=PRIVATE-VALUE',
    'proof.md%3Ftoken%3DPRIVATE-VALUE',
  ]) {
    f.states[0].evidence.push(key);
  }
  f.save();
  const result = diagnose(f.root, f.filename);
  assert.equal(JSON.stringify(result).includes('PRIVATE-VALUE'), false);
  assert.ok(result.findings.some((x) => x.status === 'unsafe' && x.role === 'proof'));
});

test('swapping revision consumers across kinds invalidates paging even when both pins match', (t) => {
  const f = fixture(t);
  const revision = (kind: 'policy' | 'pack', consumer: string) => ({
    kind,
    id: 'shared',
    expected: '1',
    observed: '2',
    consumers: [consumer],
  });
  const revisions = [revision('policy', 's0'), revision('pack', 's4')];
  const flipped = [revision('policy', 's4'), revision('pack', 's0')];
  const result = diagnose(f.root, f.filename, { revisions });
  const rows = result.findings.filter((row) => row.reference === 'revision');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.find((r) => r.role === 'policy')?.direct, ['s0']);
  assert.deepEqual(rows.find((r) => r.role === 'pack')?.direct, ['s4']);
  const cursor = diagnose(f.root, f.filename, { revisions, limit: 1 }).nextCursor;
  assert.throws(() => diagnose(f.root, f.filename, { cursor, revisions: flipped }), /stale/);
});

test('packet and slice ownership stay distinct for matching names and a shared pin', (t) => {
  const f = fixture(t, 1);
  const st = f.states[5];
  st.sliceId = f.manifest.slices[5].id = f.manifest.id;
  const shared = f.manifest.designs[0];
  st.review!.source = shared.path;
  st.sourceHashes![shared.path] = shared.sha256;
  f.save();
  assert.ok(readExecutionPacket(f.root, f.filename).closed);
  f.write('proof-5.md', 'changed');
  const report = diagnose(f.root, f.filename);
  assert.deepEqual(report.findings.find((r) => r.locator === 'proof-5.md')?.direct, [
    f.manifest.id,
  ]);
  f.write(shared.path, 'changed');
  const rows = diagnose(f.root, f.filename).findings.filter((r) => r.locator === shared.path);
  assert.deepEqual(rows.map((r) => r.direct.length).sort(), [1, 6]);
});
