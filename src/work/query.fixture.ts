import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { captureIdea } from '../idea/application.service.js';
import { applyWorkPlan } from './application.service.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { planWorkUpdate } from './update.service.js';

export function discoveryFixture(t: TestContext, backend: 'legacy-json' | 'markdown') {
  const root = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'stavel-discovery-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, value: string) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), value);
  };
  const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');
  const config = {
    schemaVersion: 1 as const,
    workflow: { work: { backend, projectId: 'demo', authorityId: 'team' } },
    documentation: {
      roots: ['docs'],
      owners: [{ id: 'cli', role: 'capability', path: 'docs/new-home' }],
    },
  };
  write('stavel.config.json', JSON.stringify(config));
  fs.mkdirSync(path.join(root, 'docs'));
  if (backend === 'legacy-json')
    write('docs/work-index.json', JSON.stringify({ schemaVersion: 2, capabilities: [] }));
  const work = workOptionsForConfiguration(root, config);
  const capture = (requestId: string) =>
    captureIdea({ root, text: 'Offline docs', requestId, ownerId: 'cli', source: 'user:fixture' });
  const update = (itemId: string, changes: Record<string, unknown>) =>
    applyWorkPlan(planWorkUpdate(work, { itemId, capabilityId: 'cli', changes }));
  return { work, root, read, write, capture, update };
}
