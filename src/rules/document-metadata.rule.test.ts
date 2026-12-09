import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkPolicy } from './registry.service.js';

test('accepted authority uses the selected metadata field and retains the default refusal', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-metadata-authority-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'docs'));
  const file = path.join(root, 'docs', 'policy.md');
  fs.writeFileSync(
    file,
    '# Policy\n\n<!-- mdcomposer:meta\ntitle: Policy\nstate: accepted\napprovedBy: user:reviewed-policy\n-->\n',
  );
  const config = {
    documentation: {
      roots: ['docs'],
      metadata: { requiredFields: ['title', 'state'], acceptedRequires: 'approvedBy' },
    },
    rules: { 'doc-metadata': true },
  };
  assert.equal((await checkPolicy({ root, config })).ok, true);
  delete (config.documentation.metadata as { acceptedRequires?: string }).acceptedRequires;
  const defaultResult = await checkPolicy({ root, config });
  assert(defaultResult.diagnostics.some((f) => f.message.includes('actual acceptance record')));
  const invalid = {
    ...config,
    documentation: { roots: ['docs'], metadata: { acceptedRequires: 42 } },
  };
  assert(
    (await checkPolicy({ root, config: invalid })).diagnostics.some(
      (f) => f.path === '.' && f.message.includes('acceptedRequires'),
    ),
  );
});
