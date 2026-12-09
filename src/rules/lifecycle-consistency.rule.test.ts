import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkPolicy } from './registry.service.js';

test('lifecycle checklist review is opt-in advisory, scoped and never edits documents', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-lifecycle-lint-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'docs/templates'), { recursive: true });
  const document =
    '<!-- mdcomposer:meta\nkind: execution-plan\nstate: active\n-->\n\n- [x] Delivered\n';
  fs.writeFileSync(path.join(root, 'docs/work.md'), document);
  fs.writeFileSync(
    path.join(root, 'docs/fenced.md'),
    '<!-- mdcomposer:meta\nstate: draft\n-->\n```md\n- [x] Example\n```\n',
  );
  fs.writeFileSync(path.join(root, 'docs/templates/example.md'), document);
  const config = {
    documentation: { roots: ['docs'] },
    rules: {
      naming: false,
      metadata: false,
      states: false,
      audience: false,
      archive: false,
      encoding: false,
    },
  };
  assert.equal(
    (await checkPolicy({ root, config })).diagnostics.some(
      (item) => item.ruleId === 'lifecycle-consistency',
    ),
    false,
  );
  const enabled = { ...config, rules: { ...config.rules, 'lifecycle-consistency': true } };
  const result = await checkPolicy({ root, config: enabled });
  const findings = result.diagnostics.filter((item) => item.ruleId === 'lifecycle-consistency');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].severity, 'warning');
  assert.match(findings[0].message, /does not establish completion/);
  assert.equal(fs.readFileSync(path.join(root, 'docs/work.md'), 'utf8'), document);
  assert.equal(
    (
      await checkPolicy({ root, config: enabled, changedFiles: ['docs/fenced.md'] })
    ).diagnostics.some((item) => item.ruleId === 'lifecycle-consistency'),
    false,
  );
  fs.writeFileSync(path.join(root, 'docs/work.md'), document.replace('active', 'draft'));
  assert.match(
    (await checkPolicy({ root, config: enabled, changedFiles: ['docs/work.md'] })).diagnostics.find(
      (item) => item.ruleId === 'lifecycle-consistency',
    )!.message,
    /Draft\/planned/,
  );
});
