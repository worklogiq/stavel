import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { getQuestions } from './questions.service.js';
import { inspectRepository } from './repository-inspection.service.js';

const fixture = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-inspection-'));
const snapshot = (root: string): Record<string, string> => {
  const result: Record<string, string> = {};
  const walk = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        result[`${path.relative(root, file).replace(/\\/g, '/')}/`] = 'directory';
        walk(file);
      } else
        result[path.relative(root, file).replace(/\\/g, '/')] = fs
          .readFileSync(file)
          .toString('base64');
    }
  };
  walk(root);
  return result;
};
const packageNotes = (notes: string[]): string[] =>
  notes.filter((note) => note.startsWith('package.json:'));
const cli = (): string => process.env.STAVEL_FND01_CLI ?? path.resolve('dist/stavel.cli.cjs');

test('inspection distinguishes missing or valid-empty package metadata from malformed JSON without writes', () => {
  for (const content of [
    undefined,
    '{}',
    '{"scripts": {}}',
    '{"scripts": {"test": "do-not-execute-this-command"}}',
  ]) {
    const root = fixture();
    if (content !== undefined) fs.writeFileSync(path.join(root, 'package.json'), content);
    const before = snapshot(root);
    const result = inspectRepository({ root });
    assert.deepEqual(packageNotes(result.notes), []);
    assert.deepEqual(
      result.packageScripts,
      content?.includes('do-not-execute') ? { test: 'do-not-execute-this-command' } : {},
    );
    assert.deepEqual(snapshot(root), before);
  }
  for (const content of ['', '{"scripts":', '{ "scripts": {}, }']) {
    const root = fixture();
    fs.writeFileSync(path.join(root, 'package.json'), content);
    const before = snapshot(root);
    const result = inspectRepository({ root });
    const notes = packageNotes(result.notes);
    assert.equal(notes.length, 1, 'malformed package input needs one located finding');
    assert.match(notes[0], /JSON|Unexpected|Expected/);
    assert.deepEqual(result.packageScripts, {});
    assert.deepEqual(snapshot(root), before);
  }
});

test('the built inspect process reports malformed metadata with successful read-only discovery semantics', () => {
  const root = fixture();
  const malformed = '{"scripts": {"test": "never-run"}';
  fs.writeFileSync(path.join(root, 'package.json'), malformed);
  fs.writeFileSync(path.join(root, 'untouched.txt'), 'user-owned bytes\n');
  const before = snapshot(root);
  const child = spawnSync(process.execPath, [cli(), 'inspect', '--target', root], {
    encoding: 'utf8',
    cwd: root,
  });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stderr, '');
  const report = JSON.parse(child.stdout);
  assert.equal(report.schemaVersion, 1);
  assert.deepEqual(report.packageScripts, {});
  assert.equal(packageNotes(report.notes).length, 1);
  assert.match(packageNotes(report.notes)[0], /JSON|Unexpected|Expected/);
  assert.deepEqual(snapshot(root), before);
});

test('the question surface retains the located package observation without accepting or executing it', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'package.json'), '{');
  const before = snapshot(root);
  const result = getQuestions({ root, sourceRoot: process.cwd() });
  assert.equal(packageNotes(result.observations).length, 1);
  assert.ok(result.unresolved.includes('project.intent'));
  assert.deepEqual(snapshot(root), before);
});

test('taxonomy and lifecycle options advertise conditional follow-ups before selection', () => {
  const root = fixture();
  const result = getQuestions({ root });
  const taxonomy = result.questions.find((question) => question.id === 'documentation.taxonomy')!;
  assert.ok(taxonomy.options!.includes('augmented'));
  assert.match(JSON.stringify(taxonomy.followUps), /configuration.documentation.roots.*ownership/);
  assert.match(JSON.stringify(taxonomy.followUps), /documentation.taxonomy.customization/);
  assert.match(
    JSON.stringify(
      result.questions.find((question) => question.id === 'documentation.lifecycle')!.followUps,
    ),
    /configuration.documentation.states.*lifecycleMappings/,
  );
  assert.ok(result.observations.some((note) => note.includes('configuration.contract.md')));
  const selected = getQuestions({
    root,
    answers: {
      answers: { 'documentation.taxonomy': 'mapped', 'documentation.lifecycle': 'mapped-legacy' },
    },
  });
  for (const id of [
    'configuration.documentation.roots',
    'ownership',
    'configuration.documentation.states',
    'lifecycleMappings',
  ])
    assert.ok(selected.unresolved.includes(id));
  assert.deepEqual(fs.readdirSync(root), []);
});

test('free-text review policy cannot silently select structured commit defaults', () => {
  const root = fixture();
  const answers = {
    useDefaults: true,
    answers: { 'workflow.review': 'Commits follow Build NNNN: summary.' },
  };
  const result = getQuestions({ root, answers });
  assert.ok(result.unresolved.includes('configuration.workflow.commits'));
  assert.equal(result.resolved['configuration.workflow.commits'], undefined);
  const explicit = getQuestions({
    root,
    answers: {
      ...answers,
      configuration: {
        schemaVersion: 1,
        workflow: { commits: { convention: 'custom', format: 'Build NNNN: summary' } },
      },
    },
  });
  assert.equal(explicit.unresolved.includes('configuration.workflow.commits'), false);
  assert.equal(
    (explicit.resolved['configuration.workflow.commits'] as Record<string, unknown>).convention,
    'custom',
  );
  assert.equal(
    (explicit.resolved['configuration.workflow.commits'] as Record<string, unknown>).format,
    'Build NNNN: summary',
  );
});

test('conflicting structured answer and configuration values require reconciliation', () => {
  const root = fixture();
  const result = getQuestions({
    root,
    answers: {
      answers: { 'configuration.workflow.commits': { convention: 'none' } },
      configuration: { schemaVersion: 1, workflow: { commits: { convention: 'conventional' } } },
    },
  });
  assert.ok(result.unresolved.includes('configuration.workflow.commits'));
  assert.match(
    result.questions.find((question) => question.id === 'configuration.workflow.commits')!.prompt,
    /Conflicting values/,
  );
});

test('non-file package input remains an actionable refusal instead of an empty successful package', () => {
  const root = fixture();
  fs.mkdirSync(path.join(root, 'package.json'));
  const before = snapshot(root);
  assert.throws(() => inspectRepository({ root }), /package\.json/);
  const child = spawnSync(process.execPath, [cli(), 'inspect', '--target', root], {
    encoding: 'utf8',
    cwd: root,
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /package\.json/);
  assert.deepEqual(snapshot(root), before);
});

test(
  'unreadable package input preserves filesystem refusal when permissions are enforceable',
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  () => {
    const root = fixture();
    const file = path.join(root, 'package.json');
    fs.writeFileSync(file, '{}');
    fs.chmodSync(file, 0);
    try {
      assert.throws(() => inspectRepository({ root }), /EACCES|permission/i);
    } finally {
      fs.chmodSync(file, 0o600);
    }
  },
);

test('inspection reports scan progress and names an input deleted between inventory and hashing', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'disappearing.py'), 'print("snapshot")\n');
  const phases: string[] = [];
  assert.throws(
    () =>
      inspectRepository({
        root,
        onProgress: (event) => {
          phases.push(event.phase);
          if (event.phase === 'hashing' && event.path === 'disappearing.py')
            fs.unlinkSync(path.join(root, event.path));
        },
      }),
    /scan input disappeared.*disappearing\.py/,
  );
  assert.deepEqual(phases, ['inventory', 'inventory', 'hashing']);
});

test('inspect and questions omit ignored repository data while retaining working-tree source', () => {
  const root = fixture();
  const initialized = spawnSync('git', ['init', root], { encoding: 'utf8' });
  assert.equal(initialized.status, 0, initialized.stderr);
  fs.writeFileSync(path.join(root, '.gitignore'), 'state/\n');
  fs.mkdirSync(path.join(root, 'state'));
  fs.writeFileSync(path.join(root, 'state', 'ignored.java'), 'not an application source input');
  fs.writeFileSync(path.join(root, 'research.py'), 'print("research")');
  const inspected = inspectRepository({ root });
  assert.deepEqual(inspected.languages, ['python']);
  assert.equal(
    inspected.files.some((file) => file.path.startsWith('state/')),
    false,
  );
  const questions = getQuestions({ root });
  assert.ok(questions.observations.length > 0);
  assert.equal(
    fs.readFileSync(path.join(root, 'state', 'ignored.java'), 'utf8'),
    'not an application source input',
  );
});
