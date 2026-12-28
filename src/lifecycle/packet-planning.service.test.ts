import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { StoryConfig } from '../framework.types.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import { validateProfile } from '../configuration/configuration-schema.service.js';
import { planExecutionPacket } from './packet-planning.service.js';
import type { ExecutionPacketOptions } from './lifecycle.types.js';

function fixture(
  t: test.TestContext,
  generation: StoryConfig['generation'],
): ExecutionPacketOptions {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-story-policy-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(root, 'design.md'),
    '# Selected design\n\nPreserve the bounded outcome.\n',
  );
  fs.writeFileSync(
    path.join(root, 'story.template.md'),
    '# {{TITLE}}\n\n<!-- mdcomposer:meta\nkind: template\nstate: draft\naudience: internal\n-->\n\n' +
      '## Acceptance\n\n{{ACCEPTANCE}}\n',
  );
  return {
    root,
    packetId: 'bounded-change',
    ownerPath: 'docs/internal/architecture',
    title: 'Preserve bounded behavior',
    owner: 'fixture-maintainer',
    designs: ['design.md'],
    slices: [
      {
        id: 'one',
        title: 'One coherent result',
        objective: 'Implement the selected behavior',
        endpoint: 'The behavior is independently usable',
        checks: ['Actual behavior matches the accepted design'],
      },
    ],
    alignment: { confirmed: true, instruction: 'user:fixture:bounded-story-choice' },
    config: {
      schemaVersion: 1,
      workflow: { stories: { generation, template: 'story.template.md' } },
    },
  };
}

test('relevant story policy does not interrupt omitted or explicitly small scope', (t) => {
  const selected = fixture(t, 'ask-when-relevant');
  for (const substantial of [undefined, false]) {
    const result = planExecutionPacket({ ...selected, substantial });
    assert.equal(result.state, 'preview');
    assert.deepEqual(result.manifest!.stories, []);
  }
  assert.deepEqual(fs.readdirSync(selected.root).sort(), ['design.md', 'story.template.md']);
});

test('retired story selection and supplied output content cannot create documents', (t) => {
  for (const generation of ['ask', 'ask-when-relevant', 'always', 'never'] as const) {
    const selected = { ...fixture(t, generation), substantial: true };
    for (const explicit of [
      { stories: true },
      { storyContent: 'Draft' },
      { stories: false, storyContent: '' },
    ])
      assert.throws(() => planExecutionPacket({ ...selected, ...explicit }), /retired/);
    for (const stories of [undefined, false]) {
      const request = () => planExecutionPacket({ ...selected, stories });
      if (generation === 'always') assert.throws(request, /amend the always/);
      else assert.deepEqual(request().manifest!.stories, []);
    }
    assert.deepEqual(fs.readdirSync(selected.root).sort(), ['design.md', 'story.template.md']);
  }
});

test('story configuration accepts the new value without translating explicit legacy policies', () => {
  for (const generation of ['ask-when-relevant', 'ask', 'always', 'never'] as const) {
    const profile = {
      schemaVersion: 1,
      workflow: { stories: { generation, template: 'story.template.md' } },
    };
    assert.equal(
      validateProfile(profile, 'fixture', false).workflow!.stories!.generation,
      generation,
    );
    assert.equal(
      configurationForAnswers(
        profile,
        { answers: {} },
        { 'workflow.stories.generation': 'profile-default' },
      ).workflow!.stories!.generation,
      generation,
    );
  }
  assert.equal(
    configurationForAnswers(
      {
        schemaVersion: 1,
        workflow: { stories: { generation: 'ask', template: 'story.template.md' } },
      },
      { answers: {} },
      { 'workflow.stories.generation': 'ask-when-relevant' },
    ).workflow!.stories!.generation,
    'ask-when-relevant',
  );
});

test('invalid story or substantial selections refuse before packet generation', (t) => {
  const selected = fixture(t, 'ask-when-relevant');
  assert.throws(
    () => planExecutionPacket({ ...selected, substantial: 'yes' as unknown as boolean }),
    /substantial scope/,
  );
  assert.throws(
    () => planExecutionPacket({ ...selected, stories: 'yes' as unknown as boolean }),
    /generation is retired/,
  );
  assert.throws(
    () =>
      configurationForAnswers(
        selected.config,
        { answers: {} },
        { 'workflow.stories.generation': 'maybe' },
      ),
    /workflow.stories requires/,
  );
  assert.deepEqual(fs.readdirSync(selected.root).sort(), ['design.md', 'story.template.md']);
});

test('a supplied config cannot erase committed always policy', (t) => {
  const selected = fixture(t, 'never');
  fs.writeFileSync(
    path.join(selected.root, 'stavel.config.json'),
    JSON.stringify(fixture(t, 'always').config),
  );
  assert.throws(() => planExecutionPacket(selected), /always/);
});

test('logical scope cannot suppress destination retirement and vice versa', (t) => {
  const selected = fixture(t, 'never');
  const other = 'docs/example';
  const scopes = [
    { id: 'x', path: selected.ownerPath, configuration: fixture(t, 'always').config },
    { id: 'y', path: other, configuration: selected.config },
  ];
  fs.writeFileSync(
    path.join(selected.root, 'stavel.config.json'),
    JSON.stringify({ schemaVersion: 1, workflow: { scopes } }),
  );
  for (const scope of ['x', 'y', 'missing', undefined])
    assert.throws(() => planExecutionPacket({ ...selected, scope }), /always/);
  assert.throws(() => planExecutionPacket({ ...selected, ownerPath: other, scope: 'x' }), /always/);
  assert.deepEqual(
    planExecutionPacket({ ...selected, ownerPath: other, scope: 'y' }).manifest!.stories,
    [],
  );
});
