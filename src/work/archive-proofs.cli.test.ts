import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fixture, read, put, json, snapshot } from './archive.fixture.js';

for (const mode of ['legacy', 'object', 'git'] as const) {
  test(`archive preserves ${mode} packet proof identity without inventing a packet`, (t) => {
    const f = fixture(t);
    if (mode === 'git') {
      for (const args of [
        ['init', '--quiet'],
        ['add', '.'],
        [
          '-c',
          'user.name=Archive Fixture',
          '-c',
          'user.email=fixture@example.invalid',
          'commit',
          '--quiet',
          '-m',
          'Fixture source',
        ],
      ]) {
        const git = spawnSync('git', ['-C', f.root, ...args], { encoding: 'utf8', timeout: 15000 });
        assert.equal(git.status, 0, git.stderr);
      }
    }
    const original = read(f.root, f.captured.recordPath);
    put(f.root, 'packet-input.json', {
      packetId: 'consumer',
      ownerPath: 'docs/internal/product/research',
      owner: 'fixture',
      title: 'Consumer proof graph',
      designs: [f.captured.recordPath],
      referenceMode: mode === 'legacy' ? 'legacy' : 'versioned',
      stories: false,
      slices: [
        {
          id: 'first',
          title: 'First',
          objective: 'Observe archive behavior',
          endpoint: 'Source is verifiable',
          checks: ['Source remains available'],
        },
      ],
      alignment: { confirmed: true, instruction: 'user:archive-proof-fixture' },
    });
    f.success(['packet', 'plan', '--input', path.join(f.root, 'packet-input.json'), '--apply']);
    const manifestFile = 'docs/internal/product/research/execution/consumer/packet.manifest.json';
    const before = f.success(['packet', 'read', '--input', manifestFile]);
    const hash = before.manifest.designs[0].sha256;
    const reference = before.manifest.designs[0].reference;
    if (mode !== 'legacy') assert.equal(reference.kind, mode);
    f.success([...f.archiveArgs, '--apply']);
    const after = f.success(['packet', 'read', '--input', manifestFile]);
    assert.equal(after.manifest.id, before.manifest.id);
    assert.equal(after.states[0].status, 'planned');
    const source = after.manifest.designs[0];
    if (mode === 'legacy') {
      assert.equal(source.path, f.destination(f.captured.recordPath));
      assert.notEqual(source.sha256, hash, 'legacy whole-file bytes changed by archive metadata');
      const event = after.manifest.referenceHistory.at(-1);
      assert.equal(event.workId, f.captured.id);
      assert.equal(event.packetId, undefined);
      assert(
        event.changes.some(
          (change: any) =>
            change.from.path === f.captured.recordPath && change.from.sha256 === hash,
        ),
      );
    } else {
      assert.equal(source.sha256, hash, 'historical proof hash must not be recomputed');
      if (mode === 'git') assert.deepEqual(source.reference, reference);
      else {
        assert.equal(source.reference.objectPath, reference.objectPath);
        assert.equal(source.path, f.destination(f.captured.recordPath));
      }
    }
    assert(
      read(f.root, f.destination(f.captured.recordPath)).includes(
        original.match(/<!-- stavel:idea\n[\s\S]*?\n-->/)![0],
      ),
    );
    assert.equal(f.success(f.captureArgs()).state, 'existing');
  });
}

test('native bounded closure evidence and its historical identity survive archival', (t) => {
  const f = fixture(t, 'markdown');
  const section =
    '<!-- stavel:evidence decision -->\n' +
    'Scope disposition reviewed for this fixture.\n<!-- /stavel:evidence decision -->';
  put(f.root, f.captured.recordPath, read(f.root, f.captured.recordPath) + `\n${section}\n`);
  put(f.root, 'close.json', {
    capabilityId: 'research',
    itemId: f.captured.id,
    changes: { status: 'completed' },
    closureEvidence: [`${path.posix.basename(f.captured.recordPath)}#stavel-evidence=decision`],
  });
  f.success(['work', 'update', '--input', path.join(f.root, 'close.json'), '--apply']);
  const before = f.success(['work', 'list']).items[0].item;
  f.success([...f.archiveArgs, '--apply']);
  const after = f.success(['work', 'list']).items[0].item;
  assert.equal(after.status, before.status);
  assert.equal(after.closureReferences[0].sha256, before.closureReferences[0].sha256);
  assert.equal(after.closureReferences[0].path, f.destination(f.captured.recordPath));
  assert.deepEqual(after.history.slice(0, before.history.length), before.history);
  assert(read(f.root, f.destination(f.captured.recordPath)).includes(section));
});

test('stale dependent proof and packet authority refuse without any write', (t) => {
  const f = fixture(t);
  put(f.root, 'packet.json', {
    packetId: 'dependent',
    ownerPath: 'docs/internal/product/research',
    owner: 'fixture',
    title: 'Dependent',
    designs: [f.captured.recordPath],
    stories: false,
    referenceMode: 'legacy',
    slices: [
      {
        id: 'first',
        title: 'First',
        objective: 'Observe',
        endpoint: 'Verifiable',
        checks: ['Actual source'],
      },
    ],
    alignment: { confirmed: true, instruction: 'user:dependent-fixture' },
  });
  f.success(['packet', 'plan', '--input', path.join(f.root, 'packet.json'), '--apply']);
  const original = read(f.root, f.captured.recordPath);
  put(f.root, f.captured.recordPath, original + '\nUnaligned change\n');
  const before = snapshot(f.root);
  const result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /stale|changed|dependent packet/);
  assert.deepEqual(snapshot(f.root), before);
  put(f.root, f.captured.recordPath, original);
  const manifest = json(
    f.root,
    'docs/internal/product/research/execution/dependent/packet.manifest.json',
  );
  put(f.root, 'input.json', {
    id: f.captured.id,
    companions: [manifest.slices[0].path],
    instruction: 'user:do-not-split',
  });
  const split = f.invoke(['work', 'archive', '--input', path.join(f.root, 'input.json')]);
  assert.equal(split.status, 1);
  assert.match(split.stderr, /split packet authority/);
});
