import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fixture, snapshot, write, sha } from '../configuration/configuration.fixture.js';
import { jsonText, targetRoot } from '../filesystem/filesystem.service.js';
import { resolveArtifactObligations } from './artifact-obligations.service.js';
import { previewArtifacts } from './artifact-preview.service.js';
import { artifactBaselineDefinitions, loadArtifactCatalog } from './artifact-catalog.service.js';
import type { ArtifactPreviewOptions } from './artifact.types.js';

const shared = 'docs/api/shared.md';
const accepted =
  '# Exports\n\n<!-- mdcomposer:meta\nkind: design\nstate: accepted\nacceptance: maintainer-17\n-->\n';
const body =
  accepted +
  '\n## Intent\nPeople can export their records.\n## Outcomes\nRefuse cross-account data.\n' +
  '## Mechanism\nCheck ownership before streaming. This bounds server memory.\n' +
  '### Verification and slices\nRun a denied request and compare client bytes.\n' +
  '## Verification\nIndependent account must receive no bytes.\n' +
  '## Boundary\nAPI has no interactive view.\n' +
  '## Diagram\n~~~mermaid\ngraph LR\nClient-->API\n~~~\nClient requests data from the API.\n';
function setup(t: test.TestContext) {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  write(root, shared, body);
  const options: ArtifactPreviewOptions = {
    root,
    ownerId: 'api',
    owners: [
      { id: 'p', path: 'docs', role: 'product' },
      {
        id: 'api',
        path: 'docs/api',
        role: 'capability',
        parent: 'p',
        declaration: {
          schemaVersion: 1,
          id: 'api',
          parent: 'p',
          maturity: 'active',
          roles: {
            product: { ref: shared + '#intent' },
            requirements: { ref: shared + '#outcomes' },
            design: { ref: shared + '#mechanism' },
            'test-plan': { ref: shared + '#verification' },
            'architecture-diagrams': { ref: shared + '#diagram' },
          },
          applicability: {
            ui: { state: 'inapplicable', source: shared + '#boundary', reason: 'API only' },
          },
        },
      },
    ],
    selectedIds: ['artifact.design'],
    alignment: { confirmed: true, instruction: 'Exercise disposable export fixture.' },
    facts: { title: 'Exports', owner: 'API maintainers' },
  };
  return { options, root, directory };
}
for (const [role, alias, other, signal] of [
  ['architecture', 'architecture-diagrams', 'architecture-diagram', 'async'],
  ['ui', 'interface', 'ui', 'browser-ui'],
]) {
  test(
    role + ' aliases reject conflicting declarations and share a single inherited obligation',
    (t) => {
      const { options, root } = setup(t);
      const before = snapshot(root);
      const [product, owner] = options.owners!;
      const declaration = owner.declaration!;
      const binding = { ref: shared + '#diagram' };
      declaration.roles = { [alias]: binding, [other]: { ref: shared + '#boundary' } };
      const denial = {
        state: 'inapplicable' as const,
        reason: 'No flow',
        source: shared + '#boundary',
      };
      declaration.applicability = { [alias]: denial };
      const preview = () => previewArtifacts({ ...options, surfaces: [signal] });
      assert.throws(preview, /duplicate role/);
      declaration.roles = { [other]: binding };
      declaration.applicability[other] = denial;
      assert.throws(preview, /duplicate applicability/);
      declaration.applicability = { [alias]: denial };
      const rows = preview().obligations.owners[0].roles;
      assert.equal(rows.find((r) => r.role === role)!.applicability, 'conflicting');
      declaration.applicability = { [alias]: { ...denial, state: 'triggered' } };
      product.declaration = {
        schemaVersion: 1,
        id: 'p',
        maturity: 'proposal',
        roles: { [alias]: binding },
      };
      declaration.roles = { [other]: { ...binding, owner: 'p' } };
      const input = structuredClone(options);
      const triggered = resolveArtifactObligations(options).owners[0].roles.filter((r) =>
        [role, alias, other].includes(r.role),
      );
      assert.equal(triggered.length, 1);
      assert.equal(triggered[0].role, role);
      assert.equal(triggered[0].applicability, 'triggered');
      assert.equal(triggered[0].observation.location, 'inherited');
      assert.deepEqual(triggered[0].observation.findings, []);
      assert.deepEqual(options, input);
      assert.deepEqual(snapshot(root), before);
    },
  );
}
test('narrow previews preserve bound sections and report missing engineering evidence independently', (t) => {
  const { options, root } = setup(t);
  const before = snapshot(root);
  const preview = previewArtifacts({
    ...options,
    proposedSurfaces: ['async', 'service-api', 'public', 'protected-data'],
  });
  assert(preview.ready, preview.unresolved.join(' '));
  assert.equal(preview.plan!.operations.length, 0);
  const owner = preview.obligations.owners[0];
  for (const role of [
    'product',
    'requirements',
    'test-plan',
    'design',
    'backend',
    'security',
    'privacy',
    'authorization',
    'public-docs',
  ])
    assert(owner.gaps.includes(role), role);
  const find = (role: string) => owner.roles.find((row) => row.role === role)!;
  assert.equal(find('ui').applicability, 'inapplicable');
  assert.equal(find('architecture').observation.location, 'present');
  assert(!find('architecture').observation.findings.length);
  assert.equal(find('design').sections.at(-1)?.covered, true);
  assert.equal(find('design').quality, 'unverifiable');
  assert.deepEqual(snapshot(root), before);
  const changed = resolveArtifactObligations({ ...options, changedPaths: ['client/dashboard.tsx'] })
    .owners[0];
  assert.equal(changed.roles.find((r) => r.role === 'ui')!.applicability, 'conflicting');
  assert(changed.gaps.includes('accessibility'));
  const trivial = resolveArtifactObligations({
    ...options,
    changedPaths: [shared],
    editorial: true,
  }).owners[0];
  assert(!trivial.guidance.join(' ').includes('alternatives'));
  assert.match(owner.guidance.join(' '), /alternatives and ongoing cost/);
  write(root, shared, body.replace('Client requests data from the API.', ''));
  const diagram = resolveArtifactObligations({
    ...options,
    surfaces: ['async'],
  }).owners[0].roles.find((r) => r.role === 'architecture')!;
  assert.match(diagram.findings.join(' '), /accessible explanation/);
});
test('trusted intent adds proposed surfaces beyond authoring filters and pins request history to the owner', (t) => {
  const { options, root, directory } = setup(t);
  const old = process.env.STAVEL_INTENT_AUTHORITY;
  process.env.STAVEL_INTENT_AUTHORITY = path.join(directory, 'intent.json');
  t.after(() => {
    if (old === undefined) delete process.env.STAVEL_INTENT_AUTHORITY;
    else process.env.STAVEL_INTENT_AUTHORITY = old;
  });
  const intentRef = 'request:17/1';
  const record = {
    schemaVersion: 1,
    id: 'change-17',
    revision: 1,
    owner: 'api',
    project: 'p',
    scope: 'src/api',
    source: intentRef,
    issuer: 'requester',
    outcome: 'Build a dashboard',
    proposedSurfaces: ['browser-ui', 'protected-endpoint'],
  };
  const install = (records: unknown[]) =>
    write(directory, 'intent.json', { schemaVersion: 1, repository: targetRoot(root), records });
  install([record]);
  const input = { ...options, intentRef, surfaces: ['backend'], proposedSurfaces: ['public'] };
  const first = previewArtifacts(input).obligations;
  for (const role of ['ui', 'accessibility', 'security', 'authorization', 'public-docs'])
    assert(first.owners[0].gaps.includes(role));
  assert.throws(() => resolveArtifactObligations({ ...input, ownerId: 'p' }), /owner and product/);
  assert.throws(
    () => resolveArtifactObligations({ ...input, productId: 'another' }),
    /owner and product/,
  );
  install([{ ...record, outcome: 'Redesign the dashboard' }]);
  const edited = resolveArtifactObligations(input);
  assert.notEqual(edited.historyDigest, first.historyDigest);
  assert.notEqual(edited.owners[0].roles[0].subject, first.owners[0].roles[0].subject);
  install([record, { ...record, revision: 2, supersedes: 1, source: 'request:17/2' }]);
  assert.throws(() => resolveArtifactObligations(input), /Stale/);
});
test('a design alone and an unrelated descendant cannot fulfill the other core roles', (t) => {
  const { options, root } = setup(t);
  options.owners![1].declaration!.roles = { design: { ref: shared + '#mechanism' } };
  write(root, 'docs/api/unrelated/project.requirements.md', body);
  const rows = resolveArtifactObligations(options).owners[0].roles;
  for (const role of ['product', 'requirements', 'test-plan'])
    assert.equal(rows.find((r) => r.role === role)!.observation.location, 'missing');
});
test('protected reviews cover equivalent sections, reject stale inputs and restrict waivers to approved scope', (t) => {
  const { options, root, directory } = setup(t);
  const catalog = loadArtifactCatalog(),
    definitions = artifactBaselineDefinitions(catalog);
  const section = 'section.help.limits-and-related-help';
  definitions.sections![section].waivable = true;
  options.definitions = definitions;
  options.surfaces = ['cli'];
  options.owners![1].declaration!.roles!.help = { ref: shared + '#boundary' };
  const old = process.env.STAVEL_REVIEW_AUTHORITY;
  const authority = path.join(directory, 'protected.json');
  process.env.STAVEL_REVIEW_AUTHORITY = authority;
  t.after(() => {
    if (old === undefined) delete process.env.STAVEL_REVIEW_AUTHORITY;
    else process.env.STAVEL_REVIEW_AUTHORITY = old;
  });
  write(root, 'control.ts', 'assert()');
  const source = 'docs/review.md',
    decision = 'I exercised the denial matrix and confirmed the equivalent documentation.';
  write(root, source, decision);
  const policy = {
    version: 1,
    repository: targetRoot(root),
    controls: { 'control.ts': sha('assert()') },
    grantors: ['owner'],
    design: 'required-for-substantial',
    allowTaskException: false,
    waivableSections: [section],
  };
  const install = (...grants: unknown[]) => write(directory, 'protected.json', { policy, grants });
  install();
  const role = (name: string) =>
    resolveArtifactObligations(options).owners[0].roles.find((r) => r.role === name)!;
  const grant = (name: string) => {
    const row = role(name);
    return {
      rule: 'artifact-coverage',
      stage: 'DESIGN',
      kind: 'coverage',
      id: 'review-' + name,
      role: name,
      owner: 'api',
      policy: sha(jsonText(policy)),
      subject: row.subject,
      source,
      sha256: sha(decision),
      grantor: 'owner',
      revoked: false,
      from: '2000-01-01T00:00:00Z',
      until: '2099-01-01T00:00:00Z',
      substance: 'Bounded stream checks account identity',
      negativeCases: 'A different tenant sees no bytes',
      coveredSections: row.sections.map((s) => s.id).filter((id) => id !== section),
    };
  };
  const design = grant('design'),
    help = grant('help');
  const waiver = {
    ...help,
    id: 'temporary',
    kind: 'waiver',
    section,
    equivalentControl: 'Support answers preview questions',
  };
  install(design, help, waiver);
  assert.equal(role('design').quality, 'substantiated');
  assert.equal(role('help').sections.at(-1)?.waiver, 'temporary');
  for (const stub of ['TODO', 'placeholder', '<!-- pending -->']) {
    install({ ...design, substance: stub }, { ...help, negativeCases: stub });
    assert.equal(role('design').quality, 'unverifiable');
    assert.equal(role('help').review, undefined);
  }
  const file = 'docs/stub.md';
  for (const bytes of [' \r\n\t', '<!-- no evidence -->']) {
    write(root, file, bytes);
    const evidence = { source: file, sha256: sha(bytes) };
    install({ ...design, ...evidence }, help, { ...waiver, ...evidence });
    assert.equal(role('design').quality, 'unverifiable');
    assert.equal(role('help').sections.at(-1)?.waiver, undefined);
  }
  const broken = Buffer.from([0xff]);
  write(root, file, broken);
  install({ ...design, source: file, sha256: sha(broken) });
  assert.throws(() => role('design'), /UTF-8/);
  install({ ...design, negativeCases: 'TBD' }, help, { ...waiver, until: '2001-01-01T00:00:00Z' });
  assert.equal(role('design').quality, 'unverifiable');
  assert.equal(role('help').sections.at(-1)?.waiver, undefined);
  options.surfaces.push('public');
  assert.equal(role('design').freshness, 'stale');
  const released = grant('help');
  install(released, { ...waiver, subject: released.subject });
  assert.equal(role('help').sections.at(-1)?.waiver, undefined);
  options.surfaces.pop();
  install(design);
  write(root, source, 'Changed evidence');
  assert.equal(role('design').freshness, 'stale');
  write(root, source, decision);
  write(root, shared, body.replace('Check ownership', 'Assume ownership'));
  assert.equal(role('design').freshness, 'stale');
});
