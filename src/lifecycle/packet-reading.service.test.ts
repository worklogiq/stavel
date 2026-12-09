import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { locateDistribution } from '../distribution/distribution.service.js';
import { applyPlan } from '../migration/migration.service.js';
import type { ExecutionPacketOptions } from './lifecycle.types.js';
import { planPacketArchive } from './packet-archive.service.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { planSliceTransition } from './slice-transition.service.js';

const alignment = { confirmed: true, instruction: 'user:fixture:versioned-packet' };
function fixture(t: test.TestContext) {
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-versioned-packet-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const config = structuredClone(locateDistribution().config);
  // Qualify retained versioned packets with their explicitly selected typed roles.
  config.documentation!.naming = { shape: 'typed', identifierCase: 'kebab' };
  config.workflow!.definitions!.artifacts!['artifact.execution-slice'].kind = 'execution-prompt';
  config.workflow = {
    ...config.workflow,
    work: { participation: 'on-demand', backend: 'markdown' },
    packets: { referenceMode: 'versioned' },
  };
  fs.writeFileSync(
    path.join(root, 'design.md'),
    '# Accepted design\n\nKeep the required atomic mechanism.\n',
  );
  const options: ExecutionPacketOptions = {
    root,
    packetId: 'bounded',
    ownerPath: 'docs/internal/architecture',
    title: 'Bounded reliable change',
    owner: 'maintainer',
    designs: ['design.md'],
    config,
    alignment,
    stories: false,
    slices: [
      {
        id: 'one',
        title: 'First coherent result',
        objective: 'Preserve the atomic mechanism',
        endpoint: 'The atomic behavior works',
        checks: ['Actual behavior preserves the design'],
      },
    ],
  };
  return {
    root,
    config,
    options,
    manifest: 'docs/internal/architecture/execution/bounded/packet.manifest.json',
  };
}
function progress(f: ReturnType<typeof fixture>) {
  applyPlan(
    planSliceTransition({
      root: f.root,
      manifestFile: f.manifest,
      sliceId: 'one',
      status: 'in-progress',
      alignment,
    }),
  );
  const record = readExecutionPacket(f.root, f.manifest).manifest.slices[0]!.path;
  fs.appendFileSync(
    path.join(f.root, record),
    '\n## Observed evidence\n\n<!-- stavel:evidence actual -->\n' +
      'Initial regression failed. Fixed staging before commit.\n' +
      'All behavior checks passed; independent review passed.\n<!-- /stavel:evidence actual -->\n',
  );
  const evidence = `${record}#stavel-evidence=actual`;
  return { record, evidence };
}
function complete(f: ReturnType<typeof fixture>, evidence: string) {
  applyPlan(
    planSliceTransition({
      root: f.root,
      manifestFile: f.manifest,
      sliceId: 'one',
      status: 'complete',
      alignment,
      result: 'Actual atomic behavior verified',
      evidence: [evidence],
      checks: [{ id: 'check-1', required: true, state: 'passed', evidence }],
      review: { state: 'passed', source: evidence },
    }),
  );
}

test('new packet stores the graph once in its plan and snapshots uncommitted design through checked effects', (t) => {
  const f = fixture(t),
    prepared = planExecutionPacket(f.options);
  assert.equal(prepared.manifest!.schemaVersion, 2);
  assert.equal(fs.existsSync(path.join(f.root, '.stavel-config')), false);
  assert.equal(prepared.manifest!.designs[0]!.reference!.kind, 'object');
  assert.ok(
    prepared.plan!.operations.some((op) => op.path.startsWith('.stavel-config/evidence/sha256/')),
  );
  applyPlan(prepared.plan!);
  const stored = JSON.parse(fs.readFileSync(path.join(f.root, f.manifest), 'utf8'));
  assert.equal(Object.hasOwn(stored, 'slices'), false);
  const packet = readExecutionPacket(f.root, f.manifest);
  assert.equal(packet.manifest.slices.length, 1);
  assert.match(packet.manifest.slices[0]!.path, /\.execution-prompt\.md$/);
  assert.equal(packet.manifest.slices[0]!.dependencies.length, 0);
  fs.writeFileSync(path.join(f.root, 'design.md'), '# Later canonical design\n');
  assert.deepEqual(readExecutionPacket(f.root, f.manifest).ready, ['one']);
  fs.appendFileSync(path.join(f.root, packet.manifest.plan!), '\n<!-- stavel:delivery v1 -->\n');
  assert.throws(
    () => readExecutionPacket(f.root, f.manifest),
    /exactly one canonical delivery graph/,
  );
});

test('inline evidence closes without a verification file, permits surrounding prose and seals actual results', (t) => {
  const f = fixture(t);
  applyPlan(planExecutionPacket(f.options).plan!);
  const { record, evidence } = progress(f);
  const before = fs.readFileSync(path.join(f.root, record));
  assert.throws(
    () =>
      planSliceTransition({
        root: f.root,
        manifestFile: f.manifest,
        sliceId: 'one',
        status: 'complete',
        alignment,
        result: 'Not actually verified',
        evidence: [evidence],
        checks: [{ id: 'check-1', required: true, state: 'failed', evidence }],
        review: { state: 'passed', source: evidence },
      }),
    /completion requires/,
  );
  assert.deepEqual(fs.readFileSync(path.join(f.root, record)), before);
  complete(f, evidence);
  const closed = readExecutionPacket(f.root, f.manifest);
  assert.equal(closed.closed, true);
  assert.equal(closed.states[0]!.sourceReferences![evidence]!.kind, 'section');
  const final = fs.readFileSync(path.join(f.root, record), 'utf8');
  fs.appendFileSync(path.join(f.root, record), '\nNext action: archive the completed slice.\n');
  assert.equal(readExecutionPacket(f.root, f.manifest).closed, true);
  fs.writeFileSync(
    path.join(f.root, record),
    final.replace('Initial regression failed.', 'No failure occurred.'),
  );
  assert.throws(() => readExecutionPacket(f.root, f.manifest), /integrity mismatch/);
  fs.writeFileSync(path.join(f.root, record), final);
  const pin = closed.states[0]!.sourceHashes![evidence];
  applyPlan(
    planPacketArchive({ root: f.root, manifestFile: f.manifest, config: f.config, alignment }),
  );
  const archivedFile = f.manifest.replace(
    'docs/internal/architecture/',
    'docs/internal/_archive/architecture/',
  );
  const archived = readExecutionPacket(f.root, archivedFile);
  assert.equal(archived.closed, true);
  const archivedEvidence = archived.states[0]!.evidence[0]!;
  assert.match(archivedEvidence, /_archive\/architecture/);
  assert.equal(archived.states[0]!.sourceHashes![archivedEvidence], pin);
  assert.equal(
    fs
      .readdirSync(path.dirname(path.join(f.root, archivedFile)))
      .some((name) => name.endsWith('.verification.md')),
    false,
  );
});

test('versioned dependencies bind actual completed state and proof while ignoring unrelated prose edits', (t) => {
  const f = fixture(t);
  applyPlan(planExecutionPacket(f.options).plan!);
  const { record, evidence } = progress(f);
  complete(f, evidence);
  const dependent = {
    ...f.options,
    packetId: 'dependent',
    slices: [{ ...f.options.slices[0]!, id: 'consumer', dependencies: ['bounded/one'] }],
    prerequisiteEvidence: { 'bounded/one': record },
  };
  applyPlan(planExecutionPacket(dependent).plan!);
  const dependentFile = f.manifest.replace('/bounded/', '/dependent/');
  assert.deepEqual(readExecutionPacket(f.root, dependentFile).ready, ['consumer']);
  fs.appendFileSync(path.join(f.root, record), '\nUnrelated handoff note.\n');
  assert.deepEqual(readExecutionPacket(f.root, dependentFile).ready, ['consumer']);
  applyPlan(
    planPacketArchive({ root: f.root, manifestFile: f.manifest, config: f.config, alignment }),
  );
  const rechecked = readExecutionPacket(f.root, dependentFile);
  assert.deepEqual(rechecked.ready, ['consumer']);
  assert.match(rechecked.manifest.prerequisiteEvidence['bounded/one']!.path, /_archive/);
});
