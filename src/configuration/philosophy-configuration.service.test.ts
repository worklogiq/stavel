import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import {
  directoryConfigurationFiles,
  plannedRepositoryConfiguration,
} from './configuration-serialization.service.js';
import { validatePhilosophyConfiguration } from './philosophy-configuration.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';

const policy = () => ({
  concepts: {
    schemaVersion: 1 as const,
    project: 'local',
    bindings: [
      {
        id: 'team.tests',
        role: 'subject' as const,
        scope: 'repository',
        relation: 'bind' as const,
        concept: 'testing',
        source: { kind: 'local' as const, ref: 'guide.md' },
      },
    ],
  },
  packs: [
    {
      id: 'generic.engineering',
      source: { repository: 'example/policies', ref: 'v1.0.0' },
      selections: [
        {
          id: 'testing',
          target: 'handbook/testing.philosophy.md',
          templatePath: 'team/testing.template.md',
        },
      ],
    },
  ],
});

test('philosophy policy validates desired selection without accepting lock or checkout fields', () => {
  const original = policy();
  const result = validatePhilosophyConfiguration(original);
  result.packs[0].source.ref = 'changed';
  assert.equal(original.packs[0].source.ref, 'v1.0.0');
  assert.deepEqual(validatePhilosophyConfiguration({ packs: [] }), { packs: [] });
  const selected = original.packs[0];
  const withOrigin = (origin: Record<string, string>) => ({
    packs: [{ ...selected, source: { ...selected.source, ...origin } }],
  });
  const sibling = withOrigin({ directory: 'packs/api', provider: 'code.example' });
  assert.deepEqual(validatePhilosophyConfiguration(sibling), sibling);
  const invalid: unknown[] = [
    withOrigin({ directory: '../escape' }),
    withOrigin({ directory: 'packs//api' }),
    withOrigin({ provider: 'code.example/private' }),
    { packs: [], lockPath: 'elsewhere.json' },
    { packs: [{ ...policy().packs[0], revision: 'a'.repeat(40) }] },
    { packs: [{ ...policy().packs[0], source: { repository: 'example/policies', ref: '-HEAD' } }] },
    {
      packs: [
        { ...policy().packs[0], source: { repository: 'https://example.invalid', ref: 'main' } },
      ],
    },
    { packs: [{ ...policy().packs[0], selections: [] }] },
    { packs: [{ ...policy().packs[0], selections: [{ id: 'testing', target: '../outside.md' }] }] },
    {
      packs: [
        {
          ...policy().packs[0],
          selections: [
            { id: 'testing', target: 'safe.md', templatePath: 'C:/personal/template.md' },
          ],
        },
      ],
    },
    { packs: [policy().packs[0], policy().packs[0]] },
    {
      packs: [
        {
          ...policy().packs[0],
          selections: [policy().packs[0].selections[0], policy().packs[0].selections[0]],
        },
      ],
    },
    { packs: [policy().packs[0], { ...policy().packs[0], id: 'another.pack' }] },
    {
      packs: [
        {
          ...policy().packs[0],
          selections: [
            { id: 'testing', target: 'handbook.md' },
            { id: 'design', target: 'HANDBOOK.md' },
          ],
        },
      ],
    },
  ];
  for (const value of invalid) assert.throws(() => validatePhilosophyConfiguration(value));
});

test('philosophy topic roundtrips custom paths and projected choices without upgrading the pin', (t) => {
  const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'stavel-policy-topic-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const baseline: FrameworkConfig = { schemaVersion: 1, id: 'default', version: 1 };
  const snapshot = Buffer.from(jsonText(baseline));
  const write = (name: string, bytes: string | Buffer) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
  };
  write('.stavel-config/pinned/old.profile.json', snapshot);
  write(
    '.stavel-config/custom/team.config.json',
    jsonText({ schemaVersion: 1, philosophies: policy() }),
  );
  write(
    '.stavel-config/stavel.config.json',
    jsonText({
      schemaVersion: 1,
      baseline: {
        id: 'default',
        version: 1,
        path: 'pinned/old.profile.json',
        sha256: digest(snapshot),
      },
      topics: { philosophies: 'custom/team.config.json' },
    }),
  );
  const packagedBaseline: FrameworkConfig = { schemaVersion: 1, id: 'default', version: 99 };
  const previous = resolveRepositoryConfiguration({ root, packagedBaseline });
  assert.equal(previous.baseline.version, 1);
  assert.equal(
    previous.provenance['philosophies.packs'].source,
    '.stavel-config/custom/team.config.json',
  );
  const desired = structuredClone(previous.config);
  desired.philosophies!.packs[0].source.ref = 'v2.0.0';
  const files = directoryConfigurationFiles({ config: desired, baseline, previous });
  assert.deepEqual(files['.stavel-config/pinned/old.profile.json'], snapshot);
  assert.equal('.stavel-config/philosophies.config.json' in files, false);
  const plan = mutationPlan({
    root,
    alignment: { confirmed: true, instruction: 'test:reviewed-topic-update' },
    changes: Object.entries(files).map(([name, content]) => ({
      path: name,
      content,
      reason: 'selected policy',
    })),
    inputs: previous.inputs,
  });
  assert.equal(
    resolveRepositoryConfiguration({ root, packagedBaseline }).config.philosophies!.packs[0].source
      .ref,
    'v1.0.0',
  );
  assert.deepEqual(
    plannedRepositoryConfiguration(plan, packagedBaseline).philosophies,
    desired.philosophies,
  );
  applyPlan(plan);
  const resolved = resolveRepositoryConfiguration({ root, packagedBaseline });
  assert.deepEqual(resolved.config.philosophies, desired.philosophies);
  assert.equal(resolved.baseline.version, 1);
  assert.equal(resolved.baseline.sha256, digest(snapshot));
  assert.equal(resolved.layout!.topics.philosophies, 'custom/team.config.json');
});

test('explicit answer policy replaces selected pack arrays and refuses malformed intent', () => {
  const base: FrameworkConfig = { schemaVersion: 1, philosophies: policy() };
  const configuration: FrameworkConfig = { schemaVersion: 1, philosophies: { packs: [] } };
  const answers = {
    answers: {},
    alignment: { confirmed: true, instruction: 'test:explicit-selection' },
    configuration,
  };
  assert.deepEqual(configurationForAnswers(base, answers, {}).philosophies, {
    packs: [],
    concepts: base.philosophies!.concepts,
  });
  assert.deepEqual(base.philosophies, policy());
  assert.throws(() =>
    configurationForAnswers(
      base,
      {
        ...answers,
        configuration: {
          schemaVersion: 1,
          philosophies: { packs: [{ ...policy().packs[0], id: 'INVALID' }] },
        },
      },
      {},
    ),
  );
});
