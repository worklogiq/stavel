import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import type { PhilosophyPackPlanningOptions } from './philosophy-planning.types.js';

export const licenseName = 'docs/internal/LICENSE';
export const sourceLicense = () => fs.readFileSync(path.join(process.cwd(), 'LICENSE'));

export function installedFixture(t: Parameters<typeof philosophyPlanningFixture>[0]) {
  const fixture = philosophyPlanningFixture(t);
  const options = fixture.options();
  options.selections.push({
    id: 'testing',
    target: 'docs/testing.md',
    template: philosophyTemplate,
  });
  for (const selection of options.selections)
    writePhilosophyFile(
      fixture.root,
      selection.target,
      `# Local ${selection.id}\n\nAccepted local rule.\n`,
    );
  const profile = JSON.parse(fs.readFileSync('.stavel-config/baseline.profile.json', 'utf8'));
  profile.version = 1;
  profile.documentation.owners = [
    { id: 'platform-status', role: 'capability', path: 'docs/shared-owner' },
    { id: 'platform-status-presentation', role: 'feature', path: 'docs/shared-owner' },
  ];
  const baseline = Buffer.from(jsonText(profile));
  writePhilosophyFile(fixture.root, 'stavel.config.json', baseline);
  writePhilosophyFile(fixture.root, licenseName, sourceLicense());
  writePhilosophyFile(fixture.root, 'NOTICE', 'Generic private fixture ownership.\n');
  const manifest = {
    product: 'stavel',
    format: 2,
    framework_version: '0.2.0',
    profile_version: 'default@1',
    framework_path: 'docs/internal',
    project_name: 'Existing adopter',
    track: 'existing',
    entrypoint: 'AGENTS.md',
    integration_at_install: 'direct',
    entrypoints: { index: 'docs/internal/index.md', profile: 'docs/local-profile.overview.md' },
    decisions: {
      artifactOwners: { capability: 'docs/shared.owner.md', feature: 'docs/shared.owner.md' },
    },
    localExtension: { retained: ['exact', 17, false] },
    files: {
      ...Object.fromEntries(
        options.selections.map((s) => [
          s.target,
          digest(fs.readFileSync(path.join(fixture.root, s.target))),
        ]),
      ),
      [licenseName]: digest(sourceLicense()),
      'stavel.config.json': digest(baseline),
      'docs/unrelated.philosophy.md': digest('keep prior record without rehashing'),
    } as Record<string, string>,
  };
  writePhilosophyFile(fixture.root, '.stavel.json', jsonText(manifest));
  return {
    ...fixture,
    optionsFor: fixture.options,
    packManifest: fixture.manifest,
    options,
    manifest,
    baseline,
  };
}

export function reviewed(options: PhilosophyPackPlanningOptions) {
  const result = planPhilosophyPack(options);
  assert.equal(result.state, 'review-required');
  if (result.state !== 'review-required') throw new Error('Expected fixture proposals');
  return requiredPhilosophyPlan(
    planPhilosophyPack({
      ...options,
      semanticReviews: result.proposals.map((p) => ({
        id: p.id,
        target: p.target,
        sha256: p.reviewSha256,
        source: 'test:accepted exact generic fixture policy mapping',
      })),
    }),
  );
}
