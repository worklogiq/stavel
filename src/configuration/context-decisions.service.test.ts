import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../philosophies/concept.fixture.js';
import { snapshot } from './configuration.fixture.js';
import { resolveEngineeringContext as read } from '../inspection/engineering-context.service.js';
import type { ConfigurationDecision } from './configuration.types.js';

const id = 'review.owner';
function setup(t: test.TestContext) {
  const { root, write } = fixture(t);
  const set = (name: string, data: unknown) =>
    write(
      '.stavel-config/' + name + '.json',
      JSON.stringify({ schemaVersion: 1, ...(data as object) }),
    );
  set('stavel.config', { topics: { decisions: 'decisions.json', workflow: 'workflow.json' } });
  const configure = (overrides: Record<string, unknown> = {}) =>
    set('workflow', {
      workflow: {
        context: { schemaVersion: 1, use: 'checks-only', mode: 'enforce' },
        work: { participation: 'disabled' },
        definitions: {
          checks: { review: { id: 'review', required: true, dependencies: ['questions.' + id] } },
          questions: {
            [id]: {
              id,
              group: 'review',
              version: 1,
              required: true,
              prompt: 'Select review owner.',
              type: 'choice',
              options: ['team', 'maintainer'],
              default: 'team',
              ...overrides,
            },
          },
        },
      },
    });
  const decide = (...decisions: ConfigurationDecision[]) => set('decisions', { decisions });
  configure();
  decide();
  const choice = {
    id,
    scope: 'api',
    status: 'accepted' as const,
    value: 'team',
    source: 'decision.md#review',
  };
  const inspect = () => read({ root, scope: 'api', stage: 'plan' });
  return { root, write, configure, decide, choice, inspect };
}

test('answer dependencies do not inherit an unrelated CLI trigger from package metadata', (t) => {
  const { root, write } = fixture(t);
  write('package.json', JSON.stringify({ bin: 'tool.js', browser: 'client.js' }));
  const before = snapshot(root);
  const { questions, observedSurfaces, unknown } = read({ root });
  assert.ok(observedSurfaces.includes('cli'));
  const layout = questions.find((q) => q.id === 'verification.testLayout')!;
  assert.ok(unknown.includes(layout.id));
  assert.deepEqual(layout.reasons, ['unresolved-dependency']);
  assert.equal(layout.triggerSource, undefined);
  const ui = questions.find((q) => q.id === 'interfaces.expectations')!;
  assert.deepEqual(ui.reasons, ['browser-ui']);
  assert.equal(ui.triggerSource, 'package.json');
  assert.deepEqual(snapshot(root), before);
});

test('A08 selected controls ask only the applicable sourced question; no future default consent', (t) => {
  const { inspect, decide, choice, write, root } = setup(t);
  const gap = inspect();
  assert.deepEqual(gap.unresolved, [id]);
  assert.equal(gap.questions[0].answered, false);
  assert.equal(gap.gate.result, 'blocked');
  decide({ ...choice, scope: 'cli' });
  assert.deepEqual(inspect().unresolved, [id]);
  decide(choice);
  assert.equal(inspect().questions[0].validity, 'valid');
  assert.equal(inspect().questions[0].evidence, 'missing');
  write('decision.md', '## Review\nThe team owns review.\n');
  const before = snapshot(root);
  const result = inspect();
  assert.equal(result.alignment, 'complete');
  assert.equal(result.questions[0].evidence, 'supported');
  assert.equal(result.questions[0].answerSource, 'decision.md#review');
  assert.equal(result.questions[0].answerScope, 'api');
  assert.deepEqual(snapshot(root), before);
});

test('A09/A10 preserve compatible scoped answers, diagnose unsupported changes and reject stale reads', (t) => {
  const { inspect, configure, decide, choice, write, root } = setup(t);
  write('decision.md', '## Review\nThe team owns review.\n');
  const { version, questionDigest } = inspect().questions[0];
  const original = { ...choice, questionVersion: version, questionDigest };
  decide(original);
  const before = inspect();
  assert.equal(before.alignment, 'complete');
  configure({ prompt: 'Who performs review?' });
  const editorial = inspect();
  assert.equal(editorial.questionCatalog.digest, before.questionCatalog.digest);
  assert.equal(editorial.alignment, 'complete');
  assert.notEqual(editorial.inputsDigest, before.inputsDigest);
  assert.throws(
    () => read({ root, scope: 'api', stage: 'plan', at: before.inputsDigest }),
    /Stale/,
  );
  configure({ version: 2, options: ['team', 'maintainer', 'independent'] });
  assert.equal(inspect().alignment, 'complete');
  assert.equal(inspect().questions[0].history, 'revised');
  configure({ version: 2, options: ['maintainer'] });
  const saved = snapshot(root);
  const invalid = inspect();
  assert.equal(invalid.questions[0].validity, 'invalid');
  assert.equal(invalid.questions[0].answered, true);
  assert.equal(invalid.questions[0].answerSource, choice.source);
  assert.equal(invalid.alignment, 'incomplete');
  assert.deepEqual(snapshot(root), saved);
  configure({ default: 'maintainer' });
  assert.equal(inspect().questions[0].history, 'incompatible');
  decide({ ...choice, status: 'deferred' });
  assert.deepEqual(inspect().unresolved, [id]);
  configure({ dependencies: ['missing'] });
  assert.throws(inspect, /dependency/i);
  configure({ dependencies: [id] });
  assert.throws(inspect, /cyclic/i);
});
