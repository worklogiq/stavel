import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPlan, resumeMigration } from '../migration/migration.service.js';
import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';
import { parseMarkdownWork, replaceMarkdownWork } from '../work/markdown-record.service.js';
import { planExternalReferences } from '../issue-tracking/issue-tracking.service.js';
import { discoveryFixture } from '../work/query.fixture.js';
import { queryWork } from '../work/query.service.js';
import { planTaskPromotion } from './promotion.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ': linked promotion survives interruption and preserves source, metadata, identity, history and later edits',
    (t) => {
      const { root, work, capture, update, read, write } = discoveryFixture(t, backend);
      const idea = capture('first'),
        record = idea.recordPath!,
        id = idea.id!;
      assert.match(id, /^idea-offline-docs-[0-9a-f]{32}$/);
      assert.match(record, /new-home/);
      const source = 'user:fixture';
      const issue = {
        provider: 'github',
        id: '42',
        url: 'https://github.com/example/project/issues/42',
      };
      write(record, editDocumentMetadata(read(record), { externalIssues: [issue] }));
      assert.throws(
        () => planExternalReferences({ root, path: record, source, references: [] }),
        /association/,
      );
      const original = read(record).match(/<!-- stavel:idea[\s\S]*?-->/)![0];
      const kept = {
        blockers: ['waiting'],
        associations: [{ project: 'example', revision: 2 }],
        extraData: { custom: 'untouched' },
      };
      assert.throws(() => update(id, kept), /association/);
      const { associations, ...local } = kept;
      // Simulate a pre-contract owner with opaque extension data.
      const name = queryWork(work, { itemId: id }).items[0].sourceFile;
      if (backend === 'markdown') {
        const text = read(name),
          parsed = parseMarkdownWork(text, name)!;
        write(name, replaceMarkdownWork(text, { ...parsed.value, associations }, name));
      } else {
        const status = JSON.parse(read(name));
        status.items[0].associations = associations;
        write(name, JSON.stringify(status));
      }
      update(id, local);
      const options = {
        root,
        itemId: id.slice(-14),
        outcome: 'Offline',
        acceptance: ['Disconnected works'],
        source,
      };
      const plan = planTaskPromotion(options);
      assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected/);
      assert.throws(() => planTaskPromotion(options), /recovery/);
      assert.equal(
        resumeMigration({ root, journal: '.stavel/journals/' + plan.id + '.json' }).state,
        'complete',
      );
      assert.equal(capture('first').id, id);
      assert(read(record).includes(original));
      const [entry] = queryWork(work, { workType: 'task' }).items;
      assert.equal(entry!.item.id, id);
      assert.equal(entry!.links![0]!.source, record);
      assert.equal(entry!.links![0]!.id, '42');
      assert.equal(entry!.links![0]!.state, 'unverified');
      assert.equal(entry!.item.history!.length, 2);
      for (const [field, value] of Object.entries(kept))
        assert.deepEqual(entry!.item[field], value);
      update(id, { outcome: 'Later refinements' });
      const retry = planTaskPromotion(options);
      assert.equal(retry.operations.length, 0);
      assert.equal(retry.decisions.existingId, id);
      for (const changes of [
        { source: 'another' },
        { outcome: 'another' },
        { acceptance: ['different'] },
      ]) {
        assert.throws(() => planTaskPromotion({ ...options, ...changes }), /explicit TASK update/);
      }
      write(
        record,
        read(record).replace('"originalText": "Offline docs"', '"originalText": "changed"'),
      );
      assert.throws(() => planTaskPromotion(options), /capture identity/);
    },
  );
}
