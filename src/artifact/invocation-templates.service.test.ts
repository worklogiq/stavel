import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { locateDistribution } from '../distribution/distribution.service.js';
import { exportSkill } from '../export/export.service.js';
import { loadArtifactCatalog } from './artifact-catalog.service.js';
import { validateInvocationTemplates } from './invocation-templates.service.js';

test('every invocation template has a distinct route, navigation entry and actual skill delivery', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-routes-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const original = locateDistribution();
  const catalog = loadArtifactCatalog();
  for (const item of catalog.artifacts)
    assert.ok(original.config.documentation!.kinds!.includes(item.kind), item.kind);
  const routes = catalog.invocationTemplates!;
  assert.deepEqual(
    routes.map((r) => r.id).sort(),
    [
      'agents',
      'component-readme',
      'idea-issue',
      'language-profile',
      'philosophy',
      'project-profile',
      'task-issue',
    ].map((id) => 'invocation.' + id),
  );
  const specialists = catalog.artifacts.filter((a) =>
    [
      'artifact.accessibility',
      'artifact.documentation',
      'artifact.help',
      'artifact.public-docs',
    ].includes(a.id),
  );
  assert.equal(specialists.length, 4);
  exportSkill({ output: root });
  const exported = path.join(root, 'assets/framework');
  assert.deepEqual(loadArtifactCatalog(exported), catalog);
  for (const entry of [...specialists, ...routes]) {
    const index = path.posix.join(path.posix.dirname(entry.template), 'index.md');
    const leaf = path.posix.basename(entry.template);
    for (const dir of [original.root, exported]) {
      assert.ok(
        fs.readFileSync(path.join(dir, index), 'utf8').includes('](' + leaf + ')'),
        index + ' must include ' + leaf,
      );
      assert.deepEqual(
        fs.readFileSync(path.join(dir, entry.template)),
        fs.readFileSync(path.join(original.root, entry.template)),
      );
    }
  }
  const bad = structuredClone(catalog);
  bad.invocationTemplates!.pop();
  assert.throws(() => validateInvocationTemplates(bad, original), /unrouted/);
  bad.invocationTemplates!.push(routes[0]!);
  assert.throws(() => validateInvocationTemplates(bad, original), /ambiguous/);
  const file = path.join(exported, routes[0]!.template);
  const bytes = fs.readFileSync(file);
  fs.unlinkSync(file);
  assert.throws(() => loadArtifactCatalog(exported), /missing portable/);
  fs.writeFileSync(file, bytes);
  assert.deepEqual(loadArtifactCatalog(exported), catalog);
});

test('design guidance keeps the section identity while leaving delivery decomposition to PLAN', () => {
  const catalog = loadArtifactCatalog();
  const section = catalog.sections.find((s) => s.id === 'section.design.verification-and-slices')!;
  assert.deepEqual(section.aliases, ['Verification and slices']);
  const design = catalog.artifacts.find((a) => a.id === 'artifact.design')!;
  assert.ok(design.sections.includes(section.id));
  const text = fs.readFileSync(path.join(locateDistribution().root, design.template), 'utf8');
  assert.ok(text.includes('## ' + section.title));
  assert.match(text, /governing intent/);
  assert.match(text, /failure modes/);
  assert.match(text, /maintenance/);
  assert.doesNotMatch(text, /implementation slices|slice ID/i);
  assert.match(text, /sequencing belong in PLAN/);
  assert.deepEqual(catalog.artifacts.find((a) => a.id === 'artifact.architecture')!.kindAliases, [
    'architecture-diagrams',
  ]);
});
