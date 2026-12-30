import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fixture, write, snapshot, sha } from '../configuration/configuration.fixture.js';
import { replaceMarkdownWork } from '../work/markdown-record.service.js';
import type { WorkItem } from '../work/work.types.js';
import { inspectLegacyReferences, previewLegacyMapping } from './legacy-inventory.service.js';

const status = 'docs/internal/api/status.json',
  record = 'docs/internal/tasks/release.md';
const source = 'docs/internal/api/terms.req.md',
  review = 'docs/internal/review.md';
const issue = {
  provider: 'github',
  id: 'example/tools#2',
  url: 'https://github.com/example/tools/issues/2',
  relationship: 'tracks',
};
const criteria = [
  'Check manifest',
  'Check runtime',
  'Verify archive',
  'Publish only with separate permission and verify registry',
];
const evidence = 'out/candidate.tgz';
const receipt = '.stavel/issues/' + sha('request-a') + '.json';
const proof = { path: evidence, sha256: sha('qualified build') };
const text =
  '# Release terms\n\n<!-- mdcomposer:meta\nkind: requirements\nowner: api\nstate: draft\n' +
  'externalIssues: [' +
  JSON.stringify({ ...issue, id: '2' }) +
  ']\n-->\n\n## Terms\nNo publishing permission.\n';

function setup(t: test.TestContext, markdown = false) {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const item: WorkItem = {
    id: 'TASK-1',
    workType: 'task',
    record: '../tasks/release.md',
    title: 'Release',
    status: 'blocked',
    mode: 'TASK',
    phase: 'verification',
    implementationStatus: 'complete',
    blockers: ['Publish permission outstanding.'],
    nextAction: 'Check registry after authorization.',
    story: markdown ? source : 'terms.req.md',
    acceptance: criteria,
    qualification: proof,
    history: [
      { acceptance: criteria.slice(0, 3), operation: 'create' },
      { changes: { acceptance: criteria }, operation: 'update' },
      { tombstones: [{ ...issue, relationship: 'unlinked' }] },
    ],
  };
  const put = (name: string, value: unknown) => write(root, name, value);
  put('stavel.config.json', {
    schemaVersion: 1,
    workflow: { work: { backend: markdown ? 'markdown' : 'legacy-json' } },
  });
  put(review, 'Keep current requirements and link the existing TASK. No publication.\n');
  put(evidence, 'qualified build');
  put(receipt, {
    schemaVersion: 1,
    state: 'complete',
    reference: issue,
    fingerprint: sha('draft'),
  });
  put(source, text);
  const body = '# Release\n\nOriginal scope retained.\n\n[Terms](../api/terms.req.md#terms)\n';
  const save = (items = [item]) =>
    put(status, {
      schemaVersion: 2,
      capabilityId: 'api',
      title: 'API',
      owner: 'api',
      updated: '2026-12-26',
      items,
    });
  if (markdown) {
    put(
      record,
      replaceMarkdownWork(
        body,
        { ...item, recordType: 'capture', ownerId: 'api', history: item.history! },
        record,
      ),
    );
  } else {
    put(record, body);
    put('docs/internal/work-index.json', {
      schemaVersion: 2,
      capabilities: [{ id: 'api', statusFile: 'api/status.json' }],
    });
    save();
  }
  const inspect = () => inspectLegacyReferences({ root });
  const mapping = () => {
    const inventory = inspect();
    const group = inventory.groups.find((g) => g.source === source)!;
    return {
      root,
      source,
      workId: item.id,
      at: inventory.digest,
      references: group.references.map((e) => e.id),
      destinations: ['docs/internal/design.md', record],
      decision: { ref: review, sha256: inventory.inputs[review]! },
    };
  };
  return { root, item, put, save, inspect, mapping };
}
for (const markdown of [false, true])
  test(
    (markdown ? 'Markdown' : 'status') +
      ' and document bases identify one source and one indirect issue without mutation',
    (t) => {
      const { root, inspect, mapping, put } = setup(t, markdown);
      const before = snapshot(root);
      const report = inspect();
      assert(report.ok, report.findings.join(' '));
      assert.equal(report.groups.length, 1);
      const group = report.groups[0];
      assert.equal(group.classification, 'requirements');
      assert.deepEqual(group.workIds, ['TASK-1']);
      assert.deepEqual(group.references.map((r) => r.base).sort(), [
        'document',
        markdown ? 'repository' : 'status',
      ]);
      assert(
        group.references.some((r) => r.raw === '../api/terms.req.md#terms' && r.anchor === 'terms'),
      );
      assert.equal(report.issues.length, 1);
      assert.equal(report.issues[0].locations.length, 3);
      assert.deepEqual(group.issueKeys, [report.issues[0].key]);
      assert.equal(report.receipts[0].state, 'complete');
      const input = mapping();
      const preview = previewLegacyMapping(input);
      assert.equal(preview.work.id, 'TASK-1');
      assert.deepEqual(preview.work.item.acceptance, criteria);
      assert.deepEqual(preview.work.item.qualification, proof);
      assert.equal(preview.work.item.status, 'blocked');
      assert.equal(preview.work.item.history!.length, 3);
      assert.equal(preview.group.sha256, sha(text));
      assert.equal(preview.sourceText, text);
      assert.match(preview.recordText, /Original scope retained/);
      assert.equal(preview.destinations['docs/internal/design.md'], null);
      assert.equal(preview.destinations[record], report.inputs[record]);
      assert(!('operations' in preview));
      assert.equal(previewLegacyMapping(input).digest, preview.digest);
      assert.throws(
        () => previewLegacyMapping({ ...input, references: input.references.slice(1) }),
        /every incoming/,
      );
      assert.deepEqual(snapshot(root), before);
      put(evidence, 'substitute build');
      assert.throws(() => previewLegacyMapping(input), /stale/);
      assert.match(inspect().findings.join(' '), /qualification proof/);
      put(evidence, 'qualified build');
      put('docs/internal/design.md', 'Unexpected new destination.');
      assert.throws(() => previewLegacyMapping(input), /stale/);
    },
  );

test('local variants retain seed provenance and unsupported mapping inputs cannot propose effects', (t) => {
  const { root, put, inspect, mapping } = setup(t);
  const template = 'docs/internal/local-layout.md';
  put('.stavel.json', {
    product: 'stavel',
    format: 3,
    framework_path: 'docs/internal',
    track: 'existing',
    entrypoint: 'AGENTS.md',
    files: {},
    delivery_profile: 'lean',
    repository_templates: {
      [template]: {
        source: 'docs/internal/templates/design/story.template.md',
        seed_sha256: sha('seed'),
      },
    },
  });
  put(template, '# Custom structure\n\nLocal edited variant.\n');
  put(review, '## Other\nReal prose.\n## Mapping\nTODO\n');
  const before = snapshot(root);
  const report = inspect();
  const retained = report.groups.find((g) => g.source === template)!;
  assert.equal(retained.classification, 'template');
  assert.equal(retained.references[0].from, '.stavel.json');
  const input = mapping();
  assert.throws(
    () =>
      previewLegacyMapping({ ...input, decision: { ...input.decision, ref: review + '#mapping' } }),
    /decision/,
  );
  assert.throws(
    () => previewLegacyMapping({ ...input, decision: { ref: source, sha256: sha(text) } }),
    /circular/,
  );
  assert.throws(() => previewLegacyMapping({ ...input, workId: 'other' }), /identity/);
  assert.throws(() => previewLegacyMapping({ ...input, ...{ apply: true } }), /read-only/);
  assert.deepEqual(snapshot(root), before);
});

test('opaque locators, conflicting owners, missing archives and duplicate records cannot advance', (t) => {
  const { inspect, item, save, put, mapping } = setup(t);
  item.story = { ref: 'terms.req.md', base: 'unknown' };
  put('terms.req.md', text);
  save();
  const unknown = inspect();
  assert.equal(unknown.ok, false);
  assert.deepEqual(unknown.unresolved[0].candidates, [source, 'terms.req.md']);
  item.story = 'terms.req.md';
  save();
  put(source, text.replace('owner: api', 'owner: other'));
  assert.match(inspect().findings.join(' '), /conflicting document/);
  put(source, text);
  save([item, { ...item, id: 'TASK-2' }]);
  assert.match(inspect().findings.join(' '), /multiple work/);
  assert.throws(() => previewLegacyMapping(mapping()), /findings/);
  item.story = '../_archive/old.story.md';
  save();
  assert.match(inspect().findings.join(' '), /missing or excluded/);
  item.story = '../../../../escape.story.md';
  save();
  assert.match(inspect().findings.join(' '), /unsafe/);
  item.story = 'terms.req.md#terms';
  save();
  put(source, text + '## Terms\nCompeting scope.\n');
  assert.match(inspect().findings.join(' '), /ambiguous heading/);
});
test('sole narrative, external input and unresolved receipt remain distinct from authored authority', (t) => {
  const { inspect, item, put, save } = setup(t);
  item.story = issue.url;
  save();
  put(
    'docs/internal/story.md',
    '# Standalone\n\n<!-- mdcomposer:meta\nkind: story\n-->\n\nUnmatched commitment.',
  );
  put(receipt, { schemaVersion: 1, state: 'pending', fingerprint: sha('old') });
  const result = inspect();
  assert.equal(result.groups.find((g) => g.source === issue.url)!.classification, 'external');
  assert.match(result.findings.join(' '), /sole or unmatched/);
  assert.match(result.findings.join(' '), /unresolved legacy receipt/);
});
test('old packet root locators pin original membership and design proof without replay', (t) => {
  const { root, inspect, put } = setup(t);
  const home = 'docs/internal/api/execution/past';
  const legacy = home + '/context.md',
    slice = home + '/verify.md',
    macro = home + '/macro.md';
  const pin = { path: source, sha256: sha(text) };
  put(legacy, '# Context\n\nRetain the original [release task](../../../tasks/release.md).\n');
  put(macro, '# Progress\n');
  const state = {
    schemaVersion: 1,
    packetId: 'past',
    sliceId: 'verify',
    status: 'planned',
    evidence: [],
    checks: [
      {
        id: 'gate',
        required: true,
        state: 'unavailable',
        description: 'Verify package.',
        evidence: 'Pending.',
      },
    ],
  };
  put(slice, '<!-- stavel:execution\n' + JSON.stringify(state) + '\n-->\n');
  put(home + '/packet.manifest.json', {
    schemaVersion: 1,
    id: 'past',
    ownerPath: 'docs/internal/api',
    designs: [pin],
    review: { kind: 'design-selection', source, sha256: pin.sha256 },
    slices: [{ id: 'verify', path: slice, dependencies: [] }],
    prerequisiteEvidence: {},
    macro,
    stories: [legacy],
  });
  const before = snapshot(root);
  const result = inspect();
  assert(result.ok, result.findings.join(' '));
  const group = result.groups.find((g) => g.source === legacy)!;
  assert.equal(group.classification, 'packet-member');
  assert.equal(group.references[0].base, 'repository');
  assert.equal(group.references[0].schema, 'packet-v1');
  assert.deepEqual(group.workIds, ['TASK-1']);
  assert.deepEqual(snapshot(root), before);
  put(source, text + 'Changed meaning.\n');
  assert.match(inspect().findings.join(' '), /design changed/);
});

test('incomplete archive inventory refuses before a mapping decision', (t) => {
  const { root, put, inspect } = setup(t);
  const file = 'docs/internal/_archive/archive.story.md';
  put(file, text);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  git('add', file);
  git('update-index', '--skip-worktree', file);
  fs.unlinkSync(path.join(root, file));
  assert.throws(inspect, /incomplete.*inventory/i);
});

test('malformed history, claims and conflicting story fields block checked previews', (t) => {
  const { item, save, inspect, mapping, root } = setup(t);
  const input = mapping();
  for (const patch of [
    { history: [{ tombstones: { bad: true } }] },
    { associations: 'unresolved' },
    { qualification: { path: 'absent.tgz', sha256: null } },
    { qualification: { path: 'absent.tgz' } },
    { qualification: { sourceHashes: { 'absent.tgz': null } } },
    { story: { ref: 'terms.req.md', path: 'different.story.md', base: 'status' } },
  ]) {
    save([{ ...item, ...patch }]);
    const before = snapshot(root);
    assert.equal(inspect().ok, false);
    assert.throws(() => previewLegacyMapping({ ...input, at: inspect().digest }), /findings/);
    assert.deepEqual(snapshot(root), before);
  }
});
test('explicit issue declarations refuse malformed or conflicting keys and unsafe locators', (t) => {
  const { put, inspect, mapping } = setup(t);
  for (const raw of [
    'badValue',
    ...[
      'https://example.com/foo',
      issue.url + '?access_token=secret',
      issue.url.replace('github.com', 'github.com.evil.com'),
      issue.url.replace('https', 'http'),
      issue.url.replace('issues', 'pull'),
    ].map((url) =>
      JSON.stringify([{ provider: 'github', project: 'example/tools', id: '2', url }]),
    ),
  ]) {
    put(source, text.replace(/externalIssues: .*/, 'externalIssues: ' + raw));
    assert.match(inspect().findings.join(' '), /issue/);
    assert.throws(() => previewLegacyMapping(mapping()), /findings/);
  }
  put(source, text + '\nMention https://github.com/example/tools/issues/34 only.\n');
  const inventory = inspect();
  assert(inventory.ok);
  assert.equal(inventory.issues.find((i) => i.id === '34')!.locations[0].provenance, 'candidate');
});
test('document identity, late story selection and binary source bytes qualify the preview', (t) => {
  const { put, inspect, mapping, item, save } = setup(t);
  for (const value of ['owner: [other]', 'workId: [TASK-2]', 'requestId: [missing]']) {
    put(source, text.replace('owner: api', value));
    assert.match(inspect().findings.join(' '), /malformed identity/);
  }
  put(source, text + '\n[Document](../bad.pdf)\n');
  assert.match(inspect().findings.join(' '), /linked source/);
  put('docs/internal/bad.pdf', 'reviewed');
  const input = mapping();
  assert(previewLegacyMapping(input).ok);
  put('docs/internal/bad.pdf', 'different');
  assert.throws(() => previewLegacyMapping(input), /stale/);
  delete item.story;
  save();
  put(source, text + '\n[missing][absent]\n');
  put(
    'docs/internal/z.story.md',
    text.replace('kind: requirements', 'kind: story\nstoryPath: ' + source),
  );
  assert.match(inspect().findings.join(' '), /unresolved Markdown reference/);
});
test('tracked packet deletion or directory substitution refuses inventory, unrelated deletion is allowed', (t) => {
  const { root, put, inspect } = setup(t);
  const file = 'docs/internal/api/packet.manifest.json',
    other = 'docs/internal/notes.txt';
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  put(file, { stories: [] });
  put(other, 'ordinary input');
  git('init', '-q');
  git('add', file, other);
  fs.unlinkSync(path.join(root, other));
  assert(inspect().ok);
  fs.unlinkSync(path.join(root, file));
  assert.throws(inspect, /incomplete.*inventory/i);
  fs.mkdirSync(path.join(root, file));
  assert.throws(inspect, /incomplete.*inventory/i);
});
