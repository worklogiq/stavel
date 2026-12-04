import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assembleSkillExport } from '../export/assembly.service.js';
import { exportSkill } from '../export/export.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { planManagedSkillChoices, readManagedSkillChoices } from './choices.service.js';
import { inspectManagedSkills } from './inspection.service.js';
import { applyManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillsOptions, ManagedSkillsPlan } from './managed-skills.types.js';
import { planManagedSkills } from './planning.service.js';
import { readManagedSkillsRecovery, recoverManagedSkills } from './recovery.service.js';

const alignment = {
  confirmed: true,
  instruction: 'Install and maintain only the selected isolated fixture hosts.',
};
if (process.env.STAVEL_MANAGED_CORE_CRASH_PLAN) {
  const wrapper = JSON.parse(
    fs.readFileSync(process.env.STAVEL_MANAGED_CORE_CRASH_PLAN, 'utf8'),
  ) as ManagedSkillsPlan;
  const rename = fs.renameSync;
  fs.renameSync = (...args: Parameters<typeof fs.renameSync>) => {
    rename(...args);
    if (String(args[1]).endsWith(`${path.sep}SKILL.md`)) process.exit(86); // No catch/finally or stdout preservation.
  };
  applyManagedSkills(wrapper);
  process.exit(87);
}
function write(root: string, name: string, bytes: string): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}
function fixture(t: {
  after(fn: () => void): void;
}): ManagedSkillsOptions & { sourceRoot: string; userHome: string } {
  const directory = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-managed-')),
  );
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const sourceRoot = path.join(directory, 'source');
  const userHome = path.join(directory, 'home');
  const files = {
    'config/assets.catalog.json': JSON.stringify({
      product: 'stavel',
      schemaVersion: 1,
      assets: [
        { source: 'docs/example.guide.md', target: 'docs/example.guide.md', role: 'documentation' },
        {
          source: 'runtime/git-hook.cjs',
          target: '.stavel/git-hook.cjs',
          role: 'git-hook-runtime',
        },
      ],
      skill: { source: 'skills/stavel' },
    }),
    'config/default.profile.json': JSON.stringify({ schemaVersion: 1, id: 'fixture', version: 3 }),
    'config/decisions.catalog.json': JSON.stringify({ schemaVersion: 1, questions: [] }),
    VERSION: '1.0.0\n',
    LICENSE: 'MIT fixture license\n',
    'docs/example.guide.md': '# Portable guide\n',
    'runtime/git-hook.cjs': 'hook fixture\n',
    'skills/stavel/SKILL.md': '---\nname: stavel\ndescription: Fixture skill\n---\n# Skill\n',
    'skills/stavel/agents/openai.yaml': 'display_name: Fixture\n',
    'dist/stavel.cli.cjs': '/* bundled matching CLI */\n',
    'dist/stavel.git-hook.cjs': '/* matching Git runtime */\n',
    'dist/mdcomposer.cli.cjs': '/* bundled Markdown CLI */\n',
    'dist/runtime.LEGAL.txt': 'Dependency license\n',
    'dist/THIRD-PARTY-NOTICES.txt': 'Dependency notices\n',
  };
  for (const [name, bytes] of Object.entries(files)) write(sourceRoot, name, bytes);
  return { sourceRoot, userHome, hosts: ['codex', 'claude-code'] };
}
function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (directory: string) => {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, item.name),
        name = path.relative(root, full).replace(/\\/g, '/');
      if (item.isDirectory()) {
        result[`${name}/`] = 'directory';
        visit(full);
      } else result[name] = fs.readFileSync(full).toString('base64');
    }
  };
  if (fs.existsSync(root)) visit(root);
  return result;
}
function plan(
  options: ManagedSkillsOptions,
  operation: 'install' | 'update' | 'remove' = 'install',
  extras: { saveChoices?: boolean; allowDowngrade?: boolean } = {},
): ManagedSkillsPlan {
  return planManagedSkills({ ...options, operation, alignment, ...extras });
}
function reseal(wrapper: ManagedSkillsPlan): void {
  wrapper.plan.id = planDigest(wrapper.plan);
  wrapper.id = digest(jsonText({ ...wrapper, id: '' }));
}

test('complete assembly is shared with export and has verifiable catalog/runtime/license provenance', (t) => {
  const f = fixture(t);
  const before = snapshot(f.sourceRoot);
  const bundle = assembleSkillExport(f);
  const output = path.join(path.dirname(f.userHome), 'export');
  exportSkill({ ...f, output });
  assert.deepEqual(
    Object.keys(snapshot(output))
      .filter((name) => !name.endsWith('/'))
      .sort(),
    [...bundle.files.keys()].sort(),
  );
  for (const [name, bytes] of bundle.files)
    assert.ok(bytes.equals(fs.readFileSync(path.join(output, name))), name);
  for (const name of [
    'scripts/stavel.cli.cjs',
    'scripts/stavel.git-hook.cjs',
    'scripts/mdcomposer.cli.cjs',
    'scripts/runtime.LEGAL.txt',
    'scripts/THIRD-PARTY-NOTICES.txt',
    'LICENSE',
    'assets/framework/docs/example.guide.md',
  ])
    assert.ok(bundle.files.has(name), name);
  assert.equal(
    bundle.inputs['dist/stavel.cli.cjs'],
    digest(fs.readFileSync(path.join(f.sourceRoot, 'dist/stavel.cli.cjs'))),
  );
  assert.deepEqual(snapshot(f.sourceRoot), before);
});

test('unanswered selection is input-required and inspect/plan/dry-run create nothing, including absent roots', (t) => {
  const f = fixture(t);
  const before = snapshot(f.sourceRoot);
  assert.equal(inspectManagedSkills({ ...f, hosts: undefined }).inputRequired, true);
  assert.throws(() => plan({ ...f, hosts: undefined }), /input-required/);
  const proposal = plan(f, 'install', { saveChoices: true });
  assert.equal(inspectManagedSkills(f).installations[0].state, 'missing');
  assert.ok(applyManagedSkills(proposal, { dryRun: true }).changed > 0);
  assert.equal(fs.existsSync(f.userHome), false);
  assert.deepEqual(snapshot(f.sourceRoot), before);
});

test('selected complete installation saves choices, distinguishes host paths and identical repeats preserve bytes and timestamps', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f, 'install', { saveChoices: true }));
  const report = inspectManagedSkills({ ...f, hosts: undefined });
  assert.equal(report.inputRequired, false);
  assert.deepEqual(report.hosts, ['codex', 'claude-code']);
  assert.deepEqual(
    report.installations.map((item) => item.state),
    ['ready', 'ready'],
  );
  for (const item of report.installations) {
    assert.equal(item.discovery, 'unverified');
    assert.equal(item.invocation, 'unverified');
    assert.equal(item.receipt?.runtime, 'bundled');
    for (const [name, hash] of Object.entries(item.receipt!.files))
      assert.equal(digest(fs.readFileSync(path.join(item.absoluteDestination, name))), hash);
  }
  const before = snapshot(f.userHome);
  const receipt = path.join(f.userHome, report.installations[0].receiptPath);
  const time = fs.statSync(receipt).mtimeMs;
  assert.equal(
    applyManagedSkills(plan({ ...f, hosts: undefined }, 'install', { saveChoices: true })).changed,
    0,
  );
  assert.deepEqual(snapshot(f.userHome), before);
  assert.equal(fs.statSync(receipt).mtimeMs, time);
  assert.equal(readManagedSkillChoices({ userHome: f.userHome })?.scope, 'user');
});

test('explicit choices-only plan persists exactly the selected host and custom contained home', (t) => {
  const f = fixture(t);
  const options = {
    userHome: f.userHome,
    hosts: ['codex' as const],
    destinations: { codex: 'custom/skills/stavel' },
    alignment,
  };
  const proposal = planManagedSkillChoices(options);
  assert.equal(fs.existsSync(f.userHome), false);
  applyPlan(proposal);
  assert.deepEqual(readManagedSkillChoices(options)?.hosts, ['codex']);
  assert.equal(
    inspectManagedSkills({ ...f, hosts: undefined }).installations[0].destination,
    'custom/skills/stavel',
  );
  assert.equal(fs.existsSync(path.join(f.userHome, 'custom')), false);
});

test('project scope requires explicit root and never touches the separately supplied user home', (t) => {
  const f = fixture(t);
  const projectRoot = path.join(path.dirname(f.userHome), 'project');
  assert.throws(() => plan({ ...f, scope: 'project' }), /projectRoot/);
  const repositoryOwned = {
    'AGENTS.md': '# Repository instructions\n',
    '.stavel-config/templates/local.md': '# Local template\n',
    '.stavel-config/pinned-baseline.json': '{"pin":"repository-owned"}\n',
    'docs/internal/work-index.json': '{"capabilities":[]}\n',
    '.git/config': '[core]\nrepositoryformatversion = 0\n',
  };
  for (const [name, bytes] of Object.entries(repositoryOwned)) write(projectRoot, name, bytes);
  applyManagedSkills(plan({ ...f, projectRoot, scope: 'project', hosts: ['claude-code'] }));
  assert.equal(fs.existsSync(f.userHome), false);
  assert.ok(fs.existsSync(path.join(projectRoot, '.claude/skills/stavel/SKILL.md')));
  assert.equal(fs.existsSync(path.join(projectRoot, '.agents')), false);
  const receipt = fs.readFileSync(
    path.join(projectRoot, '.stavel/skills/claude-code.receipt.json'),
    'utf8',
  );
  assert.equal(receipt.includes(f.userHome.replace(/\\/g, '\\\\')), false);
  assert.equal(receipt.includes(f.sourceRoot.replace(/\\/g, '\\\\')), false);
  assert.equal(JSON.parse(receipt).root, '.');
  for (const [name, bytes] of Object.entries(repositoryOwned))
    assert.equal(fs.readFileSync(path.join(projectRoot, name), 'utf8'), bytes);
});

test('stale package bytes require explicit update even at the same version and preserve user additions', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f));
  write(f.userHome, '.agents/skills/stavel/custom.md', '# User content\n');
  write(f.sourceRoot, 'skills/stavel/SKILL.md', '# Updated same version\n');
  assert.deepEqual(
    inspectManagedSkills(f).installations.map((item) => item.state),
    ['stale', 'stale'],
  );
  assert.throws(() => plan(f), /explicit update/);
  applyManagedSkills(plan(f, 'update'));
  assert.equal(
    fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel/custom.md'), 'utf8'),
    '# User content\n',
  );
  assert.equal(inspectManagedSkills(f).installations[0].state, 'ready');
});

test('every reviewed source, source inventory, destination, receipt and choice change refuses before writes', (t) => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) =>
      write(f.sourceRoot, 'docs/example.guide.md', 'changed source'),
    (f: ReturnType<typeof fixture>) =>
      write(f.sourceRoot, 'skills/stavel/new-reference.md', 'new source inventory'),
    (f: ReturnType<typeof fixture>) =>
      write(f.userHome, '.agents/skills/stavel/SKILL.md', 'edited destination'),
    (f: ReturnType<typeof fixture>) => write(f.userHome, '.stavel/skills/codex.receipt.json', '{}'),
    (f: ReturnType<typeof fixture>) => write(f.userHome, '.stavel/skills.config.json', '{}'),
  ]) {
    const f = fixture(t);
    applyManagedSkills(plan(f, 'install', { saveChoices: true }));
    write(f.sourceRoot, 'skills/stavel/SKILL.md', '# reviewed update\n');
    const proposal = plan(f, 'update');
    mutate(f);
    const before = snapshot(f.userHome);
    assert.throws(
      () => applyManagedSkills(proposal),
      /changed|checksum|stale|invalid|does not match/,
    );
    assert.deepEqual(snapshot(f.userHome), before);
  }
});

test('edited and missing owned bytes block updates and new asset collisions preserve foreign additions', (t) => {
  for (const missing of [false, true]) {
    const f = fixture(t);
    applyManagedSkills(plan(f));
    const name = path.join(f.userHome, '.agents/skills/stavel/SKILL.md');
    if (missing) fs.unlinkSync(name);
    else fs.writeFileSync(name, 'edited owned skill');
    write(f.sourceRoot, 'skills/stavel/SKILL.md', '# Package update\n');
    const before = snapshot(f.userHome);
    assert.equal(inspectManagedSkills(f).installations[0].state, 'conflict');
    assert.throws(() => plan(f, 'update'), /conflict/);
    assert.deepEqual(snapshot(f.userHome), before);
  }
  const f = fixture(t);
  applyManagedSkills(plan(f));
  write(f.userHome, '.agents/skills/stavel/new.md', 'user addition');
  write(f.sourceRoot, 'skills/stavel/new.md', 'package asset');
  const before = snapshot(f.userHome);
  assert.throws(() => plan(f, 'update'), /collides with a user addition/);
  assert.deepEqual(snapshot(f.userHome), before);
});

test('legacy exports, foreign copies and malformed receipts do not become managed implicitly', (t) => {
  for (const mode of ['legacy', 'foreign', 'receipt']) {
    const f = fixture(t);
    if (mode === 'legacy')
      exportSkill({
        sourceRoot: f.sourceRoot,
        output: path.join(f.userHome, '.agents/skills/stavel'),
      });
    else write(f.userHome, '.agents/skills/stavel/SKILL.md', '# Foreign skill');
    if (mode === 'receipt')
      write(
        f.userHome,
        '.stavel/skills/codex.receipt.json',
        JSON.stringify({ product: 'stavel', schemaVersion: 42 }),
      );
    const before = snapshot(f.userHome);
    assert.equal(
      inspectManagedSkills(f).installations[0].state,
      mode === 'receipt' ? 'conflict' : mode,
    );
    assert.throws(() => plan(f), /conflict|foreign|legacy/);
    assert.deepEqual(snapshot(f.userHome), before);
  }
});

test('clean removal leaves an installable empty tree and ensure preserves unowned empty directories', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f));
  const removed = plan(f, 'remove');
  assert.deepEqual(removed.residuals, []);
  applyManagedSkills(removed);
  assert.ok(
    inspectManagedSkills(f).installations.every((installation) => installation.state === 'missing'),
  );
  const empty = path.join(f.userHome, '.agents/skills/stavel/unowned-empty/nested');
  fs.mkdirSync(empty, { recursive: true });
  const ensured = plan(f, 'install');
  applyManagedSkills(ensured, { dryRun: true });
  assert.equal(fs.existsSync(path.join(f.userHome, '.agents/skills/stavel/SKILL.md')), false);
  applyManagedSkills(ensured);
  assert.ok(
    inspectManagedSkills(f).installations.every((installation) => installation.state === 'ready'),
  );
  assert.ok(
    fs.statSync(empty).isDirectory(),
    'empty unowned directories are preserved rather than deleted',
  );
});

test('hidden or conventionally ignored foreign content prevents empty-tree installation', (t) => {
  for (const name of [
    '.hidden',
    '.git/objects/data',
    'node_modules/custom/data',
    '.stavel/private/data',
  ]) {
    const f = fixture(t);
    write(f.userHome, `.agents/skills/stavel/${name}`, 'preserve foreign content');
    const before = snapshot(f.userHome);
    assert.equal(inspectManagedSkills(f).installations[0].state, 'foreign', name);
    assert.throws(() => plan(f), /foreign/, name);
    assert.deepEqual(snapshot(f.userHome), before);
  }
});

test('a link to an empty directory is not accepted as an empty installation tree', (t) => {
  const f = fixture(t);
  const outside = path.join(path.dirname(f.userHome), 'outside-empty');
  fs.mkdirSync(outside);
  const destination = path.join(f.userHome, '.agents/skills/stavel');
  fs.mkdirSync(destination, { recursive: true });
  fs.symlinkSync(
    outside,
    path.join(destination, 'linked'),
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  assert.throws(() => plan(f), /symlink|junction/);
  assert.deepEqual(fs.readdirSync(outside), []);
  assert.deepEqual(fs.readdirSync(destination), ['linked']);
});

test('removal deletes only unchanged owned files, preserves additions/edits and reports residual ownership', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f));
  write(f.userHome, '.agents/skills/stavel/SKILL.md', '# Edited owned skill');
  write(f.userHome, '.agents/skills/stavel/user.md', '# User addition');
  const proposal = plan(f, 'remove');
  assert.ok(proposal.residuals.includes('.agents/skills/stavel/SKILL.md'));
  assert.ok(proposal.residuals.includes('.agents/skills/stavel/user.md'));
  applyManagedSkills(proposal);
  assert.equal(
    fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel/SKILL.md'), 'utf8'),
    '# Edited owned skill',
  );
  assert.equal(
    fs.existsSync(path.join(f.userHome, '.agents/skills/stavel/scripts/stavel.cli.cjs')),
    false,
  );
  assert.equal(fs.existsSync(path.join(f.userHome, '.stavel/skills/codex.receipt.json')), true);
  assert.equal(
    fs.existsSync(path.join(f.userHome, '.stavel/skills/claude-code.receipt.json')),
    false,
  );
});

test('interrupted apply exposes recovery, prevents concurrent writes and resumes only its sealed journal', (t) => {
  const f = fixture(t);
  const proposal = plan(f, 'install', { saveChoices: true });
  assert.throws(
    () => applyManagedSkills(proposal, { failAfterOperations: 2 }),
    /earlier writes may remain/,
  );
  const before = snapshot(f.userHome);
  const report = inspectManagedSkills(f);
  assert.equal(report.recovery?.planId, proposal.plan.id);
  assert.throws(() => plan(f), /interrupted/);
  assert.throws(() => applyManagedSkills(proposal), /changed|interrupted|stale/);
  assert.deepEqual(snapshot(f.userHome), before);
  assert.equal(
    recoverManagedSkills(proposal, { mode: 'resume', dryRun: true }).state,
    'preview-resume',
  );
  assert.deepEqual(snapshot(f.userHome), before);
  assert.equal(recoverManagedSkills(proposal, { mode: 'resume' }).state, 'complete');
  assert.deepEqual(
    inspectManagedSkills(f).installations.map((item) => item.state),
    ['ready', 'ready'],
  );
});

test('rollback restores actual earlier bytes and refuses to overwrite intervening edits', (t) => {
  for (const edit of [false, true]) {
    const f = fixture(t);
    applyManagedSkills(plan(f));
    const before = snapshot(f.userHome);
    write(f.sourceRoot, 'docs/example.guide.md', '# Update\n');
    const proposal = plan(f, 'update');
    assert.throws(
      () => applyManagedSkills(proposal, { failAfterOperations: 1 }),
      /earlier writes may remain/,
    );
    if (edit) {
      write(f.userHome, proposal.plan.operations[0].path, '# Intervening user edit\n');
      const interrupted = snapshot(f.userHome);
      assert.throws(
        () => recoverManagedSkills(proposal, { mode: 'rollback' }),
        /changed after migration/,
      );
      assert.deepEqual(snapshot(f.userHome), interrupted);
    } else {
      assert.equal(recoverManagedSkills(proposal, { mode: 'rollback' }).state, 'rolled-back');
      const after = snapshot(f.userHome);
      for (const [name, bytes] of Object.entries(before)) assert.equal(after[name], bytes, name);
    }
  }
});

test('injected rename denial retains a recoverable journal without force deleting the destination', (t) => {
  const f = fixture(t);
  const proposal = plan(f);
  const original = fs.renameSync;
  t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
    if (String(args[1]).endsWith(`${path.sep}SKILL.md`))
      throw Object.assign(new Error('simulated Windows sharing violation'), { code: 'EPERM' });
    return original(...args);
  });
  try {
    assert.throws(() => applyManagedSkills(proposal), /sharing violation/);
  } finally {
    t.mock.restoreAll();
  }
  assert.ok(inspectManagedSkills(f).recovery);
  recoverManagedSkills(proposal, { mode: 'resume' });
  assert.equal(inspectManagedSkills(f).installations[0].state, 'ready');
});

test('unsafe roots, collisions, malformed choices and unknown wrapper fields refuse without target effects', (t) => {
  const f = fixture(t);
  for (const custom of ['../outside', '.stavel/skills/codex', 'C:\\outside\\stavel'])
    assert.throws(
      () => plan({ ...f, destinations: { codex: custom } }),
      /relative|collides|leaves/,
    );
  assert.throws(
    () => plan({ ...f, destinations: { codex: 'Skills/Stavel', 'claude-code': 'skills/stavel' } }),
    /case-insensitive/,
  );
  const proposal = plan(f);
  (proposal as unknown as Record<string, unknown>).unexpected = true;
  assert.throws(() => applyManagedSkills(proposal), /schema/);
  assert.equal(fs.existsSync(f.userHome), false);
  write(
    f.userHome,
    '.stavel/skills.config.json',
    JSON.stringify({
      product: 'stavel',
      schemaVersion: 1,
      scope: 'user',
      hosts: ['codex'],
      destinations: {},
      extra: true,
    }),
  );
  assert.throws(() => inspectManagedSkills(f), /schema/);
});

test('resealed child effects cannot escape ownership or replace a selected file with arbitrary bytes', (t) => {
  const f = fixture(t);
  const proposal = plan(f);
  const operation = proposal.plan.operations[0];
  operation.content = Buffer.from('unselected arbitrary payload').toString('base64');
  operation.afterHash = digest(Buffer.from(operation.content, 'base64'));
  reseal(proposal);
  assert.throws(
    () => applyManagedSkills(proposal),
    /effects no longer match|lacks complete managed receipt ownership/,
  );
  assert.equal(fs.existsSync(f.userHome), false);
  const escape = plan(f);
  escape.plan.operations[0].path = 'unrelated.md';
  reseal(escape);
  assert.throws(() => applyManagedSkills(escape), /outside selected/);
  assert.equal(fs.existsSync(f.userHome), false);
});

test('explicit downgrade and missing runtime are checked before creating target records', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f));
  write(f.sourceRoot, 'VERSION', '0.9.0\n');
  assert.throws(() => plan(f, 'update'), /downgrade/);
  applyManagedSkills(plan(f, 'update', { allowDowngrade: true }));
  assert.equal(inspectManagedSkills(f).frameworkVersion, '0.9.0');
  const empty = fixture(t);
  fs.unlinkSync(path.join(empty.sourceRoot, 'dist/stavel.git-hook.cjs'));
  assert.throws(() => plan(empty), /runtime is missing/);
  assert.equal(fs.existsSync(empty.userHome), false);
});

test('case aliases, linked destinations, unrelated writer locks and source replacement are refused', (t) => {
  const f = fixture(t);
  write(f.userHome, '.AGENTS/keep.txt', 'existing cased directory');
  assert.throws(() => plan(f), /casing/);
  const linked = fixture(t);
  const outside = path.join(path.dirname(linked.userHome), 'outside');
  fs.mkdirSync(outside);
  fs.mkdirSync(linked.userHome);
  fs.symlinkSync(
    outside,
    path.join(linked.userHome, '.agents'),
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  assert.throws(() => plan(linked), /symlink|junction/);
  assert.deepEqual(fs.readdirSync(outside), []);
  const locked = fixture(t);
  const proposal = plan(locked);
  write(
    locked.userHome,
    '.stavel/runtime/writer.lock',
    JSON.stringify({ kind: 'unrelated-writer', pid: process.pid }),
  );
  const before = snapshot(locked.userHome);
  assert.throws(() => applyManagedSkills(proposal), /writer|lock/);
  assert.deepEqual(snapshot(locked.userHome), before);
  const source = fixture(t);
  assert.throws(
    () =>
      plan({
        ...source,
        userHome: source.sourceRoot,
        hosts: ['codex'],
        destinations: { codex: 'skills/stavel' },
      }),
    /foreign|source/,
  );
});

test('recovery journal tampering and changed external package prevent resume without writes', (t) => {
  for (const changeSource of [false, true]) {
    const f = fixture(t);
    const proposal = plan(f);
    assert.throws(() => applyManagedSkills(proposal, { failAfterOperations: 1 }), /earlier writes/);
    if (changeSource)
      write(f.sourceRoot, 'dist/stavel.cli.cjs', 'changed external package runtime');
    else {
      const journal = path.join(f.userHome, `.stavel/journals/${proposal.plan.id}.json`);
      const record = JSON.parse(fs.readFileSync(journal, 'utf8'));
      record.plan.operations[0].content = Buffer.from('tampered').toString('base64');
      fs.writeFileSync(journal, JSON.stringify(record));
    }
    const before = snapshot(f.userHome);
    assert.throws(
      () => recoverManagedSkills(proposal, { mode: 'resume' }),
      /source changed|does not match/,
    );
    assert.deepEqual(snapshot(f.userHome), before);
    if (changeSource)
      assert.equal(recoverManagedSkills(proposal, { mode: 'rollback' }).state, 'rolled-back');
  }
});

test('managed operations can use a verified complete standalone bundle without changing raw export behavior', (t) => {
  const f = fixture(t);
  const output = path.join(path.dirname(f.userHome), 'standalone');
  exportSkill({ sourceRoot: f.sourceRoot, output });
  const selected = { ...f, sourceRoot: output, hosts: ['codex' as const] };
  applyManagedSkills(plan(selected));
  assert.equal(inspectManagedSkills(selected).installations[0].state, 'ready');
  assert.equal(
    inspectManagedSkills({ ...selected, sourceRoot: f.sourceRoot }).installations[0].state,
    'ready',
  );
  assert.equal(
    inspectManagedSkills({ ...selected, sourceRoot: path.join(output, 'assets/framework') })
      .installations[0].state,
    'ready',
  );
  assert.throws(
    () =>
      exportSkill({
        sourceRoot: path.join(output, 'assets/framework'),
        output: path.join(output, 'raw-reexport'),
      }),
    /source package/,
  );
  const before = snapshot(f.userHome);
  write(output, 'scripts/stavel.cli.cjs', 'changed standalone runtime');
  assert.throws(() => plan(selected, 'update'), /integrity mismatch/);
  assert.deepEqual(snapshot(f.userHome), before);
});

test('a receipt cannot silently expand ownership beyond its unchanged export manifest', (t) => {
  const f = fixture(t);
  applyManagedSkills(plan(f));
  write(f.userHome, '.agents/skills/stavel/user.md', '# User addition');
  const file = path.join(f.userHome, '.stavel/skills/codex.receipt.json');
  const receipt = JSON.parse(fs.readFileSync(file, 'utf8'));
  receipt.files['user.md'] = digest('# User addition');
  fs.writeFileSync(file, JSON.stringify(receipt));
  const before = snapshot(f.userHome);
  assert.equal(inspectManagedSkills(f).installations[0].state, 'conflict');
  assert.throws(() => plan(f, 'remove'), /ownership is unproven/);
  assert.deepEqual(snapshot(f.userHome), before);
});

test('interruption before activation and around the receipt transition retains complete recovery snapshots', (t) => {
  for (const point of ['before-files', 'before-receipt', 'after-receipt']) {
    const f = fixture(t);
    const proposal = plan(
      { ...f, hosts: ['codex'], destinations: { codex: 'z/skills/stavel' } },
      'install',
      { saveChoices: true },
    );
    const receiptIndex = [...proposal.plan.operations]
      .sort((a, b) => a.path.localeCompare(b.path, 'en'))
      .findIndex((operation) => operation.path === '.stavel/skills/codex.receipt.json');
    const failAfterOperations =
      point === 'before-files' ? 0 : receiptIndex + (point === 'after-receipt' ? 1 : 0);
    assert.throws(
      () => applyManagedSkills(proposal, { failAfterOperations }),
      /earlier writes may remain/,
    );
    assert.equal(
      fs.existsSync(path.join(f.userHome, '.stavel/skills/codex.receipt.json')),
      point === 'after-receipt',
    );
    assert.ok(inspectManagedSkills({ ...f, hosts: ['codex'] }).recovery);
    const journal = JSON.parse(
      fs.readFileSync(path.join(f.userHome, `.stavel/journals/${proposal.plan.id}.json`), 'utf8'),
    );
    assert.equal(journal.files.length, proposal.plan.operations.length);
    assert.equal(
      journal.files.every(
        (file: { before: string | null; after: string | null }) =>
          file.before === null && typeof file.after === 'string',
      ),
      true,
    );
    assert.equal(recoverManagedSkills(proposal, { mode: 'resume' }).state, 'complete');
    assert.equal(inspectManagedSkills({ ...f, hosts: undefined }).installations[0].state, 'ready');
  }
});

test('a retained complete bundle can remove itself after the original package is gone and recover interrupted removal', (t) => {
  for (const outcome of ['complete', 'resume', 'rollback'] as const) {
    const f = fixture(t);
    const selected = { ...f, hosts: ['codex' as const] };
    applyManagedSkills(plan(selected));
    const bundle = path.join(f.userHome, '.agents/skills/stavel');
    const proposal = plan({ ...selected, sourceRoot: bundle }, 'remove');
    fs.rmSync(f.sourceRoot, { recursive: true }); // Independent retained runtime/source, no installed npm package.
    if (outcome === 'complete') applyManagedSkills(proposal);
    else {
      assert.throws(
        () => applyManagedSkills(proposal, { failAfterOperations: 1 }),
        /earlier writes may remain/,
      );
      const restored = readManagedSkillsRecovery({
        root: f.userHome,
        journal: `.stavel/journals/${proposal.plan.id}.json`,
      });
      assert.deepEqual(restored, proposal);
      assert.equal(
        recoverManagedSkills(restored, { mode: outcome }).state,
        outcome === 'resume' ? 'complete' : 'rolled-back',
      );
    }
    assert.equal(
      fs.existsSync(path.join(bundle, 'scripts/stavel.cli.cjs')),
      outcome === 'rollback',
    );
    assert.equal(
      fs.existsSync(path.join(f.userHome, '.stavel/skills/codex.receipt.json')),
      outcome === 'rollback',
    );
  }
});

test('destination inventory includes hidden/source-ignored custom files and removal truthfully reports every residual', (t) => {
  const f = fixture(t);
  const selected = { ...f, hosts: ['codex' as const] };
  applyManagedSkills(plan(selected));
  const additions = [
    '.cache/usernotes.md',
    'node_modules/custom/notes.txt',
    'dist/user-notes.md',
    '.stavel/private/notes.md',
    '.hidden',
  ];
  for (const file of additions)
    write(f.userHome, `.agents/skills/stavel/${file}`, `Keep ${file}\n`);
  assert.deepEqual(
    inspectManagedSkills(selected).installations[0].additions.sort(),
    [...additions].sort(),
  );
  const proposal = plan(selected, 'remove');
  assert.deepEqual(
    proposal.residuals.sort(),
    additions.map((file) => `.agents/skills/stavel/${file}`).sort(),
  );
  applyManagedSkills(proposal);
  for (const file of additions)
    assert.equal(
      fs.readFileSync(path.join(f.userHome, '.agents/skills/stavel', file), 'utf8'),
      `Keep ${file}\n`,
    );
  assert.equal(fs.existsSync(path.join(f.userHome, '.stavel/skills/codex.receipt.json')), false);
});

test('missing required bundled notices refuse package and standalone assembly without target effects', (t) => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.sourceRoot, 'dist/THIRD-PARTY-NOTICES.txt'));
  assert.throws(() => plan(f), /THIRD-PARTY-NOTICES.*missing/);
  assert.equal(fs.existsSync(f.userHome), false);
  const standalone = fixture(t);
  const bundle = path.join(path.dirname(standalone.userHome), 'bundle');
  exportSkill({ sourceRoot: standalone.sourceRoot, output: bundle });
  fs.unlinkSync(path.join(bundle, 'scripts/THIRD-PARTY-NOTICES.txt'));
  const manifestFile = path.join(bundle, 'assets/manifest.json'),
    manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  delete manifest.files['scripts/THIRD-PARTY-NOTICES.txt'];
  fs.writeFileSync(manifestFile, JSON.stringify(manifest));
  assert.throws(
    () => plan({ ...standalone, sourceRoot: bundle }),
    /complete standalone export is missing.*THIRD-PARTY/,
  );
  assert.equal(fs.existsSync(standalone.userHome), false);
});

test('durable managed recovery context is exact and tampering or a generic journal cannot manufacture it', (t) => {
  const f = fixture(t);
  const proposal = plan(f);
  assert.throws(() => applyManagedSkills(proposal, { failAfterOperations: 1 }), /earlier writes/);
  const journal = `.stavel/journals/${proposal.plan.id}.json`;
  assert.deepEqual(readManagedSkillsRecovery({ root: f.userHome, journal }), proposal);
  const file = path.join(f.userHome, journal);
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  record.recoveryContext.managedPlan.request.hosts = ['claude-code'];
  fs.writeFileSync(file, JSON.stringify(record));
  const before = snapshot(f.userHome);
  assert.throws(
    () => readManagedSkillsRecovery({ root: f.userHome, journal }),
    /checksum|snapshot/,
  );
  assert.deepEqual(snapshot(f.userHome), before);
  const generic = fixture(t);
  const result = applyPlan(planManagedSkillChoices({ ...generic, alignment }));
  assert.throws(
    () => readManagedSkillsRecovery({ root: generic.userHome, journal: result.journal! }),
    /schema/,
  );
});

test('abrupt process death after an activated file is recoverable from only root and durable journal', (t) => {
  const f = fixture(t);
  const proposal = plan(f);
  const selected = path.join(path.dirname(f.userHome), 'temporary-plan.json');
  fs.writeFileSync(selected, JSON.stringify(proposal));
  const child = spawnSync(process.execPath, [process.argv[1]], {
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, STAVEL_MANAGED_CORE_CRASH_PLAN: selected },
  });
  assert.equal(child.status, 86, child.stderr);
  assert.equal(child.stdout, '');
  fs.unlinkSync(selected);
  const journal = `.stavel/journals/${proposal.plan.id}.json`;
  const retained = readManagedSkillsRecovery({ root: f.userHome, journal });
  assert.deepEqual(retained, proposal);
  assert.equal(inspectManagedSkills(f).recovery?.managedPlanAvailable, true);
  assert.equal(recoverManagedSkills(retained, { journal, mode: 'resume' }).state, 'complete');
  assert.deepEqual(
    inspectManagedSkills(f).installations.map((item) => item.state),
    ['ready', 'ready'],
  );
});
