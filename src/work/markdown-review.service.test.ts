import { queryWork } from './query.service.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { planPacketArchive } from '../lifecycle/packet-archive.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { applyWorkPlan } from './application.service.js';
import { composeWorkUpdate } from './composition.service.js';
import { planWorkCreate } from './creation.service.js';
import { planWorkMigration } from './migration.service.js';
import { readWork } from './reader.service.js';
import { planWorkUpdate } from './update.service.js';
import { replaceMarkdownWork } from './markdown-record.service.js';
import { reviewFixture } from './markdown-review.fixture.js';

for (const operation of ['attach', 'create', 'compose'] as const) {
  test(`new packet ${operation} binds every consulted source and refuses corrupt manifest before effects`, (t) => {
    const f = reviewFixture(t),
      record = 'docs/internal/architecture/one.recon.md';
    f.write(record, '# Captured task\n');
    const input = {
      capabilityId: 'architecture',
      title: 'Architecture',
      owner: 'Maintainer',
      statusFile: 'unused.json',
      recordFile: record,
      item: { ...f.item, status: 'planned' },
    };
    if (operation !== 'create') applyWorkPlan(planWorkCreate(f.options, input));
    const before = fs.readFileSync(path.join(f.root, record));
    const update = {
      capabilityId: 'architecture',
      itemId: f.item.id,
      changes: { packetFile: f.manifestFile },
    };
    const composed = operation === 'compose' ? composeWorkUpdate(f.options, update, {}) : undefined;
    const plan = composed
      ? mutationPlan({ root: f.root, alignment: f.alignment, ...composed })
      : operation === 'attach'
        ? planWorkUpdate(f.options, update)
        : planWorkCreate(f.options, {
            ...input,
            item: { ...input.item, packetFile: f.manifestFile },
          });
    assert(plan.sourceReferences?.length);
    if ('sources' in plan) assert(plan.sources.some((source) => source.path === f.manifestFile));
    else assert(Object.hasOwn(plan.inputs, f.manifestFile));
    f.write(f.manifestFile, '{}');
    assert.throws(
      () => ('sources' in plan ? applyWorkPlan(plan) : applyPlan(plan)),
      /stale|source changed/,
    );
    assert(fs.readFileSync(path.join(f.root, record)).equals(before));
  });
}

test('packet attachment revalidates newly bound inputs after acquiring its writer lock', (t) => {
  const f = reviewFixture(t),
    record = 'docs/internal/architecture/one.recon.md';
  f.write(record, '# Task\n');
  applyWorkPlan(
    planWorkCreate(f.options, {
      capabilityId: 'architecture',
      title: 'Architecture',
      owner: 'Maintainer',
      statusFile: 'unused.json',
      recordFile: record,
      item: f.item,
    }),
  );
  const before = fs.readFileSync(path.join(f.root, record));
  const plan = planWorkUpdate(f.options, {
    capabilityId: 'architecture',
    itemId: f.item.id,
    changes: { packetFile: f.manifestFile },
  });
  const original = fs.writeFileSync;
  t.mock.method(fs, 'writeFileSync', (...args: Parameters<typeof fs.writeFileSync>) => {
    original(...args);
    if (String(args[0]).endsWith('writer.lock')) original(path.join(f.root, f.manifestFile), '{}');
  });
  try {
    assert.throws(() => applyWorkPlan(plan), /stale work source/);
  } finally {
    t.mock.restoreAll();
  }
  assert(fs.readFileSync(path.join(f.root, record)).equals(before));
  assert.equal(fs.existsSync(path.join(f.root, '.stavel/runtime/writer.lock')), false);
});

for (const problem of ['duplicate', 'closed-duplicate', 'missing-dependency', 'cycle'] as const) {
  test(`migration validates complete projected authority before writes: ${problem}`, (t) => {
    const f = reviewFixture(t, false),
      primary = 'docs/internal/architecture/one.recon.md';
    f.write(primary, '# Existing canonical request\n');
    f.seedLegacy({ ...f.item, ...(problem === 'cycle' ? { dependencies: ['TWO'] } : {}) });
    const current = {
      ...f.item,
      id: problem === 'duplicate' ? 'ONE' : problem === 'closed-duplicate' ? 'OLD-1' : 'TWO',
      ownerId: 'architecture',
      recordType: 'capture' as const,
      ...(problem === 'cycle'
        ? { dependencies: ['ONE'] }
        : problem === 'missing-dependency'
          ? { dependencies: ['MISSING'] }
          : {}),
    };
    const native = 'docs/internal/architecture/other.recon.md';
    f.write(native, replaceMarkdownWork('# Existing native record\n', current, native));
    const before = fs.readFileSync(path.join(f.root, f.status)),
      text = fs.readFileSync(path.join(f.root, primary));
    assert.throws(() => planWorkMigration(f.options), /duplicate|unknown native dependency|cyclic/);
    assert(fs.readFileSync(path.join(f.root, f.status)).equals(before));
    assert(fs.readFileSync(path.join(f.root, primary)).equals(text));
    assert.equal(fs.existsSync(path.join(f.root, '.stavel-config/work-migration.json')), false);
  });
}

for (const alreadyClosed of [false, true])
  for (const outcome of ['complete', 'cancelled'] as const) {
    test(
      `legacy ${alreadyClosed ? 'closed' : 'active'} work survives ${outcome} packet ` +
        'archival without JSON rewriting',
      (t) => {
        const f = reviewFixture(t);
        if (alreadyClosed) f.finishPacket(outcome);
        const record = path.posix.relative('docs/internal/architecture', f.planFile);
        const tracker = path.posix.relative(
          'docs/internal/architecture',
          `${path.posix.dirname(f.planFile)}/proof.macro-execution.md`,
        );
        f.seedLegacy({
          ...f.item,
          acceptance: undefined, // This legacy coordination record delegates checks to its actual packet.
          record,
          tracker,
          ...(alreadyClosed
            ? { status: outcome === 'complete' ? 'completed' : 'cancelled', phase: 'closed' }
            : {}),
        });
        const frozen = fs.readFileSync(path.join(f.root, f.status)),
          registry = fs.readFileSync(path.join(f.root, f.registry));
        const historical = fs.readFileSync(path.join(f.root, f.historical));
        applyWorkPlan(planWorkMigration(f.options));
        if (!alreadyClosed) {
          f.finishPacket(outcome);
          if (outcome === 'complete') {
            fs.appendFileSync(
              path.join(f.root, f.planFile),
              '\n<!-- stavel:evidence close -->\n' +
                'Fixture acceptance and review verified.\n<!-- /stavel:evidence close -->\n',
            );
            applyWorkPlan(
              planWorkUpdate(f.options, {
                capabilityId: 'architecture',
                itemId: f.item.id,
                changes: { status: 'completed' },
                completion: 'user-directed',
                source: 'user:fixture',
                expectedRevision: queryWork(f.options, { itemId: f.item.id }).items[0].assessment
                  .workRevision,
              }),
            );
          }
        }
        assert.equal(readWork(f.options).state, 'ready');
        const archive = planPacketArchive({
          root: f.root,
          manifestFile: f.manifestFile,
          config: f.config,
          alignment: f.alignment,
          sourceRoot: process.cwd(),
        });
        applyPlan(archive, { dryRun: true });
        assert.equal(fs.existsSync(path.join(f.root, f.planFile)), true);
        applyPlan(archive);
        const report = readWork(f.options);
        assert.equal(report.state, 'ready', report.issues.join('; '));
        assert.equal(report.items.length, 2);
        assert(
          report.items.some((entry) => entry.item.id === 'OLD-1' && entry.item.historicalReadOnly),
        );
        const closed = report.items.find((entry) => entry.item.id === f.item.id)!;
        assert.equal(fs.existsSync(path.join(f.root, f.planFile)), false);
        if (alreadyClosed) assert(closed.item.record.includes('_archive/'));
        else assert(closed.sourceFile.includes('/_archive/'));
        assert(fs.readFileSync(path.join(f.root, f.status)).equals(frozen));
        assert(fs.readFileSync(path.join(f.root, f.registry)).equals(registry));
        assert(fs.readFileSync(path.join(f.root, f.historical)).equals(historical));
        if (alreadyClosed) {
          const markerPath = path.join(f.root, '.stavel-config/work-migration.json');
          const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
          const aliases = Object.values(marker.locationAliases) as Array<{
            from: { path: string; sha256: string };
            to: { path: string; sha256: string };
            id: string;
          }>;
          assert.equal(aliases.length, 2);
          assert(aliases.every((event) => event.from.sha256 && event.to.sha256));
          const target = path.join(f.root, aliases[0].to.path),
            targetBefore = fs.readFileSync(target);
          fs.appendFileSync(target, '\nTampered closed result.\n');
          assert.equal(readWork(f.options).state, 'invalid');
          fs.writeFileSync(target, targetBefore);
          marker.locationAliases[aliases[0].from.path].to.sha256 = '0'.repeat(64);
          fs.writeFileSync(markerPath, JSON.stringify(marker));
          assert.match(readWork(f.options).issues.join('; '), /checksum/);
        }
      },
    );
  }

test('retained archive location cycles refuse even when event checksums are recomputed', (t) => {
  const f = reviewFixture(t);
  f.finishPacket('cancelled');
  f.seedLegacy({
    ...f.item,
    status: 'cancelled',
    phase: 'closed',
    record: path.posix.relative('docs/internal/architecture', f.planFile),
  });
  applyWorkPlan(planWorkMigration(f.options));
  applyPlan(
    planPacketArchive({
      root: f.root,
      manifestFile: f.manifestFile,
      config: f.config,
      alignment: f.alignment,
      sourceRoot: process.cwd(),
    }),
  );
  const filename = path.join(f.root, '.stavel-config/work-migration.json'),
    marker = JSON.parse(fs.readFileSync(filename, 'utf8'));
  const first = Object.values(marker.locationAliases)[0] as {
    from: { path: string; sha256: string };
    to: { path: string; sha256: string };
  };
  const body = { schemaVersion: 1, packetId: 'cycle', from: first.to, to: first.from };
  marker.locationAliases[first.to.path] = { ...body, id: digest(jsonText(body)) };
  fs.writeFileSync(filename, JSON.stringify(marker));
  assert.match(readWork(f.options).issues.join('; '), /cyclic/);
});
