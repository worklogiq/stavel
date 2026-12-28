import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import type { ConceptPolicy, ConceptBinding } from './concept.types.js';

export function subject(concept: string, ref = 'CONTRIBUTING.md#tests'): ConceptBinding {
  return {
    id: 'answers.' + concept,
    concept,
    role: 'subject',
    scope: 'repository',
    relation: 'bind',
    source: { kind: 'local', ref },
  };
}
export function fixture(t: TestContext) {
  const parent = fs.realpathSync.native(os.tmpdir());
  const directory = fs.mkdtempSync(path.join(parent, 'stavel-concepts-'));
  const root = path.join(directory, 'target');
  fs.mkdirSync(root);
  t.after(() => {
    assert.equal(path.dirname(directory), parent);
    assert.ok(
      path.basename(directory).startsWith('stavel-concepts-') &&
        !fs.lstatSync(directory).isSymbolicLink(),
    );
    fs.rmSync(directory, { recursive: true });
  });
  function write(name: string, body: string) {
    const filename = path.join(root, name);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, body);
    return { ref: name, sha256: digest(body) };
  }
  const configure = (concepts: ConceptPolicy) =>
    write(
      'stavel.config.json',
      jsonText({
        ...locateDistribution().config,
        philosophies: { packs: [], concepts },
      }),
    );
  return { root, directory, configure, write };
}
