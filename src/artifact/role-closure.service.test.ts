import assert from 'node:assert/strict';
import test from 'node:test';
import {
  artifactBaselineDefinitions,
  loadArtifactCatalog,
  queryArtifacts,
} from './artifact-catalog.service.js';

test('selection and disabled renderers preserve core, public and specialist obligations to a fixed point', () => {
  const catalog = loadArtifactCatalog();
  const definitions = artifactBaselineDefinitions(catalog);
  delete definitions.artifacts!['artifact.public-docs'];
  delete definitions.sections!['section.authorization.access-matrix'];
  const id = 'artifact.team';
  const section = 'section.team.retention';
  definitions.artifacts![id] = {
    ...catalog.artifacts[2],
    id,
    role: 'team.data-use',
    triggers: ['personal-data'],
    sections: [section],
  };
  definitions.sections![section] = {
    id: section,
    title: 'Retain and expire',
    dependencies: ['sections.section.authorization.access-matrix'],
  };
  const result = queryArtifacts({
    catalog,
    definitions,
    surfaces: ['personal-data', 'public-api'],
    selectedIds: ['artifact.design'],
  });
  assert.deepEqual(
    result.artifacts.map((a) => a.id),
    ['artifact.design'],
  );
  const requirements = new Map(result.requirements.map((r) => [r.role, r.sections]));
  for (const role of [
    'product',
    'requirements',
    'design',
    'test-plan',
    'authorization',
    'security',
    'privacy',
    'public-docs',
    'backend',
    'team.data-use',
  ])
    assert(requirements.has(role), role);
  assert(requirements.get('authorization')!.includes('section.authorization.access-matrix'));
  definitions.sections![section].dependencies = ['artifacts.artifact.team'];
  assert.throws(() => queryArtifacts({ catalog, definitions }), /cyclic/);
  definitions.sections![section].dependencies = ['section.unknown'];
  assert.throws(() => queryArtifacts({ catalog, definitions }), /unknown/);
});
