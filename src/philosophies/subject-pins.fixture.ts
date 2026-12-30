import type { TestContext } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';
import type { PhilosophyPackManifest } from './philosophy-packs.types.js';
import type { PhilosophyPackPlanningOptions } from './philosophy-planning.types.js';

export function pins(t: TestContext) {
  const f = philosophyPlanningFixture(t);
  const { root, packRoot } = f;
  const directory = 'packs/base';
  const publisher = { repository: 'fixture/pack', directory, provider: 'example.invalid' };
  const write = (name: string, text: string) =>
    writePhilosophyFile(packRoot, directory + '/' + name, text);
  const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');
  const local = (name: string, text: string) => writePhilosophyFile(root, name, text);
  const doc = (id: string, concept: string) => ({
    id,
    major: 1,
    path: id + '.md',
    concepts: { [concept]: 1 as const },
    subjects: [concept],
    applicability: [],
    supportingDocuments: [] as string[],
  });
  const manifest: PhilosophyPackManifest = {
    schemaVersion: 2,
    id: 'example.base',
    version: '1.0.0',
    ownership: { license: 'MIT', notice: 'Synthetic standards' },
    documents: [
      { ...doc('tests', 'testing'), supportingDocuments: ['names.md'], governing: true },
      { ...doc('names', 'naming'), requires: { tests: 1 } },
      doc('browser', 'ui.frontend'),
    ],
    selectionProfiles: [
      { id: 'base', inherits: [], include: ['names'], omit: [] },
      { id: 'cli', inherits: ['base'], include: ['tests'], omit: ['browser'] },
    ],
    profiles: [
      {
        id: 'checks',
        requires: { tests: 1 },
        configuration: { schemaVersion: 1, rules: { encoding: { enabled: true } } },
      },
    ],
    guidance: {
      schemaVersion: 1,
      publisher: { ...publisher },
      changes: [
        { id: 'test-advice', subject: 'tests', route: 'pack', summary: 'Verify behavior offline.' },
      ],
    },
  };
  const text = '# Tests\n\nSee [Naming](names.md#names).\n\nKeep diagnostics private.\n';
  write('tests.md', text);
  write('names.md', '# Names\n\nUse specific names.\n');
  write('browser.md', '# Browser\n\nKeyboard checks.\n');
  writePhilosophyFile(
    packRoot,
    'packs/services/philosophy-pack.json',
    JSON.stringify({
      ...manifest,
      id: 'example.service',
      guidance: undefined,
      selectionProfiles: undefined,
      documents: [doc('http', 'backend.api')],
      profiles: undefined,
    }),
  );
  writePhilosophyFile(packRoot, 'packs/services/http.md', '# HTTP\n\nReject malformed bodies.\n');
  function publish(version: string) {
    manifest.version = version;
    write('philosophy-pack.json', JSON.stringify(manifest));
    return f.advance(version);
  }
  publish('1.0.1');
  const target = 'guide/tests.md',
    other = 'guide/naming.md';
  function options(mode: 'adopt' | 'update' = 'adopt'): PhilosophyPackPlanningOptions {
    const base = f.options(mode);
    return {
      ...base,
      source: { ...base.source, ...publisher },
      selections: [
        { id: 'tests', target, template: philosophyTemplate },
        { id: 'names', target: other, template: philosophyTemplate },
      ],
      ...(mode === 'adopt'
        ? {
            selectionProfile: 'cli',
            omissions: [{ scope: 'apps/tool', id: 'browser', reason: 'No browser' }],
          }
        : { only: 'testing' }),
    };
  }
  return { ...f, options, write, read, local, publish, manifest, text, target, other, directory };
}
