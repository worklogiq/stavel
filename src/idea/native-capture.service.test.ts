import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { captureIdea } from './application.service.js';
import { planIdeaCapture } from './planning.service.js';
import { captureTask } from '../task/capture.service.js';
import { planTaskPromotion } from '../task/promotion.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { readWork } from '../work/reader.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import type { FrameworkConfig } from '../framework.types.js';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-native-capture-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const config = JSON.parse(
    fs.readFileSync('config/default.profile.json', 'utf8'),
  ) as FrameworkConfig;
  config.documentation!.owners = [
    { id: 'architecture', role: 'grouping', path: 'docs/internal/architecture' },
  ];
  fs.writeFileSync(path.join(root, 'stavel.config.json'), JSON.stringify(config));
  return { root, config, work: workOptionsForConfiguration(root, config) };
}

test(
  'first native IDEA activates actual architecture ownership on demand ' +
    'and retries preserve literal capture',
  (t) => {
    const f = fixture(t),
      options = {
        root: f.root,
        ownerId: 'architecture',
        text: 'Preserve validate-before-write.',
        source: 'user:fixture:native-idea',
        requestId: 'native-idea-1',
      };
    const before = fs.readFileSync(path.join(f.root, 'stavel.config.json'));
    const preview = planIdeaCapture(options);
    assert.equal(preview.state, 'preview', preview.reason);
    assert.equal(readWork(f.work).state, 'empty');
    assert.deepEqual(fs.readdirSync(f.root), ['stavel.config.json']);
    const captured = captureIdea(options);
    assert.equal(captured.state, 'captured');
    const report = readWork(f.work);
    assert.equal(report.state, 'ready', report.issues.join('; '));
    assert.equal(report.items.length, 1);
    assert.equal(report.items[0].capabilityId, 'architecture');
    assert.equal(report.capabilities.length, 0);
    const record = fs.readFileSync(path.join(f.root, captured.recordPath!), 'utf8');
    assert(record.includes('Preserve validate-before-write.'));
    assert(record.includes('stavel:work v1'));
    assert.equal(captureIdea(options).state, 'existing');
    assert.equal(fs.readFileSync(path.join(f.root, captured.recordPath!), 'utf8'), record);
    assert(fs.readFileSync(path.join(f.root, 'stavel.config.json')).equals(before));
    assert.equal(fs.existsSync(path.join(f.root, 'docs/internal/work-index.json')), false);
  },
);

test('native TASK and idea promotion preserve identity and external inputs without manufacturing capabilities', (t) => {
  const f = fixture(t),
    idea = captureIdea({
      root: f.root,
      ownerId: 'architecture',
      text: 'External ticket EX-12 needs atomic validation.',
      source: 'external:EX-12',
      requestId: 'promote-1',
    });
  const original = fs.readFileSync(path.join(f.root, idea.recordPath!), 'utf8');
  const promotion = planTaskPromotion({
    root: f.root,
    capabilityId: 'architecture',
    itemId: idea.id!,
    outcome: 'Invalid batches produce no writes.',
    acceptance: ['All items validate before the first effect.'],
    source: 'user:fixture:promote',
  });
  applyPlan(promotion);
  const report = readWork(f.work);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].item.id, idea.id);
  assert.equal(report.items[0].item.workType, 'task');
  const retained = fs.readFileSync(path.join(f.root, idea.recordPath!), 'utf8');
  assert(retained.includes('External ticket EX-12 needs atomic validation.'));
  assert(retained.includes(original.match(/<!-- stavel:idea[\s\S]*?-->/)![0]));
  const direct = captureTask({
    root: f.root,
    ownerId: 'architecture',
    text: 'Fix EX-13 flag handling.',
    outcome: 'False strings stay false.',
    acceptance: ['false maps to false'],
    source: 'external:EX-13',
    requestId: 'task-1',
  });
  assert.equal(direct.state, 'captured');
  assert.equal(readWork(f.work).items.length, 2);
});
