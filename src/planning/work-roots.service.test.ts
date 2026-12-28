import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { planDefectCapture } from '../idea/defect.service.js';
import { planIdeaCapture } from '../idea/planning.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import { createPlan } from './planning.service.js';

test('mapped framework roots also bound first native capture discovery', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-mapped-native-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const sourceRoot = process.cwd();
  const planned = createPlan({
    root,
    sourceRoot,
    name: 'Mapped project',
    frameworkPath: 'engineering/governance',
    track: 'greenfield',
    answers: {
      useDefaults: true,
      alignment: { confirmed: true, instruction: 'Select this governance home for the project.' },
      configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
      answers: {
        'project.name': 'Mapped project',
        'project.intent': 'Test bounded native capture in a custom documentation home.',
        'source.languages': ['typescript'],
        'verification.commands': 'npm test',
      },
    },
  });
  applyPlan(planned);
  const config = resolveRepositoryConfiguration({
    root,
    packagedBaseline: locateDistribution(sourceRoot).config,
  }).config;
  const work = workOptionsForConfiguration(root, config);
  assert.deepEqual(work.roots, ['engineering/governance']);
  const capture = planIdeaCapture({
    root,
    sourceRoot,
    ownerId: 'product',
    text: 'Keep cache tooling bounded.',
  });
  assert.equal(capture.state, 'preview', JSON.stringify(capture.questions));
  applyPlan(capture.plan!);
  const report = readWork(work);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items.length, 1);
  assert(report.items[0].sourceFile.startsWith('engineering/governance/ideas/'));
  const home = 'engineering/governance';
  const template = path.join(root, home, 'templates/execution/defect.md');
  fs.appendFileSync(template, '\nFollow local triage guidance.\n');
  const options = {
    root,
    sourceRoot,
    ownerId: 'product',
    summary: 'A missing header',
    observed: null,
    expected: 'Always include a header',
    source: 'user:test',
    requestId: 'relocated',
  };
  const defect = planDefectCapture(options);
  assert.equal(defect.state, 'preview', JSON.stringify(defect.questions));
  assert.ok(defect.recordPath!.startsWith(home + '/dev/defects/'), defect.recordPath);
  applyPlan(defect.plan!);
  assert.match(
    fs.readFileSync(path.join(root, defect.recordPath!), 'utf8'),
    /Follow local triage guidance/,
  );
  assert.equal(readWork(work).items.length, 2);
  fs.unlinkSync(template);
  assert.throws(() => planDefectCapture({ ...options, requestId: 'absent' }), /missing/);
});
