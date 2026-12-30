import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot } from './configuration.fixture.js';
import { reviewFixture, charter } from './change-review.fixture.js';
import { applyChangeReview, previewAdoption } from './change-review.service.js';
import { applyConfigurationEdit } from './config-edit.service.js';
import { discoverChanges } from '../distribution/release.service.js';
import { rollbackMigration } from '../migration/migration.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';

test('A02 A19 adoption is a separate owner preview with live progress and retained intent after rollback', (t) => {
  const { root, write, preview, approve, request, history, read } = reviewFixture(t);
  const text = '# Principles\nVerify assumptions and preserve intent.\n';
  write('GUIDE.md', text);
  const decision = write('binding.md', 'Bind the reviewed local principles as governing intent.');
  const answers: AnswersDocument = {
    alignment: { confirmed: true, instruction: 'user:bind-charter' },
    answers: {},
    configuration: {
      schemaVersion: 1,
      philosophies: {
        packs: [],
        concepts: {
          schemaVersion: 1,
          bindings: [
            {
              id: 'local.intent',
              role: 'governing',
              scope: 'repository',
              relation: 'bind',
              source: { kind: 'local', ref: 'GUIDE.md#principles', sha256: digest(text) },
              decision,
            },
          ],
        },
      },
    },
  };
  const p = preview(request(charter, 'adopt'));
  approve(p);
  applyChangeReview({ root, preview: p });
  const review = read(history);
  const before = snapshot(root);
  const route = previewAdoption({ root, id: charter, answers });
  assert.deepEqual(snapshot(root), before);
  assert.equal(route.steps[0].progress, 'intended');
  assert.equal(route.binding?.governing.state, 'effective');
  assert(route.binding?.digest, JSON.stringify(route.binding));
  const edit = { root, scope: 'repository', answers };
  assert.throws(
    () => applyConfigurationEdit(edit, route.binding!.digest!, { failAfterOperations: 0 }),
    /injected/,
  );
  const interrupted = {
    root,
    journal: JSON.parse(read('.stavel/runtime/writer.lock').toString()).journal,
  };
  const pending = previewAdoption({ ...interrupted, id: charter });
  assert.equal(pending.coverage, 'incomplete');
  assert.equal(pending.steps[0].decision, 'adopt');
  assert.equal(pending.receipt?.state, 'applying');
  assert.throws(() => preview(), /journal/);
  rollbackMigration(interrupted);
  const result = applyConfigurationEdit(
    { root, scope: 'repository', answers },
    route.binding.digest,
  );
  const journal = result.journal!;
  const selected = () => previewAdoption({ root, id: charter, journal });
  const done = selected();
  assert.equal(done.receipt?.matches, true);
  const linked = discoverChanges({ root, operation: 'history', id: charter, journal });
  assert.equal(linked.coverage, 'complete');
  assert.equal(linked.items.length, 1);
  assert.deepEqual((linked.items[0] as { receipt?: unknown }).receipt, done.receipt);
  assert.throws(
    () => previewAdoption({ root, id: 'artifact.ownership', journal }),
    /selected adoption/,
  );
  assert.equal(
    discoverChanges({ root, operation: 'history', id: 'artifact.ownership', journal }).coverage,
    'incomplete',
  );
  assert.equal(done.steps[0].progress, 'configured-unverified');
  assert.equal(resolveEngineeringContext({ root, limit: 1 }).governing.head, 'local.intent');
  rollbackMigration({ root, journal });
  const rolled = selected();
  assert.equal(rolled.receipt?.state, 'rolled-back');
  assert.equal(rolled.receipt?.matches, true);
  assert.equal(rolled.steps[0].progress, 'intended');
  assert.equal(read('GUIDE.md').toString(), text);
  assert(read(history).equals(review));
  write('GUIDE.md', text.replace('Principles', 'New heading'));
  assert.throws(() => previewAdoption({ root, id: charter, answers }));
});
