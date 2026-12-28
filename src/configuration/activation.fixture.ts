import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { digest, fileHash, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { requiredPhilosophyPlan } from '../philosophies/philosophy-planning.fixture.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import { pins } from '../philosophies/subject-pins.fixture.js';
import { applyConfigurationEdit, previewConfigurationEdit } from './config-edit.service.js';
import { activationStatus, planActivation } from './activation.service.js';

export const activationFile = '.stavel-config/activation.json';

// Synthetic protected host. Trial references test evidence binding, not real host enforcement.
export function activationFixture(
  t: TestContext,
  selection: 'pending' | 'content' | 'foreign' = 'pending',
) {
  const { root, manifest, publish, local, read, options } = pins(t);
  const key = 'STAVEL_REVIEW_AUTHORITY';
  const prior = process.env[key];
  delete process.env[key];
  t.after(() => {
    if (prior === undefined) delete process.env[key];
    else process.env[key] = prior;
  });
  if (selection !== 'foreign') {
    manifest.profiles!.push({
      id: 'worklogiq.full-lifecycle',
      configuration: { schemaVersion: 1, rules: { encoding: true } },
    });
    publish('1.1.0');
    local(
      '.stavel-config/stavel.config.json',
      jsonText({
        schemaVersion: 1,
        topics: { workflow: 'ops.json', decisions: 'answers.json' },
      }),
    );
    local('.stavel-config/answers.json', jsonText({ schemaVersion: 1, decisions: [] }));
    local(
      '.stavel-config/ops.json',
      jsonText({
        schemaVersion: 1,
        workflow: {
          review: { design: 'required-for-substantial', allowTaskException: false },
          context: { schemaVersion: 1, use: 'checks-only', mode: 'warn' },
        },
      }),
    );
    const request = options();
    applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
    if (selection === 'pending') {
      const edit = {
        root,
        profile: 'cli',
        worklogiqDefaults: true,
        answers: { answers: {}, alignment: request.alignment },
      };
      const preview = previewConfigurationEdit(edit);
      assert.equal(preview.state, 'preview');
      applyConfigurationEdit(edit, preview.digest);
    }
  }
  const store = path.join(path.dirname(root), 'external.json');
  local('control.ts', 'requireApproval()');
  const policy = {
    version: 1,
    repository: root,
    controls: { 'control.ts': digest('requireApproval()') },
    grantors: ['external', 'owner'],
    design: 'required-for-substantial',
    allowTaskException: false,
    delivery: {
      close: 'required',
      pr: 'optional',
      base: 'HEAD',
      implementers: ['owner'],
      receipts: [],
    },
    activation: {
      scope: '.',
      host: 'host1',
      skill: digest('loaded fixture skill'),
      verifier: 'external',
      operator: 'owner',
      source: digest('fixture revision'),
    },
  };
  const grants: Record<string, unknown>[] = [];
  const save = () => fs.writeFileSync(store, jsonText({ policy, grants }));
  process.env[key] = store;
  save();
  const status = () => activationStatus(root);
  const authorize = () => {
    const { subject } = status();
    assert(subject);
    const common = {
      subject,
      from: '2025-01-01T00:00:00.000Z',
      until: '2099-01-01T00:00:00.000Z',
      revoked: false,
    };
    const controls = ['design', 'plan', 'strict', 'exceptions', 'vibe', 'review', 'close'];
    const trials = controls.flatMap((control) =>
      ['direct', 'resume', 'skill'].map((route) => ({
        control,
        route,
        positive: digest([subject, control, route, 'allowed'].join('/')),
        negative: digest([subject, control, route, 'denied'].join('/')),
      })),
    );
    const qualification = {
      ...common,
      id: 'q1',
      rule: 'preset-qualification',
      grantor: 'external',
      trials,
    };
    const promotion = {
      ...common,
      id: 'p1',
      rule: 'preset-promotion',
      grantor: 'owner',
      qualification: qualification.id,
      prior: fileHash(root, activationFile),
    };
    const restore = {
      ...common,
      id: 'r1',
      rule: 'preset-restore',
      grantor: 'owner',
      promotion: promotion.id,
      prior: promotion.prior,
    };
    grants.push(qualification, promotion);
    save();
    return { qualification, promotion, restore };
  };
  const plan = () => planActivation({ root, approval: 'p1' });
  return { root, local, read, store, policy, grants, save, status, authorize, plan };
}
