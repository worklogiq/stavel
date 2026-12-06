import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { captureIdea } from '../idea/application.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import { createPlan } from '../planning/planning.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { augmentInitializationPlan } from './initialization.service.js';
import { initializationReadiness } from './readiness.service.js';
import { readWork } from '../work/reader.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import type { AnswersDocument } from '../framework.types.js';

test('repeat lean initialization after first native capture preserves Markdown authority and never seeds JSON', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-native-repeat-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const sourceRoot = process.cwd();
  const answers: AnswersDocument = {
    useDefaults: true,
    alignment: { confirmed: true, instruction: 'user:fixture:native-repeat' },
    answers: {
      'project.name': 'Repeat fixture',
      'project.owner': 'Maintainer',
      'project.intent': 'Provide a tested library.',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'product.audience': 'Library developers',
      'product.scope': 'One library.',
      'product.outcomes': 'A useful tested API.',
      'data.ownership': 'No application persistence.',
    },
    configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
  };
  const initialize = () => {
    const base = createPlan({
      root,
      sourceRoot,
      name: 'Repeat fixture',
      track: 'greenfield',
      answers,
    });
    const config = configurationForAnswers(
      locateDistribution(sourceRoot).config,
      answers,
      base.decisions,
    );
    const plan = augmentInitializationPlan(base, { config, answers, sourceRoot });
    applyPlan(plan);
    return { plan, config };
  };
  const first = initialize();
  const capture = captureIdea({
    root,
    ownerId: 'product',
    text: 'Retain the actual library responsibility.',
    source: 'user:fixture:idea',
    requestId: 'repeat-native',
  });
  assert.equal(capture.state, 'captured', capture.reason);
  const before = fs.readFileSync(path.join(root, capture.recordPath!));
  const repeated = initialize();
  assert.equal(
    repeated.plan.operations.some((operation) => operation.path.endsWith('work-index.json')),
    false,
  );
  assert.equal(fs.existsSync(path.join(root, 'docs/internal/work-index.json')), false);
  assert(fs.readFileSync(path.join(root, capture.recordPath!)).equals(before));
  const report = readWork(workOptionsForConfiguration(root, first.config));
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items.length, 1);
  assert.equal(initializationReadiness({ root, sourceRoot }).state, 'ready');
});
