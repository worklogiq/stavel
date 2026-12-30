import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { captureIdea } from '../idea/application.service.js';
import { planIdeaCapture } from '../idea/planning.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { createPlan } from '../planning/planning.service.js';
import { readWork } from '../work/reader.service.js';
import { captureTask, planTaskCapture } from './capture.service.js';
import { planTaskPromotion } from './promotion.service.js';

function fixture(t: any) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-task-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      documentation: {
        roots: ['docs/internal'],
        naming: { shape: 'typed', identifierCase: 'kebab' },
        ownershipRoots: { tasks: 'docs/internal/tasks' },
        owners: [{ id: 'cli', role: 'capability', path: 'docs/internal/product/cli' }],
      },
    }),
  );
  fs.mkdirSync(path.join(root, 'docs/internal'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs/internal/work-index.json'),
    JSON.stringify({ schemaVersion: 2, capabilities: [] }),
  );
  return {
    root,
    sourceRoot: process.cwd(),
    text: 'Make scan safe',
    outcome: 'Ignored trees are not traversed',
    acceptance: ['Tracked files remain visible', 'Ignored content is untouched'],
    source: 'user:test:task',
    requestId: 'task-one',
  };
}

test('task capture is read-only until applied, owns one registered identity and refuses conflicting retries', (t) => {
  const options = fixture(t);
  const preview = planTaskCapture(options);
  assert.equal(preview.state, 'preview');
  assert(preview.recordPath!.startsWith('docs/internal/tasks/task-'));
  assert.equal(fs.existsSync(path.join(options.root, preview.recordPath!)), false);
  applyPlan(preview.plan!);
  const report = readWork({ target: options.root });
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].item.mode, 'TASK');
  assert.equal(report.items[0].item.workType, 'task');
  assert.deepEqual(report.items[0].item.acceptance, options.acceptance);
  assert.equal(captureTask(options).state, 'existing');
  assert.throws(() => captureTask({ ...options, outcome: 'Different outcome' }), /conflicts/);
  assert.throws(() => planTaskCapture({ ...options, acceptance: [] }), /acceptance/);
});

test('task plans bind configuration and refuse stale previews without creating a task', (t) => {
  const options = fixture(t);
  const preview = planTaskCapture(options);
  fs.appendFileSync(path.join(options.root, 'stavel.config.json'), ' ');
  assert.throws(() => applyPlan(preview.plan!), /changed|stale|hash/);
  assert.equal(fs.existsSync(path.join(options.root, preview.recordPath!)), false);
});

test('promotion preserves the original idea bytes, ID and source while creating one actionable task', (t) => {
  const options = fixture(t);
  const configFile = path.join(options.root, 'stavel.config.json');
  const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  delete config.documentation.naming;
  fs.writeFileSync(configFile, JSON.stringify(config));
  const idea = captureIdea(options);
  const original = fs.readFileSync(path.join(options.root, idea.recordPath!));
  const plan = planTaskPromotion({
    root: options.root,
    capabilityId: 'cli',
    itemId: idea.id!,
    outcome: options.outcome,
    acceptance: options.acceptance,
    source: 'user:test:promote',
  });
  applyPlan(plan);
  const report = readWork({ target: options.root });
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].item.id, idea.id);
  assert.equal(report.items[0].item.workType, 'task');
  assert(report.items[0].item.record.includes('/tasks/'));
  assert(fs.readFileSync(path.join(options.root, idea.recordPath!)).equals(original));
  assert.equal(captureIdea(options).state, 'existing');
  const retry = planTaskPromotion({
    root: options.root,
    capabilityId: 'cli',
    itemId: idea.id!,
    outcome: options.outcome,
    acceptance: options.acceptance,
    source: 'user:test:promote',
  });
  assert.equal(retry.decisions.existingId, idea.id);
  assert.equal(retry.operations.length, 0);
});

test('actual adopters reuse edited default IDEA and TASK templates under a relocated framework home', (t) => {
  for (const kind of ['idea', 'task'] as const) {
    const options = fixture(t);
    const adoption = createPlan({
      root: options.root,
      sourceRoot: options.sourceRoot,
      name: 'Template adopter',
      mode: 'migrate',
      frameworkPath: 'handbook',
      answers: {
        useDefaults: true,
        configuration: {
          schemaVersion: 1,
          documentation: {
            naming: { shape: 'typed', identifierCase: 'kebab' },
            delivery: 'legacy',
          },
          workflow: { gitProtection: { enabled: false } },
        },
        answers: {
          'project.name': 'Template adopter',
          'project.intent': 'Preserve editable capture templates.',
          'source.languages': ['typescript'],
          'verification.commands': 'node --test',
          'documentation.naming.style': 'typed',
        },
        alignment: { confirmed: true, instruction: 'user:test:aligned-template-adoption' },
      },
    });
    applyPlan(adoption);
    fs.writeFileSync(
      path.join(options.root, 'handbook/work-index.json'),
      JSON.stringify({ schemaVersion: 2, capabilities: [] }),
    );
    const templatePath = `handbook/templates/execution/${kind}.template.md`;
    const template =
      fs.readFileSync(path.join(options.root, templatePath), 'utf8') +
      '\n## Local capture review\nKeep this adopted convention.\n';
    fs.writeFileSync(path.join(options.root, templatePath), template);
    const prepared = kind === 'task' ? planTaskCapture(options) : planIdeaCapture(options);
    assert.equal(prepared.state, 'preview');
    const content = Buffer.from(
      prepared.plan!.operations.find((operation) => operation.path === prepared.recordPath)!
        .content!,
      'base64',
    ).toString('utf8');
    assert.match(content, /Local capture review/);
    assert.equal(fs.readFileSync(path.join(options.root, templatePath), 'utf8'), template);
    assert.equal(fs.existsSync(path.join(options.root, prepared.recordPath!)), false);
    fs.appendFileSync(path.join(options.root, templatePath), '\nChanged after review.\n');
    assert.throws(() => applyPlan(prepared.plan!), /stale|changed|hash/);
    assert.equal(fs.existsSync(path.join(options.root, prepared.recordPath!)), false);
    fs.unlinkSync(path.join(options.root, templatePath));
    assert.throws(
      () => (kind === 'task' ? planTaskCapture(options) : planIdeaCapture(options)),
      /installed editable capture template is missing/,
    );
    assert.equal(fs.existsSync(path.join(options.root, prepared.recordPath!)), false);
  }
});
