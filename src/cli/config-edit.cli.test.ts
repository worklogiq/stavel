import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fixture } from '../philosophies/concept.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { previewConfigurationEdit } from '../configuration/config-edit.service.js';
import { getQuestions } from '../inspection/questions.service.js';
import { runConfigEdit } from './config-edit.cli.js';
import type { CliCommandContext } from './cli.types.js';
import type { AnswersDocument } from '../framework.types.js';

test('A07 dashboard question agrees across guided and headless routes, I3 invalidates I2', async (t) => {
  const { root, directory, write } = fixture(t);
  const scope = 'packages/api';
  const set = (name: string, value: unknown) => write(name, JSON.stringify(value));
  set('.stavel.json', {
    format: 2,
    product: 'stavel',
    entrypoint: 'AGENTS.md',
    framework_path: 'docs',
    track: 'existing',
    files: {},
    alignment: { confirmed: true, instruction: 'maintainer:setup' },
    decisions: {
      'project.name': 'Reports',
      'project.intent': 'Support downloads',
      'project.owner': 'team',
      'workflow.mode': 'bootstrap',
      'documentation.taxonomy': 'default',
      'documentation.audiences': 'public-and-internal',
      'documentation.lifecycle': 'default',
      'documentation.naming.style': 'kebab-case',
      'verification.commands': 'npm test',
      'tooling.modules': 'markdown-defaults',
      'verification.testPlacement': 'profile-default',
    },
  });
  set('.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    topics: { workflow: 'scope.json', philosophies: 'guidance.json' },
  });
  set('.stavel-config/scope.json', {
    schemaVersion: 1,
    workflow: { work: { participation: 'disabled' } },
  });
  set('.stavel-config/guidance.json', {
    schemaVersion: 1,
    philosophies: {
      packs: [],
      concepts: {
        schemaVersion: 1,
        project: 'reports',
        omissions: [
          { id: 'browser', scope, concepts: ['ui.frontend', 'accessibility'], reason: 'API only' },
        ],
      },
    },
  });
  const before = snapshot(root);
  const key = 'STAVEL_INTENT_AUTHORITY',
    previous = process.env[key];
  const authority = path.join(directory, 'requests.json');
  process.env[key] = authority;
  t.after(() => {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  });
  const records: unknown[] = [];
  function issue(revision: number) {
    const source = 'request:17/' + revision;
    records.push({
      schemaVersion: 1,
      id: 'change-17',
      revision,
      supersedes: revision === 1 ? undefined : revision - 1,
      project: 'reports',
      scope,
      owner: 'reports',
      source,
      issuer: 'maintainer',
      outcome: 'Support exports',
      proposedSurfaces: [revision === 2 ? 'browser-ui' : 'service-api'],
    });
    fs.writeFileSync(authority, JSON.stringify({ schemaVersion: 1, repository: root, records }));
    return source;
  }
  let intent = issue(1);
  const call = async (
    mode: 'status' | 'edit',
    answers?: AnswersDocument,
    approve?: string,
    ask?: CliCommandContext['ask'],
  ) => {
    const values = { scope, 'intent-ref': intent, ...(approve ? { approve } : {}) };
    const flags = new Set(mode === 'status' ? [] : ['decisions-v2', approve ? 'apply' : 'preview']);
    let output = '';
    const c = {
      values,
      flags,
      parsed: { command: 'config', subcommand: mode, values, flags },
      answers,
      ask,
      authorKind: 'deterministic',
      required: () => approve!,
      out: (s: string) => {
        output += s;
      },
    } as unknown as CliCommandContext;
    const status = await runConfigEdit(c, root);
    return { status, report: JSON.parse(output) };
  };
  assert.equal((await call('status')).report.alignment, 'complete');
  intent = issue(2);
  const id = 'interfaces.expectations';
  assert.deepEqual((await call('status')).report.unresolved, [id]);
  assert.deepEqual(getQuestions({ root, scope, intentRef: intent }).unresolved, [id]);
  assert.equal((await call('edit')).status, 2);
  const prompts: string[] = [];
  const guided = await call('edit', undefined, undefined, async (prompt) => {
    prompts.push(prompt);
    return prompt.includes(id + ':')
      ? 'Check keyboard navigation, localization, forms, error wording and browser tests.'
      : 'align';
  });
  assert.equal(guided.status, 0);
  assert.equal(prompts.length, 2);
  const { answers, digest } = guided.report;
  const headless = await call('edit', answers);
  assert.equal(headless.report.digest, digest);
  assert.deepEqual(snapshot(root), before);
  assert.deepEqual(headless.report.after.unresolvedSources, ['accessibility', 'ui.frontend']);
  const applied = await call('edit', answers, digest);
  assert.equal(applied.report.status.alignment, 'complete');
  assert.equal(applied.report.status.conflicts.length, 2);
  const next = await call('edit', answers);
  assert.equal(next.report.effects.length, 0);
  intent = issue(3);
  await assert.rejects(call('edit', answers, next.report.digest), /Inactive|approve/);
  assert.deepEqual((await call('status')).report.unresolved, []);
  const naming = previewConfigurationEdit({
    root,
    decisionsV2: true,
    answers: {
      alignment: answers.alignment,
      answers: { 'documentation.naming.style': 'typed', 'verification.testPlacement': 'colocated' },
    },
  });
  assert.equal(naming.state, 'preview', JSON.stringify(naming.unresolved));
  assert.equal(naming.afterPolicy.documentation?.naming?.shape, 'typed');
  assert.equal(naming.afterPolicy.testing?.placement, 'colocated');
});
