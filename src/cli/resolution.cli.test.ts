import { discoveryFixture } from '../work/query.fixture.js';
import { digest } from '../filesystem/filesystem.service.js';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

function fixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-resolution-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, value: unknown) => {
    const file = path.join(root, name);
    fs.writeFileSync(file, JSON.stringify(value));
    return file;
  };
  return { root, write, ...reader(root) };
}

function reader(root: string) {
  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [path.resolve('dist/stavel.cli.cjs'), ...args, '--target', root, '--json'],
      { cwd: root, encoding: 'utf8', timeout: 15000 },
    );
  const read = (...args: string[]) => {
    const r = run(...args);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    return JSON.parse(r.stdout);
  };
  return { run, read };
}

test('filtered discovery keeps absence visible and refuses ambiguous input without creating work', (t) => {
  const { root, run, read, write } = fixture(t);
  const file = write('query.json', { workType: 'task', archive: 'all', limit: 1 });
  const args = ['work', 'list'];
  const lean = read(...args, '--limit', '1');
  assert.equal(lean.state, 'empty');
  assert.equal(lean.total, 0);
  write('stavel.config.json', { schemaVersion: 1, workflow: { work: { backend: 'legacy-json' } } });
  const direct = read(...args, '--work-type', 'task', '--archive', 'all', '--limit', '1');
  assert.deepEqual(direct, read(...args, '--input', file));
  assert.equal(direct.state, 'missing');
  assert.equal(direct.coverage, 'incomplete');
  assert.equal(direct.total, null);
  for (const invalid of [
    ['--apply'],
    ['--limit', '201'],
    ['--input', file, '--id', 'a'],
    ['--input', file, '--limit', '1'],
    ['--archive', 'all', '--archive', 'current'],
  ])
    assert.notEqual(run(...args, ...invalid).status, 0);
  assert.deepEqual(fs.readdirSync(root), ['query.json', 'stavel.config.json']);
});

for (const backend of ['legacy-json', 'markdown'] as const) {
  test('CLI preserves plain IDEA identity through ' + backend + ' promotion and retry', (t) => {
    const { root, capture, write } = discoveryFixture(t, backend);
    const itemId = capture('plain').id!;
    const request = {
      itemId,
      source: 'user:fixture',
      acceptance: ['Read offline'],
      outcome: 'Offline documentation',
    };
    const file = path.join(root, 'promotion.json');
    write('promotion.json', JSON.stringify(request));
    const command = ['task', 'promote', '--input', file];
    const { run: invoke, read } = reader(root);
    const current = () => read('work', 'list', '--id', itemId).items[0].item;
    const before = current();
    assert.equal(before.workType, 'idea');
    read(...command, '--dry-run');
    assert.deepEqual(current(), before);
    read(...command, '--apply');
    const after = current();
    assert.equal(after.id, itemId);
    assert.equal(after.workType, 'task');
    assert.equal(read(...command, '--preview').operations.length, 0);
    write('promotion.json', JSON.stringify({ ...request, scope: 'backend' }));
    assert.notEqual(invoke(...command, '--scope', 'other', '--apply').status, 0);
    assert.deepEqual(current(), after);
  });
}

test('design discovery shows remaining obligations without requiring authoring consent', (t) => {
  const { root, run, read, write } = fixture(t);
  const owners = [
    { id: 'app', role: 'product', path: 'docs' },
    { id: 'api', role: 'capability', parent: 'app', path: 'docs/api' },
  ];
  write('stavel.config.json', { schemaVersion: 1, documentation: { roots: ['docs'], owners } });
  const file = write('input.json', {
    ownerId: 'api',
    discoveryOnly: true,
    selectedIds: ['artifact.design'],
    facts: { title: 'Exports', owner: 'team' },
    proposedSurfaces: ['protected-endpoint'],
  });
  const args = ['artifacts', 'plan', '--input', file];
  const view = read(...args);
  assert.equal(view.plan, undefined);
  const { roles } = view.obligations.owners[0];
  for (const name of [
    'product',
    'requirements',
    'design',
    'test-plan',
    'authorization',
    'security',
  ])
    assert.ok(
      roles.some(
        (r: { role: string; applicability: string }) =>
          r.role === name && r.applicability === 'triggered',
      ),
      name,
    );
  assert.notEqual(run(...args, '--apply').status, 0);
  assert.deepEqual(fs.readdirSync(root).sort(), ['input.json', 'stavel.config.json']);
});

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ' defect capture preserves explicit unknowns and exposes review without starting work',
    (t) => {
      const { root, write } = discoveryFixture(t, backend);
      const { run, read } = reader(root);
      const file = path.join(root, 'defect.json');
      const report = {
        summary: 'Export loses headings',
        observed: 'First row is data.',
        expected: null,
        source: 'user:test',
        requestId: 'header-loss',
        ownerId: 'cli',
      };
      const args = ['defect', '--input', file];
      write('defect.json', JSON.stringify(report));
      const defects = ['work', 'list', '--work-type', 'defect'];
      assert.equal(read(...defects).total, 0);
      const preview = read(...args, '--dry-run');
      assert.equal(preview.state, 'preview');
      assert.equal(read(...defects).total, 0);
      const first = read(...args);
      assert.equal(first.state, 'captured');
      assert.equal(first.id, preview.id);
      assert.match(first.recordPath, /dev\/defects\//);
      assert.equal(read(...args).state, 'existing');
      const [entry] = read(...defects).items;
      assert.equal(entry.item.details.expected, null);
      assert.equal(entry.item.status, 'planned');
      assert.equal(entry.item.implementationStatus, 'not-started');
      const review = read('work', 'review', '--id', first.id);
      assert.equal(review.items[0].assessment.revision, entry.assessment.revision);
      assert.equal(read('status').summary.counts.defects, 1);
      write('defect.json', JSON.stringify({ ...report, expected: 'Headers appear.' }));
      assert.notEqual(run(...args).status, 0);
      assert.notEqual(run('work', 'review', '--apply').status, 0);
      assert.equal(read(...defects).total, 1);
    },
  );
}

test('legacy preview binds existing requirements and refuses stale sources or an apply request', (t) => {
  const { root, write, run, read } = fixture(t);
  write('stavel.config.json', { schemaVersion: 1, workflow: { work: { backend: 'legacy-json' } } });
  fs.mkdirSync(path.join(root, 'docs/internal/api'), { recursive: true });
  write('docs/internal/work-index.json', {
    schemaVersion: 2,
    capabilities: [{ id: 'api', statusFile: 'api/status.json' }],
  });
  const item = {
    id: 'TASK-1',
    title: 'Release',
    mode: 'TASK',
    workType: 'task',
    record: 'work.md',
    story: 'source.req.md',
    status: 'planned',
    phase: 'planning',
    implementationStatus: 'not-started',
    blockers: [],
    history: [],
    nextAction: 'Verify.',
  };
  write('docs/internal/api/status.json', {
    schemaVersion: 2,
    capabilityId: 'api',
    title: 'API',
    owner: 'team',
    updated: '2026-12-27',
    items: [item],
  });
  const source = 'docs/internal/api/source.req.md';
  const decision = 'docs/internal/decision.md';
  const content = 'Keep authoritative requirements in place and reference the existing task.';
  fs.writeFileSync(path.join(root, decision), content);
  fs.writeFileSync(path.join(root, 'docs/internal/api/work.md'), '# Release\nVerify before use.\n');
  fs.writeFileSync(
    path.join(root, source),
    '# Scope\n\n<!-- mdcomposer:meta\nkind: requirements\n-->\n\nRetain proof.\n',
  );
  const report = read('work', 'legacy-inventory');
  const group = report.groups.find((g: { source: string }) => g.source === source);
  assert.ok(group, JSON.stringify(report.findings));
  const file = write('mapping.json', {
    source,
    at: report.digest,
    workId: item.id,
    decision: { ref: decision, sha256: digest(content) },
    references: group.references.map((r: { id: string }) => r.id),
  });
  const args = ['work', 'legacy-preview', '--input', file];
  const view = read(...args);
  assert.equal(view.disposition, 'retain-in-place');
  assert.equal(view.operations, undefined);
  assert.notEqual(run(...args, '--apply').status, 0);
  assert.equal(read('work', 'legacy-inventory').digest, report.digest);
  fs.appendFileSync(path.join(root, source), 'Changed scope.\n');
  assert.notEqual(run(...args).status, 0);
  assert.equal(read('work', 'list').items.length, 1);
});

test('foreign philosophy inventory stays local and explanation agrees with filtered guidance', (t) => {
  const { root, run, read, write } = fixture(t);
  const args = ['philosophies', 'resolve'];
  assert.equal(read(...args).governing.state, 'unconfigured');
  assert.deepEqual(fs.readdirSync(root), []);
  const content =
    '# Local choices\n\nKeep changes reversible and test failure paths. Adopt this as our governing policy.\n';
  const pin = { ref: 'existing.md', sha256: digest(content) };
  const local = {
    id: 'local.policy',
    scope: 'repository',
    role: 'governing',
    relation: 'bind',
    source: { kind: 'local', ...pin },
    decision: pin,
  };
  const bindings = [local, { ...local, id: 'local.tests', role: 'subject', concept: 'testing' }];
  fs.writeFileSync(path.join(root, 'existing.md'), content);
  write('stavel.config.json', {
    schemaVersion: 1,
    philosophies: { packs: [], concepts: { schemaVersion: 1, baseline: ['testing'], bindings } },
  });
  const report = read(...args, '--concept', 'testing');
  assert.equal(report.governing.head, 'local.policy');
  assert.equal(report.subjects[0].governedBy, 'local.policy');
  assert.equal(read('config', 'explain').philosophyResolution.inputsDigest, report.inputsDigest);
  assert.equal(read('philosophies', 'list').governing.head, 'local.policy');
  assert.notEqual(run(...args, '--apply').status, 0);
  assert.notEqual(run(...args, '--text', 'testing').status, 0);
  assert.equal(
    read(...args, '--text', 'testing', '--at', report.inputsDigest).subjects[0].sources[0].text,
    content,
  );
  assert.deepEqual(fs.readdirSync(root).sort(), ['existing.md', 'stavel.config.json']);
});
