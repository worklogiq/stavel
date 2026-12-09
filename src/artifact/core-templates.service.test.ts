import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { locateDistribution } from '../distribution/distribution.service.js';
import { renderArtifactTemplate } from './artifact-rendering.service.js';

test('the nine selected core responsibilities render offline using the new profile', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-core-templates-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const distribution = locateDistribution(process.cwd());
  const responsibilities = [
    ['product', 'product'],
    ['requirements', 'requirements'],
    ['design', 'design'],
    ['decision', 'decision'],
    ['test-plan', 'test-plan'],
    ['execution-plan', 'execution-plan'],
    ['execution-slices', 'execution-slices'],
    ['macro-execution', 'macro-execution'],
    ['execution-prompt', 'execution-prompt'],
  ];
  for (const [id, kind] of responsibilities) {
    const rendered = renderArtifactTemplate({
      root,
      sourceRoot: distribution.root,
      config: distribution.config,
      artifactId: `artifact.${id}`,
      destination: `docs/payments.${kind}.md`,
      facts: { title: 'Payments', owner: 'Payments team', revision: 'fixture-source-v1' },
      alignment: { confirmed: true, instruction: 'Render the selected core responsibility.' },
    });
    assert.match(rendered.content, new RegExp(`\\nkind: ["']?${kind}["']?\\r?\\n`));
    assert.doesNotMatch(rendered.content, /\{\{[^}]+\}\}/);
    assert.match(rendered.content, /Payments/);
  }
  assert.deepEqual(fs.readdirSync(root), [], 'rendering does not activate native tracking');
});

test('neutral defaults retain specialized semantic responsibilities independently of filenames', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-specialized-types-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const distribution = locateDistribution(process.cwd());
  for (const [id, kind, suffix] of [
    ['story', 'story', 'story'],
    ['experiment', 'experiment', 'experiment'],
    ['verification', 'verification', 'verification'],
    ['authorization', 'authorization-matrix', 'access'],
    ['observability', 'observability-plan', 'operations'],
  ]) {
    const rendered = renderArtifactTemplate({
      root,
      sourceRoot: distribution.root,
      config: distribution.config,
      artifactId: `artifact.${id}`,
      destination: `docs/payments-${suffix}.${kind}.md`,
      facts: { title: 'Payments', owner: 'Payments team', revision: 'fixture-source-v1' },
      alignment: { confirmed: true, instruction: 'Preserve this specialized responsibility.' },
    });
    assert.match(rendered.content, new RegExp(`\\nkind: ["']?${kind}["']?\\r?\\n`));
  }
  assert.deepEqual(fs.readdirSync(root), []);
});
