import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { fixture, write } from '../configuration/configuration.fixture.js';
import { inspectRole } from './role-observation.service.js';
test('a reviewed section cannot borrow substance from fenced headings or unrelated descendants', (t) => {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = 'docs/shared.md';
  write(
    root,
    file,
    '# Other\n\nUseful detail\n\n~~~\n## Fake\n~~~\n## Intent\n\n<!-- empty -->\n\nTODO\n## Other\nActual detail\n',
  );
  const owner = {
    id: 'api',
    role: 'capability' as const,
    roles: {},
    source: 'fixture',
    revision: '1',
    path: 'docs/api',
  };
  const inputs = {};
  const inspect = (fragment: string) =>
    inspectRole({ root, config: { schemaVersion: 1 } }, inputs, owner, {
      ref: file + '#' + fragment,
    });
  assert(inspect('intent').findings.includes('placeholder'));
  assert.equal(inspect('fake').location, 'missing');
  write(root, file, '## Intent\nNew meaning\n');
  assert.throws(() => inspect('intent'), /changed during inspection/);
});
