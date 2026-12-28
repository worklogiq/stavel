import test from 'node:test';
import assert from 'node:assert/strict';
import { pins } from '../philosophies/subject-pins.fixture.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import {
  requiredPhilosophyPlan,
  philosophyTemplate,
} from '../philosophies/philosophy-planning.fixture.js';
import { applyPlan } from '../migration/migration.service.js';
import { selectPreset } from './preset.service.js';
import {
  previewConfigurationEdit,
  applyConfigurationEdit,
  type ConfigurationEdit,
} from './config-edit.service.js';
import { prepareGuidedInit } from '../guided/guided.service.js';

function setup(t: test.TestContext) {
  const f = pins(t);
  const { manifest, publish } = f;
  manifest.selectionProfiles!.push(
    { id: 'application', inherits: ['base'], include: ['tests', 'browser'], omit: [] },
    { id: 'marketing', inherits: [], include: ['browser'], omit: ['tests', 'names'] },
  );
  manifest.profiles!.push({
    id: 'worklogiq.full-lifecycle',
    configuration: { schemaVersion: 1, rules: { encoding: true } },
  });
  publish('1.1.0');
  return f;
}

test('W1 selection compares common content, application and marketing without enabling checks', (t) => {
  const { root, options, publish, manifest } = setup(t);
  const request = options();
  const content = selectPreset(root, { profile: 'cli' }, request)!;
  const desired = selectPreset(root, { profile: 'cli', worklogiqDefaults: true }, request)!;
  assert.equal(content.contentDigest, desired.contentDigest);
  assert.notEqual(content.policyDigest, desired.policyDigest);
  assert.equal(content.pending, undefined);
  assert.equal(desired.activation, 'blocked');
  assert.equal(desired.effective, false);
  assert.deepEqual(desired.content.ids, ['names', 'tests']);
  const browser = { id: 'browser', target: 'guide/browser.md', template: philosophyTemplate };
  const app = selectPreset(
    root,
    { profile: 'application' },
    {
      ...request,
      selectionProfile: 'application',
      selections: [...request.selections, browser],
      omissions: [],
    },
  )!;
  assert.deepEqual(app.content.ids, ['browser', 'names', 'tests']);
  const marketing = selectPreset(
    root,
    { profile: 'marketing' },
    {
      ...request,
      selectionProfile: 'marketing',
      selections: [browser],
      omissions: ['tests', 'names'].map((id) => ({ scope: 'repository', id, reason: 'No server' })),
    },
  )!;
  assert.deepEqual(marketing.content.ids, ['browser']);
  assert.throws(() => selectPreset(root, { profile: 'cli', worklogiqDefaults: true }), /locked/);
  manifest.profiles!.pop();
  publish('1.1.1');
  assert.throws(
    () => selectPreset(root, { profile: 'cli', worklogiqDefaults: true }, options()),
    /missing/,
  );
});

test('A23 prepare locked policy with named missing mechanisms and unchanged prior controls', (t) => {
  const { root, options, local } = setup(t);
  const request = options();
  local(
    '.stavel-config/stavel.config.json',
    JSON.stringify({ schemaVersion: 1, topics: { workflow: 'ops.json' } }),
  );
  local(
    '.stavel-config/ops.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: { context: { schemaVersion: 1, use: 'checks-only', mode: 'warn' } },
    }),
  );
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
  const edit: ConfigurationEdit = {
    root,
    profile: 'cli',
    worklogiqDefaults: true,
    answers: { answers: {}, alignment: request.alignment },
  };
  const result = previewConfigurationEdit(edit);
  if (result.state !== 'preview') throw Error(result.unresolved.join());
  assert.equal(result.effects.length, 1);
  const applied = applyConfigurationEdit(edit, result.digest);
  assert.equal(applied.status.preset?.current, true);
  assert.equal(applied.status.preset?.priorPolicy, 'warn');
  assert.equal(applied.status.preset?.effective, false);
  assert.ok(applied.status.preset?.gaps.some((g) => g.control === 'direct-execute'));
  const second = previewConfigurationEdit(edit);
  assert.ok(second.state === 'preview' && !second.effects.length);
});

test('guided W1 preview persists only desired enforcement without replacing plain names', async (t) => {
  const { root, options } = setup(t);
  const request = options();
  const answers = {
    useDefaults: true,
    alignment: request.alignment,
    answers: {
      'project.name': 'Pinned library',
      'project.owner': 'maintainer',
      'project.intent': 'Support offline conversion',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'product.audience': 'Contributors',
      'product.scope': 'Conversion library',
      'product.outcomes': 'Trusted conversion',
      'data.ownership': 'Only local settings',
    },
    configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
  };
  const preview = await prepareGuidedInit({
    target: root,
    philosophyPack: request,
    profile: 'cli',
    worklogiqDefaults: true,
    answers,
    persistSession: false,
  });
  assert.equal(preview.state, 'preview', JSON.stringify(preview.questions));
  assert.equal(preview.config?.workflow?.context?.pending?.profile, 'worklogiq.full-lifecycle');
  assert.notEqual(preview.config?.workflow?.context?.mode, 'enforce');
  assert.equal(preview.config?.documentation?.naming?.shape, 'plain');
});
