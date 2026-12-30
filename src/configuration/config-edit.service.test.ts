import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../philosophies/concept.fixture.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { snapshot } from './configuration.fixture.js';
import {
  applyConfigurationEdit,
  configurationStatus,
  previewConfigurationEdit,
  type ConfigurationEdit,
} from './config-edit.service.js';
import { getQuestions } from '../inspection/questions.service.js';
import { rollbackMigration } from '../migration/migration.service.js';

const id = 'review.owner';
const alignment = { confirmed: true, instruction: 'maintainer:review' };
function setup(t: test.TestContext) {
  const { write, root } = fixture(t);
  const name = '.stavel-config/decisions.json';
  const workflow = '.stavel-config/local.json';
  const config = {
    schemaVersion: 1,
    workflow: {
      context: { schemaVersion: 1, use: 'checks-only', mode: 'enforce' },
      work: { participation: 'disabled' },
      definitions: {
        checks: { review: { id: 'review', dependencies: ['questions.' + id] } },
        questions: {
          [id]: {
            id,
            group: 'review',
            type: 'choice',
            version: 1,
            required: true,
            prompt: 'Who owns review?',
            options: ['team', 'maintainer'],
          },
        },
      },
    },
  };
  write(
    '.stavel-config/stavel.config.json',
    jsonText({ schemaVersion: 1, topics: { decisions: 'decisions.json', workflow: 'local.json' } }),
  );
  write(workflow, jsonText(config));
  const previous = {
    id: 'retained',
    scope: 'repository',
    source: 'user:historical',
    value: false,
    status: 'accepted',
    unknown: 'old metadata',
  };
  write(name, jsonText({ schemaVersion: 1, decisions: [previous] }));
  const evidence = '## Review\nThe team owns review.\n';
  write('policy.md', evidence);
  const options: ConfigurationEdit = {
    root,
    scope: 'api',
    decisionsV2: true,
    answers: { answers: { [id]: { value: 'team', source: 'policy.md#review' } }, alignment },
  };
  return { root, options, write, name, workflow, config, previous, evidence };
}
function preview(options: ConfigurationEdit) {
  const result = previewConfigurationEdit(options);
  if (result.state !== 'preview') throw Error(jsonText(result.unresolved));
  return result;
}

test('A08-A10, A14 scoped schema upgrade, stale wording, checked apply, no-op and recovery', (t) => {
  const { options, root, write, config, workflow, previous, evidence, name } = setup(t);
  const before = snapshot(root);
  assert.deepEqual(configurationStatus(options).unresolved, [id]);
  assert.deepEqual(getQuestions({ root, scope: options.scope }).unresolved, [id]);
  assert.deepEqual(
    previewConfigurationEdit({ ...options, answers: { answers: {}, alignment } }).unresolved,
    [id],
  );
  assert.throws(() => preview({ ...options, decisionsV2: false }), /schema 2/);
  const first = preview(options);
  assert.equal(first.effects.length, 1);
  assert.equal(first.effects[0].path, name);
  assert.deepEqual(first.afterDecisions[0], previous);
  assert.equal(first.afterDecisions[1].sourceSha256, digest(evidence));
  assert.deepEqual(snapshot(root), before);
  config.workflow.definitions.questions[id].prompt = 'Select owner';
  write(workflow, jsonText(config));
  assert.throws(() => applyConfigurationEdit(options, first.digest), /approve/);
  const revised = preview(options);
  assert.equal(revised.after.questionCatalog.digest, first.after.questionCatalog.digest);
  const applied = applyConfigurationEdit(options, revised.digest);
  assert.equal(applied.status.alignment, 'complete');
  assert.equal(applied.status.decisionSchema, 2);
  assert.equal(preview(options).effects.length, 0);
  assert.equal(configurationStatus({ ...options, scope: 'other' }).alignment, 'incomplete');
  write('policy.md', '## Review\nChanged authority.\n');
  assert.equal(configurationStatus(options).alignment, 'incomplete');
  write('policy.md', evidence);
  rollbackMigration({ root, journal: applied.journal! });
  assert.equal(snapshot(root)[name], before[name]);
});

test('A02 bind local principles without replacing authoritative prose; refuse missing headings', (t) => {
  const { root, write } = fixture(t);
  const body = '# Principles\nProtect maintainability with focused regression tests.\n';
  write('GUIDE.md', body);
  const decision = write('binding.md', 'Use the reviewed local principles as governing intent.');
  const before = snapshot(root);
  const options: ConfigurationEdit = {
    root,
    answers: {
      answers: {},
      alignment,
      configuration: {
        schemaVersion: 1,
        workflow: { context: { schemaVersion: 1, use: 'checks-only' } },
        philosophies: {
          packs: [],
          concepts: {
            schemaVersion: 1,
            bindings: [
              {
                id: 'local.intent',
                role: 'governing',
                relation: 'bind',
                scope: 'repository',
                source: { kind: 'local', ref: 'GUIDE.md#principles', sha256: digest(body) },
                decision,
              },
            ],
          },
        },
      },
    },
  };
  const result = preview(options);
  assert.equal(result.after.governing.state, 'effective');
  const applied = applyConfigurationEdit(options, result.digest);
  assert.equal(applied.status.governing.state, 'effective');
  assert.equal(snapshot(root)['GUIDE.md'], before['GUIDE.md']);
  assert.equal(preview(options).effects.length, 0);
  write('GUIDE.md', '# Other\nChanged intention.\n');
  assert.throws(() => preview(options), /governing/);
});

test('cross-scope collisions, nested projects, existing files and work moves refuse', (t) => {
  const { root, write } = fixture(t);
  const answers: ConfigurationEdit['answers'] = {
    answers: {},
    alignment,
    configuration: {
      schemaVersion: 1,
      workflow: { context: { schemaVersion: 1, use: 'checks-only' as const } },
    },
  };
  assert.throws(() => preview({ root, scope: 'missing', answers }), /scope/);
  write('.stavel-config/workflow.config.json', '{}');
  assert.throws(() => preview({ root, answers }), /unreferenced/);
  write('lib/stavel.config.json', '{"schemaVersion":1}');
  assert.throws(() => preview({ root, answers }), /project/);
});

test('A06 scoped edit preserves pin, custom paths, tests, false, instructions and siblings', (t) => {
  const { root, write } = fixture(t);
  const pin = jsonText({
    schemaVersion: 1,
    id: 'default',
    version: 3,
    documentation: { roots: ['handbook'], naming: { shape: 'typed', identifierCase: 'kebab' } },
    testing: {
      placement: 'separate',
      roots: ['checks'],
      patterns: ['**/*_test.py'],
      fallback: 'ask',
    },
  });
  write('.stavel-config/pin.json', pin);
  write(
    '.stavel-config/stavel.config.json',
    jsonText({
      schemaVersion: 1,
      baseline: { id: 'default', version: 3, path: 'pin.json', sha256: digest(pin) },
      topics: { workflow: 'custom/workflow.json', tooling: 'tools.json' },
    }),
  );
  write(
    '.stavel-config/tools.json',
    jsonText({ schemaVersion: 1, rules: { 'line-width': false } }),
  );
  write('AGENTS.md', 'Keep the existing independent test harness.');
  const path = '.stavel-config/custom/workflow.json';
  const current = jsonText({
    schemaVersion: 1,
    workflow: {
      context: { schemaVersion: 1, use: 'checks-only' },
      scopes: [
        {
          id: 'tool',
          path: 'packages/tool',
          configuration: { schemaVersion: 1, rules: { 'file-length': false } },
        },
        {
          id: 'lib',
          path: 'packages/lib',
          configuration: { schemaVersion: 1, rules: { 'file-length': false } },
        },
      ],
    },
  });
  write(path, current);
  const before = snapshot(root);
  const options: ConfigurationEdit = {
    root,
    scope: 'packages/tool',
    answers: {
      answers: {},
      alignment,
      configuration: {
        schemaVersion: 1,
        rules: { 'file-length': { enabled: true, maxLines: 300 } },
      },
    },
  };
  const result = preview(options);
  assert.equal(result.baseline.version, 3);
  assert.equal(result.afterPolicy.documentation?.naming?.shape, 'typed');
  assert.equal(result.afterPolicy.rules?.['line-width'], false);
  assert.deepEqual(result.afterPolicy.testing?.roots, ['checks']);
  assert.deepEqual(
    result.effects.map((row) => row.path),
    [path],
  );
  write('AGENTS.md', 'An intervening change.');
  assert.throws(() => applyConfigurationEdit(options, result.digest), /approve/);
  write('AGENTS.md', 'Keep the existing independent test harness.');
  const applied = applyConfigurationEdit(options, result.digest);
  assert.equal(preview(options).effects.length, 0);
  for (const [name, content] of Object.entries(before))
    if (name !== path) assert.equal(snapshot(root)[name], content);
  write(path, current + ' ');
  assert.throws(() => rollbackMigration({ root, journal: applied.journal! }));
});

test('unknown stored metadata on a selected decision cannot be erased by the supported editor', (t) => {
  const { root, options, write, name } = setup(t);
  write(
    name,
    jsonText({
      schemaVersion: 2,
      reviewRef: 'history.json',
      decisions: [
        {
          id,
          value: 'maintainer',
          scope: 'api',
          status: 'accepted',
          source: 'old:policy',
          newField: 1,
        },
      ],
    }),
  );
  const before = snapshot(root);
  assert.throws(() => preview(options), /metadata/);
  assert.deepEqual(snapshot(root), before);
});

test('only an isolated retirement may change historical always to never and leave the template untouched', (t) => {
  const { root, write } = fixture(t);
  const legacy = { generation: 'always', template: 'custom/legacy.md' };
  write(
    'stavel.config.json',
    jsonText({ schemaVersion: 1, workflow: { stories: legacy }, metadata: { future: true } }),
  );
  write(legacy.template, 'Historical content.');
  const before = snapshot(root);
  const edit = (stories: unknown): ConfigurationEdit => ({
    root,
    answers: {
      answers: {},
      alignment,
      configuration: { schemaVersion: 1, workflow: { stories: stories as never } },
    },
  });
  for (const value of [
    { generation: 'always' },
    { generation: 'never', template: 'new.md' },
    { generation: 'ask' },
  ])
    assert.throws(() => preview(edit(value)), /decline/);
  const options = edit({ generation: 'never' });
  const result = preview(options);
  assert.deepEqual(
    result.effects.map((e) => e.path),
    ['stavel.config.json'],
  );
  assert.deepEqual(snapshot(root), before);
  assert.deepEqual(result.afterPolicy.workflow?.stories, { ...legacy, generation: 'never' });
  const applied = applyConfigurationEdit(options, result.digest);
  assert.equal(applied.changed, 1);
  const after = snapshot(root);
  assert.equal(after[legacy.template], before[legacy.template]);
  assert.deepEqual(
    JSON.parse(Buffer.from(after['stavel.config.json'], 'base64').toString()).metadata,
    { future: true },
  );
  assert.equal(preview(options).effects.length, 0);
  rollbackMigration({ root, journal: applied.journal! });
  assert.equal(snapshot(root)['stavel.config.json'], before['stavel.config.json']);
});
