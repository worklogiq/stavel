import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fixture, subject } from '../philosophies/concept.fixture.js';
import { resolveEngineeringContext as read } from './engineering-context.service.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { exportSkill } from '../export/export.service.js';
import { checkRepository } from '../checking/checking.service.js';

const scope = 'packages/api';
function setup(t: test.TestContext) {
  const f = fixture(t);
  const { root, write, directory } = f;
  const set = (file: string, data: unknown) => write(file, JSON.stringify(data));
  const decisions: Record<string, unknown> = {
    'project.name': 'Reports',
    'project.intent': 'Support secure report downloads',
    'project.owner': 'team',
    'workflow.mode': 'bootstrap',
    'documentation.taxonomy': 'default',
    'documentation.audiences': 'public-and-internal',
    'documentation.lifecycle': 'default',
    'documentation.naming.style': 'kebab-case',
    'verification.commands': 'npm test',
    'tooling.modules': 'markdown-defaults',
    'verification.testPlacement': 'profile-default',
  };
  const save = () =>
    set('.stavel.json', {
      format: 2,
      product: 'stavel',
      entrypoint: 'AGENTS.md',
      framework_path: 'docs',
      track: 'existing',
      files: {},
      alignment: { confirmed: true, instruction: 'user:accepted-setup' },
      decisions,
    });
  save();
  for (const key of ['STAVEL_INTENT_AUTHORITY', 'STAVEL_REVIEW_AUTHORITY']) {
    const before = process.env[key];
    delete process.env[key];
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  return { ...f, root, directory, save, decisions, set };
}

test('historical packets neither qualify nor block live plans unless selected or shared', (t) => {
  const { root, write, set } = setup(t);
  set('stavel.config.json', { schemaVersion: 1, documentation: { roots: ['docs'] } });
  set('docs/work-index.json', {
    schemaVersion: 2,
    capabilities: [{ id: 'exports', statusFile: 'api/status.json' }],
  });
  const packetManifest = 'docs/api/history/packet.manifest.json';
  set(packetManifest, { schemaVersion: 1 });
  write('docs/api/history/plan.md', '# Old release');
  const status = (...states: string[]) => {
    const items = states.map((state, i) => {
      const record = 'request-' + i + '.md';
      write('docs/api/' + record, '# Request ' + i);
      return {
        id: 'release-' + i,
        mode: 'REVIEW',
        workType: 'initiative',
        record,
        title: 'Release',
        tracker: 'history/plan.md',
        status: state,
        implementationStatus: state === 'completed' ? 'complete' : 'not-started',
        phase: state === 'completed' ? 'closed' : 'design',
        blockers: [],
        history: [],
        nextAction: 'Check evidence.',
      };
    });
    set('docs/api/status.json', {
      schemaVersion: 2,
      capabilityId: 'exports',
      title: 'API',
      owner: 'exports',
      updated: '2026-12-27',
      items,
    });
  };
  status('completed');
  const opts = { root, stage: 'design' };
  const history = read(opts);
  assert.equal(history.planning, 'absent');
  assert(history.rows.some((r) => r.kind === 'packet-history' && r.id === packetManifest));
  assert(!history.diagnostics.some((d) => d.code === 'packet'));
  assert.equal(read({ ...opts, packetManifest }).gate.result, 'blocked');
  for (const states of [['active'], ['completed', 'paused'], ['blocked', 'completed']]) {
    status(...states);
    const live = read(opts);
    assert.equal(live.planning, 'unavailable');
    assert.equal(live.gate.result, 'blocked');
    assert(live.diagnostics.some((d) => d.code === 'packet'));
  }
});

test('A07 clean API and dashboard revisions change alignment and preserve approved choices without adoption', (t) => {
  const { root, directory, set, write, decisions, save } = setup(t);
  const ids = [
    'backend.api',
    'architecture',
    'testing',
    'security',
    'security.authorization',
    'privacy',
  ];
  write(scope + '/package.json', '{"dependencies":{"express":"5"}}');
  write(
    'rules.md',
    ids.map((id) => '## ' + id.replaceAll('.', '-') + '\nTest ' + id + ' denials.\n').join('\n'),
  );
  set('stavel.config.json', {
    schemaVersion: 1,
    workflow: {
      context: { schemaVersion: 1, mode: 'enforce' },
      work: { participation: 'disabled' },
    },
    philosophies: {
      packs: [],
      concepts: {
        schemaVersion: 1,
        project: 'reports',
        surfaces: { [scope]: ['protected-data'] },
        omissions: [
          { id: 'browser', scope, concepts: ['ui.frontend', 'accessibility'], reason: 'API only' },
        ],
        bindings: ids.map((id) => subject(id, 'rules.md#' + id.replaceAll('.', '-'))),
      },
    },
  });
  const before = snapshot(root);
  const authority = (process.env.STAVEL_INTENT_AUTHORITY = path.join(directory, 'history.json'));
  const intent = path.join(directory, 'request.json');
  const records: unknown[] = [];
  const digests = new Set<string>();
  for (const revision of [1, 2, 3]) {
    const dashboard = revision === 2,
      intentRef = 'request:17/' + revision;
    const record = {
      schemaVersion: 1,
      id: 'change-17',
      revision,
      supersedes: revision === 1 ? undefined : revision - 1,
      project: 'reports',
      scope,
      owner: 'exports',
      source: intentRef,
      issuer: 'requester',
      outcome: dashboard ? 'Design the first dashboard' : 'Design the API',
      proposedSurfaces: [dashboard ? 'browser-ui' : 'service-api'],
    };
    records.push(record);
    fs.writeFileSync(authority, JSON.stringify({ schemaVersion: 1, repository: root, records }));
    fs.writeFileSync(intent, JSON.stringify(record));
    const opts = { root, scope, stage: 'design' };
    const view = read({ ...opts, intent });
    assert.equal(
      view.inputsDigest,
      read({ ...opts, intentRef, concept: 'backend.api' }).inputsDigest,
    );
    assert.deepEqual(view.unresolved, dashboard ? ['interfaces.expectations'] : []);
    assert.equal(view.alignment, dashboard ? 'incomplete' : 'complete');
    assert.deepEqual(view.unresolvedSources, dashboard ? ['accessibility', 'ui.frontend'] : []);
    assert.equal(view.conflicts.length, dashboard ? 2 : 0);
    if (dashboard) {
      assert.equal(view.gate.result, 'blocked');
      assert.equal(
        view.questions.find((q) => q.id === 'interfaces.expectations')?.triggerSource,
        intentRef,
      );
    }
    digests.add(view.inputsDigest);
  }
  assert.equal(digests.size, 3);
  assert.deepEqual(snapshot(root), before);
  write(scope + '/view.tsx', '<main />');
  decisions['interfaces.expectations'] = {
    status: 'not-applicable',
    reason: 'Historical API exclusion',
  };
  save();
  const r = read({ root, scope, stage: 'design', intentRef: 'request:17/3' });
  assert.deepEqual(r.unresolved, ['interfaces.expectations']);
  assert.equal(
    r.questions.find((q) => q.id === 'interfaces.expectations')?.evidence,
    'contradicted',
  );
});

test('R2/D2 stale design and missing public docs block the transition', async (t) => {
  const { root, directory, write, set } = setup(t);
  const guide = 'docs/api/book.md';
  const book =
    '# Contracts\n\n## Product\nServe downloads.\n## Scope\nKeep exports secure.\n' +
    '## Design\nReject other accounts.\n## Tests\nRun denial tests.\n';
  write(guide, book);
  write('docs/api/task.md', '# Active request\n\nVerify download isolation.\n');
  write('docs/api/standards.md', '## Http\nCheck authenticated streams.\n');
  const declaration = {
    schemaVersion: 1,
    id: 'exports',
    parent: 'reports',
    maturity: 'active',
    activation: 'decision:17',
    owns: [scope],
    surfaces: ['public-api', 'service-api', 'protected-data'],
    roles: {
      product: { owner: 'reports', ref: guide + '#product' },
      requirements: { ref: guide + '#scope' },
      design: { ref: guide + '#design' },
      'test-plan': { ref: guide + '#tests' },
    },
  };
  const config = set('stavel.config.json', {
    schemaVersion: 1,
    documentation: {
      roots: ['docs'],
      owners: [
        {
          id: 'reports',
          role: 'product',
          path: 'docs',
          canonical: { 'artifact.product-overview': guide },
        },
        { id: 'exports', path: 'docs/api', role: 'capability', parent: 'reports', declaration },
      ],
    },
    workflow: { context: { schemaVersion: 1, mode: 'enforce' }, work: { backend: 'legacy-json' } },
    philosophies: {
      packs: [],
      concepts: {
        schemaVersion: 1,
        bindings: [subject('backend.api', 'docs/api/standards.md#http')],
      },
    },
  });
  set('docs/work-index.json', {
    schemaVersion: 2,
    capabilities: [{ id: 'exports', statusFile: 'api/status.json' }],
  });
  set('docs/api/status.json', {
    schemaVersion: 2,
    capabilityId: 'exports',
    title: 'API',
    owner: 'exports',
    updated: '2026-12-27',
    items: [
      {
        id: 'TASK-103',
        mode: 'TASK',
        workType: 'task',
        record: 'task.md',
        title: 'CSV',
        status: 'active',
        phase: 'design',
        implementationStatus: 'not-started',
        blockers: [],
        history: [],
        nextAction: 'Review.',
      },
    ],
  });
  const intentRef = 'request:103/1';
  const record = {
    schemaVersion: 1,
    id: 'change-103',
    revision: 1,
    project: 'reports',
    scope,
    owner: 'exports',
    source: intentRef,
    issuer: 'requester',
    outcome: 'Design protected CSV exports',
    proposedSurfaces: ['service-api'],
  };
  const history = (process.env.STAVEL_INTENT_AUTHORITY = path.join(directory, 'intents.json'));
  fs.writeFileSync(
    history,
    JSON.stringify({ schemaVersion: 1, repository: root, records: [record] }),
  );
  const authority = (process.env.STAVEL_REVIEW_AUTHORITY = path.join(directory, 'authority.json'));
  fs.writeFileSync(
    authority,
    JSON.stringify({
      policy: {
        version: 1,
        repository: root,
        design: 'none',
        grantors: ['owner'],
        controls: { [config.ref]: config.sha256 },
        allowTaskException: false,
      },
      grants: [
        { rule: 'artifact-coverage', role: 'design', owner: 'exports', subject: 'a'.repeat(64) },
      ],
    }),
  );
  const before = snapshot(root);
  const options = { root, scope, intentRef, stage: 'design' };
  const report = read(options);
  assert.equal(report.inspectionCoverage, 'complete', JSON.stringify(report.associations.reason));
  assert.equal(report.roles.product, 'inherited');
  assert.equal(report.roles.requirements, 'present');
  assert.equal(report.roles.design, 'stale');
  const output = path.join(directory, 'portable');
  exportSkill({ output });
  const portable = read({ ...options, sourceRoot: path.join(output, 'assets/framework') });
  assert.equal(portable.inputsDigest, report.inputsDigest);
  assert.deepEqual(portable.gate, report.gate);
  assert.equal(report.roles['test-plan'], 'present');
  assert.equal(report.roles['public-docs'], 'missing');
  assert.equal(report.work[0].id, 'TASK-103');
  assert.equal(report.work[0].phase, 'design');
  assert.equal(report.gate.result, 'blocked');
  assert.equal(report.readiness.authoring, true);
  assert(!report.readiness.design && !report.readiness.execute && !report.authorized);
  const text = read({ ...options, text: 'backend.api', at: report.inputsDigest });
  assert.equal(text.text, '## Http\nCheck authenticated streams.\n');
  assert.equal(text.blockerCount, report.blockerCount);
  assert.match(
    read({ ...options, text: 'exports:design', at: report.inputsDigest }).text!,
    /Reject other/,
  );
  const gate = await checkRepository({ root, scope, context: { stage: 'design', intentRef } });
  assert.equal(gate.context?.inputsDigest, report.inputsDigest);
  assert(gate.diagnostics.some((d) => d.ruleId === 'context-gate' && d.severity === 'error'));
  assert.deepEqual(snapshot(root), before);
});

test('first-adopter context exposes template delivery and retired policy without selecting changes', (t) => {
  const { root, set } = setup(t);
  for (const generation of ['ask', 'always']) {
    set('stavel.config.json', {
      schemaVersion: 1,
      documentation: { delivery: 'lean' },
      workflow: { stories: { generation, template: 'old.md' } },
    });
    const before = snapshot(root);
    const result = read({ root, stage: 'plan', limit: 100 });
    const details = (id: string) => result.rows.find((row) => row.id === id)?.details;
    assert.deepEqual(details('work.story-retirement'), {
      state: 'retired',
      selection: { generation, template: 'old.md' },
      requiresAmendment: generation === 'always',
    });
    const templates = details('template-delivery') as { inherited: string[]; seed: string[] };
    assert.ok(templates.inherited.length);
    assert.equal(
      templates.seed.some((name) => templates.inherited.includes(name)),
      false,
    );
    if (generation === 'always') assert.equal(result.gate.result, 'blocked');
    assert.deepEqual(snapshot(root), before);
  }
});
