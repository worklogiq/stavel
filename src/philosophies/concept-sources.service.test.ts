import test from 'node:test';
import assert from 'node:assert/strict';
import { planCompose } from '@worklogiq/mdcomposer';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { philosophyIncludeTarget, philosophyEnvelope } from './philosophy-composition.service.js';
import { philosophyLockPath } from './philosophy-lock.service.js';
import { resolvePhilosophies } from './concept-resolution.service.js';
import { fixture, subject } from './concept.fixture.js';
import type { ConceptBinding } from './concept.types.js';

test('a heading and placeholder cannot establish applicable specialist guidance', (t) => {
  const { root, write, configure } = fixture(t);
  configure({
    schemaVersion: 1,
    baseline: ['testing'],
    mode: 'enforce',
    bindings: [subject('testing')],
  });
  for (const stub of ['TBD', '{{PLACEHOLDER}}', '<!-- to write -->', 'TODO: verify later', '']) {
    write('CONTRIBUTING.md', '## Tests\n' + stub + '\n## Other\nRun unrelated checks.\n');
    const result = resolvePhilosophies({ root, stage: 'design' });
    assert.equal(result.gate.result, 'blocked');
    assert.deepEqual(result.unresolvedSources, ['testing']);
    assert.equal(result.subjects[0].state, 'unavailable');
  }
  write('CONTRIBUTING.md', '## Tests\nExercise denied access through the public command.\n');
  assert.equal(resolvePhilosophies({ root, stage: 'design' }).gate.result, 'satisfied');
});

test('offline locked pack, inheritance, scoped refinement and conflicting authorities', (t) => {
  const { root, write, configure } = fixture(t);
  const id = 'example.rules',
    version = '1.0.0',
    revision = 'a'.repeat(40);
  const manifest = jsonText({
    schemaVersion: 1,
    id,
    version,
    ownership: { notice: 'Synthetic standards.' },
    documents: [
      {
        id: 'intent',
        path: 'intent.md',
        subjects: ['intent'],
        applicability: [],
        supportingDocuments: [],
      },
    ],
  });
  const manifestSha256 = digest(manifest);
  const cachePath = 'tools/vendor/philosophies/' + id + '/' + manifestSha256;
  write(cachePath + '/philosophy-pack.json', manifest);
  const target = 'governance.md';
  const content = 'Keep user data private and make failures diagnosable.\n';
  write(cachePath + '/intent.md', content);
  const include = philosophyIncludeTarget(target, cachePath + '/intent.md');
  write(target, '# Governance\n\n<!-- @include(' + include + ') -->\n');
  const composed = planCompose({ root, inputs: [target], operations: ['include'] }).changes[0]
    .content;
  write(target, composed);
  const managedSha256 = philosophyEnvelope(composed, include).sha256;
  const pack = {
    id,
    version,
    source: { revision, ref: 'main', repository: 'example/rules' },
    manifestSha256,
    cachePath,
    contentHashes: { 'intent.md': digest(content) },
    selections: [{ id: 'intent', target, managedSha256 }],
  };
  const lock = (pin: string) =>
    write(
      philosophyLockPath,
      jsonText({
        schemaVersion: 1,
        packs: [{ ...pack, source: { ...pack.source, revision: pin } }],
      }),
    );
  lock(revision);
  const scope = 'packages/api';
  const options = { root, stage: 'review', scope };
  const org: ConceptBinding = {
    id: 'org.intent',
    role: 'governing',
    scope: 'org',
    relation: 'bind',
    source: { kind: 'pack', lock: id, subject: 'intent', revision },
    decision: write('a1.md', 'Select reviewed pack subject.'),
  };
  const repo: ConceptBinding = {
    id: 'repo.intent',
    scope: 'repository',
    role: 'governing',
    relation: 'inherit',
    parent: org.id,
    decision: write('a2.md', 'Inherit selected organizational intent.'),
  };
  const api: ConceptBinding = {
    id: 'api.intent',
    scope,
    role: 'governing',
    relation: 'refine',
    parent: repo.id,
    source: {
      kind: 'local',
      ...write('handbook.md', '## API\nUse opaque request IDs and test that logs omit payloads.\n'),
      ref: 'handbook.md#api',
    },
    decision: {
      ...write('a3.md', 'Request IDs preserve diagnosis and privacy.'),
      compatibility: 'compatible',
    },
  };
  write('CONTRIBUTING.md', '## Tests\nCheck observable behavior.\n');
  const save = (entries = [api, org, repo]) =>
    configure({
      schemaVersion: 1,
      mode: 'enforce',
      baseline: ['testing', 'verification'],
      bindings: [...entries, subject('testing'), subject('verification')],
    });
  save();
  const first = resolvePhilosophies({ ...options, limit: 1 });
  const sibling = () => resolvePhilosophies({ ...options, scope: 'packages/web' }).inputsDigest;
  const before = sibling();
  assert.deepEqual(first.diagnostics, []);
  assert.equal(first.governing.head, api.id);
  assert.deepEqual(
    first.governing.lineage.map((x) => x.id),
    [org.id, repo.id, api.id],
  );
  assert.match(first.governing.lineage[0].text!, /data private/);
  assert.match(first.governing.lineage[2].text!, /omit payloads/);
  const log = ({ requestId }: { requestId: string; payload: string }) => ({ requestId });
  const event = { requestId: 'r-90', payload: 'confidential' };
  assert.deepEqual(log(event), { requestId: event.requestId });
  assert.ok(first.nextCursor);
  const second = resolvePhilosophies({ ...options, cursor: first.nextCursor });
  assert.deepEqual(second.governing, first.governing);
  assert.equal(second.subjects[0].governingRevision, first.governing.revision);
  const filtered = resolvePhilosophies({
    ...options,
    concept: 'testing',
    text: 'api.intent',
    at: first.inputsDigest,
  });
  assert.deepEqual(filtered.governing, first.governing);
  api.source = {
    kind: 'local',
    ...write('handbook.md', '## API\nOmit payloads and secrets. Use opaque IDs.'),
  };
  save();
  assert.notEqual(resolvePhilosophies(options).inputsDigest, first.inputsDigest);
  assert.equal(sibling(), before);
  assert.throws(() => resolvePhilosophies({ ...options, cursor: first.nextCursor! }), /stale/);
  const d7 = resolvePhilosophies(options);
  const next = 'b'.repeat(40);
  lock(next);
  assert.equal(resolvePhilosophies(options).governing.state, 'unavailable');
  org.source = { kind: 'pack', lock: id, subject: 'intent', revision: next };
  save();
  assert.notEqual(sibling(), before);
  assert.throws(() => resolvePhilosophies({ ...options, at: d7.inputsDigest }), /Stale/);
  assert.equal(resolvePhilosophies(options).governing.state, 'effective');
  for (const entries of [
    [
      org,
      repo,
      {
        ...api,
        source: { kind: 'local' as const, ...write('other.md', 'Log full public payloads.') },
        decision: {
          ...write('conflict.md', 'Owner identified conflict.'),
          compatibility: 'conflicting' as const,
        },
      },
    ],
    [org, { ...org, id: 'other.root' }],
    [org, { ...repo, parent: api.id }, api],
  ]) {
    save(entries);
    const result = resolvePhilosophies({ ...options, concept: 'testing' });
    assert.equal(result.governing.state, 'conflicting');
    assert.equal(result.governing.head, null);
    assert.equal(result.gate.result, 'blocked');
    assert.equal(result.governing.lineage.length, entries.length);
  }
  save();
  write(cachePath + '/intent.md', content + 'Drift.');
  assert.equal(resolvePhilosophies(options).governing.state, 'unavailable');
});
