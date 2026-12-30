import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { copiedSource, fixture, snapshot, write } from '../configuration/configuration.fixture.js';
import { applyPlan } from '../migration/migration.service.js';
import { artifactBaselineDefinitions, loadArtifactCatalog } from './artifact-catalog.service.js';
import { previewArtifacts } from './artifact-preview.service.js';
import { renderArtifactTemplate } from './artifact-rendering.service.js';
import type { ArtifactPreviewOptions } from './artifact.types.js';

const options = (root: string): ArtifactPreviewOptions => ({
  root,
  owners: [
    { id: 'p', role: 'product', path: 'docs/internal' },
    { id: 'exports', role: 'capability', parent: 'p', path: 'docs/internal/exports' },
  ],
  ownerId: 'exports',
  facts: { title: 'Exports', owner: 'API maintainers' },
  selectedIds: [
    'artifact.accessibility',
    'artifact.documentation',
    'artifact.help',
    'artifact.public-docs',
  ],
  alignment: { confirmed: true, instruction: 'Create drafts in disposable repository.' },
});

test('specialist routes render once and public instructions never link to generated internal material', (t) => {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const input = options(root);
  const preview = previewArtifacts(input);
  assert(preview.ready, preview.unresolved.join(' '));
  assert.equal(preview.artifacts.length, 4);
  const publicDoc = preview.artifacts.find((a) => a.id === 'artifact.public-docs')!;
  assert(publicDoc.path.startsWith('docs/public/'));
  assert(!publicDoc.content!.includes('internal/'));
  assert.deepEqual(snapshot(root), {});
  applyPlan(preview.plan!);
  const after = snapshot(root);
  const repeat = previewArtifacts(input);
  assert.equal(repeat.plan!.operations.length, 0);
  assert.deepEqual(snapshot(root), after);
  const definitions = artifactBaselineDefinitions(loadArtifactCatalog());
  const name = 'templates/public.template.md';
  const selectedIds = ['artifact.public-docs'];
  Object.assign(definitions.artifacts![selectedIds[0]], {
    templateSource: 'repository',
    template: name,
  });
  const text = '# {{TITLE}}\n\n<!-- mdcomposer:meta\nkind: template\n-->\n\nCustom instructions.\n';
  const custom = { ...input, root: path.join(directory, 'another'), selectedIds, definitions };
  assert.throws(() => previewArtifacts(custom), /missing or empty/);
  write(custom.root, name, text);
  assert.match(previewArtifacts(custom).artifacts[0].content!, /Custom instructions/);
  write(custom.root, name, text + '[Private](../docs/internal/setting.md)\n');
  assert.throws(() => previewArtifacts(custom), /public artifact references internal/);
});
test('both diagram kinds work and the existing design section identity accepts a local amendment', (t) => {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const input = options(root);
  for (const kind of ['architecture-diagram', 'architecture-diagrams']) {
    const config = { schemaVersion: 1, documentation: { kinds: [kind] } };
    const preview = previewArtifacts({ ...input, selectedIds: ['artifact.architecture'], config });
    assert(preview.ready, preview.unresolved.join(' '));
    assert.match(preview.artifacts[0].content!, new RegExp('kind: ' + kind + '\\r?\\n'));
    const rendered = renderArtifactTemplate({
      ...input,
      config,
      artifactId: 'artifact.architecture',
      destination: preview.artifacts[0].path,
    });
    assert.equal(rendered.artifact.kind, kind);
  }
  const definitions = artifactBaselineDefinitions(loadArtifactCatalog());
  const id = 'section.design.verification-and-slices';
  Object.assign(definitions.sections![id], {
    title: 'Review boundary',
    guidance: 'Compare approved failures and facts.',
  });
  const updated = previewArtifacts({ ...input, definitions, selectedIds: ['artifact.design'] });
  assert(updated.ready, updated.unresolved.join(' '));
  assert.match(
    updated.artifacts[0].content!,
    /## Review boundary\n\nCompare approved failures and facts/,
  );
});
test('mismatched shipped catalog and template refuse rendering until restored, leaving local variants intact', (t) => {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const sourceRoot = copiedSource(directory);
  const input = { ...options(root), sourceRoot, selectedIds: ['artifact.design'] };
  const design = loadArtifactCatalog(sourceRoot).artifacts.find((a) => a.id === 'artifact.design')!;
  const original = fs.readFileSync(path.join(sourceRoot, design.template), 'utf8');
  write(root, 'custom.template.md', original + '\nLocal variant.\n');
  const before = snapshot(root);
  write(
    sourceRoot,
    design.template,
    original.replace('## Contract and context', '## Different release'),
  );
  assert.throws(() => previewArtifacts(input), /matched release/);
  write(sourceRoot, design.template, original);
  assert(previewArtifacts(input).ready);
  assert.deepEqual(snapshot(root), before);
});
