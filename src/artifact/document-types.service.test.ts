import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { artifactBaselineDefinitions, loadArtifactCatalog } from './artifact-catalog.service.js';
import { previewArtifacts } from './artifact-preview.service.js';
import { renderArtifactTemplate } from './artifact-rendering.service.js';
import type { FrameworkConfig } from '../framework.types.js';

test('artifact overrides generate registered dotted and active patterned types without flattening', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-artifact-types-'));
  try {
    const sourceRoot = process.cwd();
    const definitions = artifactBaselineDefinitions(loadArtifactCatalog(sourceRoot));
    const facts = { title: 'Payments', owner: 'Maintainers' };
    const alignment = { confirmed: true, instruction: 'Select these local artifact types.' };
    const config: FrameworkConfig = {
      schemaVersion: 1,
      documentation: {
        naming: {
          shape: 'typed',
          identifierCase: 'kebab',
          typePatterns: ['^slice-\\d{2}-[a-z0-9-]+\\.execution-prompt$'],
        },
        kinds: ['integration.contract'],
      },
    };
    definitions.artifacts['artifact.design'] = {
      ...definitions.artifacts['artifact.design'],
      kind: 'integration.contract',
    };
    const preview = previewArtifacts({
      root,
      sourceRoot,
      definitions,
      config,
      facts,
      alignment,
      owners: [{ id: 'payments', role: 'product', path: 'docs/product' }],
      productId: 'payments',
      ownerId: 'payments',
      identifier: 'PaymentRules',
      selectedIds: ['artifact.design'],
    });
    assert.equal(preview.ready, true, JSON.stringify(preview.unresolved));
    assert.equal(preview.artifacts[0].path, 'docs/product/payment-rules.integration.contract.md');
    assert.match(preview.artifacts[0].content!, /\nkind: integration\.contract\n/);
    definitions.artifacts['artifact.design'] = {
      ...definitions.artifacts['artifact.design'],
      kind: 'slice-02-jobs.execution-prompt',
    };
    const rendered = renderArtifactTemplate({
      root,
      sourceRoot,
      definitions,
      config,
      facts,
      alignment,
      artifactId: 'artifact.design',
      destination: 'docs/jobs.slice-02-jobs.execution-prompt.md',
    });
    assert.match(rendered.content, /\nkind: slice-02-jobs\.execution-prompt\n/);
    definitions.artifacts['artifact.design'] = {
      ...definitions.artifacts['artifact.design'],
      kind: 'integration-contract',
    };
    assert.throws(
      () =>
        renderArtifactTemplate({
          root,
          sourceRoot,
          definitions,
          config,
          facts,
          alignment,
          artifactId: 'artifact.design',
          destination: 'docs/jobs.integration-contract.md',
        }),
      /registering document kind/,
    );
    assert.deepEqual(fs.readdirSync(root), [], 'rendering and preview must not mutate the target');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
