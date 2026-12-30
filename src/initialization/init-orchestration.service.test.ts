import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { directoryConfigurationFiles } from '../configuration/configuration-serialization.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { exportSkill } from '../export/export.service.js';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { augmentGitGuardPlan } from '../git-guard/installation.service.js';
import { describeDecisionSessionReset, sessionFile } from '../guided/decision-session.service.js';
import { applyManagedSkills } from '../managed-skills/managed-skills.service.js';
import { planManagedSkills } from '../managed-skills/planning.service.js';
import {
  readManagedSkillsRecovery,
  recoverManagedSkills,
} from '../managed-skills/recovery.service.js';
import { resumeMigration } from '../migration/migration.service.js';
import { applyInitOrchestration } from './init-orchestration.service.js';
import type {
  InitOrchestrationOptions,
  InitOrchestrationPlan,
} from './init-orchestration.types.js';
import { planInitOrchestration } from './orchestration-planning.service.js';
import { preflightInitOrchestration } from './orchestration-validation.service.js';
import { initializationReadiness } from './readiness.service.js';

const alignment = {
  confirmed: true,
  instruction: 'user:fixture:apply selected repository then selected isolated skill.',
};
function write(root: string, name: string, value: string | object): void {
  const full = path.join(root, name);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, typeof value === 'string' ? value : JSON.stringify(value));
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
function document(title: string, kind = 'overview'): string {
  return `# ${title}\n\n<!-- mdcomposer:meta\ntitle: "${title}"\nkind: ${kind}\nstate: draft\naudience: internal\nowner: fixture\nupdated: 2026-12-01\n-->\n`;
}
function fixture(t: test.TestContext) {
  const home = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-init-orchestration-')),
  );
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const sourceRoot = path.join(home, 'package'),
    root = path.join(home, 'repository'),
    userHome = path.join(home, 'user home');
  const config = {
    schemaVersion: 1,
    id: 'fixture',
    version: 1,
    documentation: {
      roots: ['docs'],
      naming: { shape: 'typed', identifierCase: 'kebab' },
      kinds: ['overview', 'policy'],
      states: ['draft', 'complete'],
      owners: [
        {
          id: 'product',
          role: 'product',
          path: 'docs/product',
          canonical: { 'artifact.product-overview': 'docs/product/product.overview.md' },
        },
      ],
    },
    workflow: {
      work: { registryFile: 'docs/work-index.json' },
      gitProtection: { enabled: false, protectedBranches: [], hooksPath: '.stavel-hooks' },
    },
  };
  const entries = {
    index: 'docs/index.md',
    constitution: 'docs/process/constitution.policy.md',
    profile: 'docs/dev/profile.overview.md',
  };
  for (const [name, value] of Object.entries({
    'config/assets.catalog.json': {
      product: 'stavel',
      schemaVersion: 1,
      assets: [],
      skill: { source: 'skills/stavel' },
      entrypoints: entries,
    },
    'config/default.profile.json': config,
    'config/decisions.catalog.json': { schemaVersion: 1, questions: [] },
    VERSION: '1.0.0\n',
    LICENSE: 'MIT fixture\n',
    'skills/stavel/SKILL.md': '# Fixture skill\n',
    'dist/stavel.cli.cjs': '// complete fixture CLI\n',
    'dist/stavel.runtime.cjs': '// fixture runtime\n',
    'dist/mdcomposer.cli.cjs': '// complete fixture Markdown CLI\n',
    'dist/stavel.git-hook.cjs': '// complete fixture Git runtime\n',
    'dist/THIRD-PARTY-NOTICES.txt': 'Fixture runtime notices\n',
  }))
    write(sourceRoot, name, value);
  const files: Record<string, string> = {
    'stavel.config.json': JSON.stringify(config),
    'AGENTS.md':
      '# Actual team instructions\n\n[Framework index](docs/index.md) [Constitution](docs/process/constitution.policy.md) [Profile](docs/dev/profile.overview.md)\n',
    'docs/index.md': '# Framework\n',
    'docs/process/constitution.policy.md': document('Constitution', 'policy'),
    'docs/dev/profile.overview.md': document('Profile'),
    'docs/product/product.overview.md': document('Product'),
    'docs/work-index.json': JSON.stringify({ schemaVersion: 2, capabilities: [] }),
  };
  const options: InitOrchestrationOptions = {
    root,
    sourceRoot,
    skills: { sourceRoot, userHome, hosts: ['codex'], saveChoices: true },
  };
  const repositoryPlan = () =>
    mutationPlan({
      root,
      alignment,
      changes: Object.entries(files).map(([name, content]) => ({
        path: name,
        content,
        reason: 'prepare actual selected repository fixture',
      })),
    });
  const ready = () => {
    for (const [name, content] of Object.entries(files)) write(root, name, content);
    assert.equal(initializationReadiness({ root, sourceRoot }).state, 'ready');
  };
  return { home, sourceRoot, root, userHome, config, files, options, repositoryPlan, ready };
}
function prepared(options: InitOrchestrationOptions): InitOrchestrationPlan {
  const result = planInitOrchestration({ ...options, alignment });
  assert.equal(result.state, 'preview', JSON.stringify(result.findings));
  assert.ok(result.plan);
  return result.plan;
}
function reseal(plan: InitOrchestrationPlan): void {
  plan.id = digest(jsonText({ ...plan, id: '' }));
}

test('unresolved host selection and unsupported repository preparation remain precise and entirely read-only', (t) => {
  const f = fixture(t),
    before = snapshot(f.home);
  const unresolved = planInitOrchestration({
    ...f.options,
    skills: { ...f.options.skills, hosts: undefined },
    alignment,
  });
  assert.equal(unresolved.state, 'input-required');
  assert.equal(unresolved.questions[0].id, 'skills.hosts');
  const incomplete = planInitOrchestration({ ...f.options, alignment });
  assert.equal(incomplete.state, 'incomplete');
  assert.equal(incomplete.findings[0].code, 'repository-preparation-required');
  assert.deepEqual(snapshot(f.home), before);
});

test('new repository and missing skill preview/dry-run create no destinations, then apply in verified repository-first order', async (t) => {
  const f = fixture(t),
    before = snapshot(f.home);
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  assert.deepEqual(plan.order, ['repository', 'skills']);
  assert.ok(plan.repository.operations.length);
  assert.ok(plan.skills.plan.operations.length);
  assert.deepEqual(snapshot(f.home), before);
  assert.equal((await applyInitOrchestration(plan, { dryRun: true })).state, 'preview');
  assert.deepEqual(snapshot(f.home), before);
  const result = await applyInitOrchestration(plan);
  assert.equal(result.state, 'applied', JSON.stringify(result));
  assert.equal(result.ok, true);
  assert.equal(result.children.repository.state, 'applied');
  assert.equal(result.children.skills.state, 'applied');
  assert.equal(result.verification?.repository.readiness.state, 'ready');
  assert.equal(result.verification?.repository.checks.ok, true);
  assert.equal(result.verification?.skills.installations[0].state, 'ready');
  assert.equal(result.verification?.skills.installations[0].invocation, 'unverified');
});

test('healthy manual repository installs only its missing user skill; subsequent two-domain repeat preserves every byte and timestamp', async (t) => {
  const f = fixture(t);
  f.ready();
  write(f.root, 'README.md', '# Ordinary local edit\n');
  const repoBefore = snapshot(f.root);
  const first = prepared(f.options);
  assert.equal(first.repository.operations.length, 0);
  const applied = await applyInitOrchestration(first);
  assert.equal(applied.children.repository.state, 'satisfied');
  assert.equal(applied.state, 'applied');
  assert.deepEqual(snapshot(f.root), repoBefore);
  assert.equal(fs.existsSync(path.join(f.root, '.stavel.json')), false);
  const rootBefore = snapshot(f.home),
    receipt = path.join(f.userHome, '.stavel/skills/codex.receipt.json'),
    timestamp = fs.statSync(receipt).mtimeMs;
  const repeat = prepared({ ...f.options, skills: { ...f.options.skills, hosts: undefined } });
  assert.equal(repeat.repository.operations.length, 0);
  assert.equal(repeat.skills.plan.operations.length, 0);
  assert.equal((await applyInitOrchestration(repeat)).state, 'unchanged');
  assert.deepEqual(snapshot(f.home), rootBefore);
  assert.equal(fs.statSync(receipt).mtimeMs, timestamp);
});

test('stale and modified skills stay explicit-update/conflict findings without regenerating healthy repository content', async (t) => {
  const f = fixture(t);
  f.ready();
  await applyInitOrchestration(prepared(f.options));
  write(f.sourceRoot, 'skills/stavel/SKILL.md', '# Changed package at same version\n');
  const before = snapshot(f.home);
  const stale = planInitOrchestration({ ...f.options, alignment });
  assert.equal(stale.state, 'incomplete');
  assert.equal(stale.findings[0].code, 'explicit-update-required');
  assert.deepEqual(snapshot(f.home), before);
  write(f.userHome, '.agents/skills/stavel/SKILL.md', '# User edited owned skill\n');
  const edited = snapshot(f.home),
    conflict = planInitOrchestration({ ...f.options, alignment });
  assert.equal(conflict.state, 'incomplete');
  assert.match(conflict.findings[0].code, /conflict/);
  assert.deepEqual(snapshot(f.home), edited);
});

test('late source, repository, destination and choice changes refuse both children before repository effects', async (t) => {
  for (const mutation of [
    (f: ReturnType<typeof fixture>) =>
      write(f.sourceRoot, 'skills/stavel/SKILL.md', '# changed source'),
    (f: ReturnType<typeof fixture>) =>
      write(f.root, 'AGENTS.md', '# Intervening team instructions'),
    (f: ReturnType<typeof fixture>) =>
      write(f.userHome, '.agents/skills/stavel/SKILL.md', '# Foreign arrival'),
    (f: ReturnType<typeof fixture>) => write(f.userHome, '.stavel/skills.config.json', '{}'),
  ]) {
    const f = fixture(t);
    const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
    mutation(f);
    const before = snapshot(f.home);
    await assert.rejects(applyInitOrchestration(plan), /changed|stale|invalid|destination/);
    assert.deepEqual(snapshot(f.home), before);
    assert.equal(fs.existsSync(path.join(f.root, 'stavel.config.json')), false);
  }
});

test('repository interruption leaves skills untouched and its own recovery can finish before a fresh host-only retry', async (t) => {
  const f = fixture(t);
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  const partial = await applyInitOrchestration(plan, { failAfterRepositoryOperations: 1 });
  assert.equal(partial.state, 'partial');
  assert.equal(partial.children.repository.state, 'failed');
  assert.equal(partial.children.repository.fileState, 'interrupted');
  assert.equal(partial.children.repository.changed, null);
  assert.equal(partial.children.skills.state, 'untouched');
  assert.equal(fs.existsSync(f.userHome), false);
  resumeMigration({ root: f.root, journal: partial.children.repository.journal! });
  const retry = prepared(f.options);
  assert.equal(retry.repository.operations.length, 0);
  assert.equal((await applyInitOrchestration(retry)).state, 'applied');
});

test('failure between children retains verified repository effects and only applies the untouched skill on a fresh retry', async (t) => {
  const f = fixture(t);
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  const partial = await applyInitOrchestration(plan, { interruptAfterRepository: true });
  assert.equal(partial.state, 'partial');
  assert.equal(partial.children.repository.state, 'applied');
  assert.equal(partial.children.skills.state, 'untouched');
  assert.equal(fs.existsSync(f.userHome), false);
  const before = snapshot(f.root),
    retry = prepared(f.options);
  assert.equal(retry.repository.operations.length, 0);
  assert.equal((await applyInitOrchestration(retry)).state, 'applied');
  assert.deepEqual(snapshot(f.root), before);
});

test('skill interruption retains completed repository and uses managed durable recovery without adoption replay', async (t) => {
  const f = fixture(t);
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  const partial = await applyInitOrchestration(plan, { failAfterSkillOperations: 1 });
  assert.equal(partial.state, 'partial');
  assert.equal(partial.children.repository.state, 'applied');
  assert.equal(partial.children.skills.state, 'failed');
  const before = snapshot(f.root);
  const retained = readManagedSkillsRecovery({
    root: f.userHome,
    journal: partial.children.skills.journal!,
  });
  recoverManagedSkills(retained, { mode: 'resume' });
  assert.deepEqual(snapshot(f.root), before);
  assert.equal((await applyInitOrchestration(prepared(f.options))).state, 'unchanged');
});

test('project-scoped children share one root safely, with distinct journals and unchanged unrelated user home', async (t) => {
  const f = fixture(t);
  const plan = prepared({
    ...f.options,
    repositoryPlan: f.repositoryPlan(),
    skills: { scope: 'project', projectRoot: f.root, hosts: ['claude-code'], saveChoices: true },
  });
  const result = await applyInitOrchestration(plan);
  assert.equal(result.state, 'applied', JSON.stringify(result));
  assert.equal(fs.existsSync(f.userHome), false);
  assert.ok(fs.existsSync(path.join(f.root, '.claude/skills/stavel/SKILL.md')));
  assert.notEqual(result.children.repository.journal, result.children.skills.journal);
  const before = snapshot(f.root);
  assert.equal(
    (
      await applyInitOrchestration(
        prepared({ ...f.options, skills: { scope: 'project', projectRoot: f.root } }),
      )
    ).state,
    'unchanged',
  );
  assert.deepEqual(snapshot(f.root), before);
});

test('all cross-child write/write, ancestor and source read conflicts are rejected before roots change', (t) => {
  for (const filename of [
    '.agents/skills/stavel/SKILL.md',
    '.agents',
    'config/default.profile.json',
  ]) {
    const f = fixture(t);
    const root = filename === 'config/default.profile.json' ? f.sourceRoot : f.userHome;
    const repositoryPlan = mutationPlan({
      root,
      alignment,
      changes: [{ path: filename, content: 'conflicting write', reason: 'fixture collision' }],
    });
    const before = snapshot(f.home);
    assert.throws(
      () =>
        prepared({
          root,
          sourceRoot: f.sourceRoot,
          repositoryPlan,
          skills: { userHome: f.userHome, hosts: ['codex'] },
        }),
      /collision|parent|same complete package/,
    );
    assert.deepEqual(snapshot(f.home), before);
  }
});

test('mixed package/runtime identities and resealed verification-root substitution refuse before effects', async (t) => {
  const f = fixture(t),
    other = fixture(t);
  write(other.sourceRoot, 'skills/stavel/SKILL.md', '# Different complete package');
  const before = snapshot(f.home);
  assert.throws(
    () =>
      prepared({
        ...f.options,
        repositoryPlan: f.repositoryPlan(),
        skills: { ...f.options.skills, sourceRoot: other.sourceRoot },
      }),
    /same complete package identity/,
  );
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  plan.skills = planManagedSkills({
    ...f.options.skills,
    sourceRoot: other.sourceRoot,
    operation: 'install',
    alignment,
  });
  reseal(plan);
  await assert.rejects(applyInitOrchestration(plan), /identities differ/);
  const substitution = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  substitution.repositorySourceRoot = other.sourceRoot;
  reseal(substitution);
  await assert.rejects(applyInitOrchestration(substitution), /do not belong/);
  assert.deepEqual(snapshot(f.home), before);
});

test('verified standalone bundle root and assets-root aliases keep repository and skill source identity coherent', async (t) => {
  const f = fixture(t),
    output = path.join(f.home, 'standalone');
  exportSkill({ sourceRoot: f.sourceRoot, output });
  const plan = prepared({
    ...f.options,
    sourceRoot: output,
    repositoryPlan: f.repositoryPlan(),
    skills: { ...f.options.skills, sourceRoot: path.join(output, 'assets/framework') },
  });
  assert.equal(plan.sourceRoot, output);
  assert.equal(plan.repositorySourceRoot, path.join(output, 'assets/framework'));
  assert.equal(
    plan.sourceFingerprint,
    assembleManagedSkillExport({ sourceRoot: f.sourceRoot }).fingerprint,
  );
  assert.equal((await applyInitOrchestration(plan)).state, 'applied');
});

test('foreign writer/recovery locks refuse both children before any repository files are generated', (t) => {
  for (const where of ['repository', 'skills']) {
    const f = fixture(t),
      plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
    write(
      where === 'repository' ? f.root : f.userHome,
      '.stavel/runtime/writer.lock',
      'uncertain writer',
    );
    const before = snapshot(f.home);
    assert.throws(() => preflightInitOrchestration(plan), /writer|lock|JSON/);
    assert.deepEqual(snapshot(f.home), before);
  }
});

test('repository verification findings stop before host effects instead of disguising an incomplete setup', async (t) => {
  const f = fixture(t);
  const repositoryPlan = mutationPlan({
    root: f.root,
    alignment,
    changes: [
      {
        path: 'README.md',
        content: '# Insufficient preparation',
        reason: 'deliberately incomplete fixture',
      },
    ],
  });
  const result = await applyInitOrchestration(prepared({ ...f.options, repositoryPlan }));
  assert.equal(result.state, 'applied-with-findings');
  assert.equal(result.ok, false);
  assert.equal(result.children.repository.state, 'applied');
  assert.equal(result.children.skills.state, 'untouched');
  assert.equal(fs.existsSync(f.userHome), false);
});

test('unknown/resealed non-install envelopes and repository-root mismatches are refused without effects', async (t) => {
  const f = fixture(t),
    plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  const before = snapshot(f.home);
  (plan as unknown as Record<string, unknown>).unknown = true;
  await assert.rejects(applyInitOrchestration(plan), /schema\/fields/);
  const update = prepared({ ...f.options, repositoryPlan: f.repositoryPlan() });
  update.skills.request.operation = 'update';
  reseal(update);
  await assert.rejects(applyInitOrchestration(update), /only consume/);
  assert.throws(
    () =>
      prepared({
        ...f.options,
        repositoryPlan: mutationPlan({ root: path.join(f.home, 'other'), alignment, changes: [] }),
      }),
    /different root/,
  );
  assert.deepEqual(snapshot(f.home), before);
});

test('selected guard foreign Git config lock blocks initial effects in both roots', (t) => {
  const f = fixture(t);
  fs.mkdirSync(f.root);
  assert.equal(spawnSync('git', ['init', '-b', 'fixture', f.root], { encoding: 'utf8' }).status, 0);
  f.ready();
  f.config.workflow.gitProtection.enabled = true;
  f.config.workflow.gitProtection.protectedBranches = ['main'];
  write(f.root, 'stavel.config.json', f.config);
  const base = mutationPlan({ root: f.root, alignment, changes: [] });
  const guarded = augmentGitGuardPlan(base, {
    config: f.config as never,
    sourceRoot: f.sourceRoot,
  }).plan;
  const unchanged = snapshot(f.home);
  assert.throws(
    () =>
      prepared({
        ...f.options,
        repositoryPlan: guarded,
        skills: {
          scope: 'project',
          projectRoot: f.root,
          hosts: ['codex'],
          destinations: { codex: '.git/stavel-guards' },
        },
      }),
    /collision/,
  );
  assert.deepEqual(snapshot(f.home), unchanged);
  const plan = prepared({ ...f.options, repositoryPlan: guarded });
  write(f.root, '.git/config.lock', 'foreign git operation');
  const before = snapshot(f.home);
  assert.throws(() => preflightInitOrchestration(plan), /foreign.*config.lock/);
  assert.deepEqual(snapshot(f.home), before);
  assert.equal(fs.existsSync(f.userHome), false);
});

test('a ready no-op repository with structural findings reports incomplete without implying any writes', async (t) => {
  const f = fixture(t);
  f.ready();
  write(
    f.root,
    'docs/unrouted.overview.md',
    document('Unrelated review') + '\n[Missing](missing.overview.md)\n',
  );
  const before = snapshot(f.home),
    plan = prepared(f.options);
  assert.equal(plan.repository.operations.length, 0);
  const result = await applyInitOrchestration(plan);
  assert.equal(result.state, 'incomplete');
  assert.equal(result.ok, false);
  assert.equal(result.children.repository.state, 'satisfied');
  assert.equal(result.children.skills.state, 'untouched');
  assert.deepEqual(snapshot(f.home), before);
});

test('current runtime/skill identity does not upgrade an older committed repository baseline pin', async (t) => {
  const f = fixture(t);
  f.ready();
  fs.unlinkSync(path.join(f.root, 'stavel.config.json'));
  for (const [name, bytes] of Object.entries(
    directoryConfigurationFiles({ config: f.config as never, baseline: f.config as never }),
  ))
    write(f.root, name, bytes.toString('utf8'));
  const before = snapshot(f.root);
  write(f.sourceRoot, 'VERSION', '2.0.0\n');
  write(f.sourceRoot, 'config/default.profile.json', { ...f.config, version: 2 });
  const plan = prepared(f.options);
  assert.equal(plan.repository.operations.length, 0);
  assert.equal(plan.repositoryReadiness.config.version, 1);
  const result = await applyInitOrchestration(plan);
  assert.equal(result.state, 'applied', JSON.stringify(result));
  assert.equal(result.verification?.skills.frameworkVersion, '2.0.0');
  assert.deepEqual(snapshot(f.root), before);
  assert.equal(result.verification?.repository.readiness.config.version, 1);
});

test('explicit session reset is sealed and preview preserves it; successful children clear only the selected cache file', async (t) => {
  const f = fixture(t),
    cache = path.join(f.home, 'session cache'),
    file = sessionFile(f.root, cache);
  write(cache, path.basename(file), 'existing incompatible session progress');
  write(cache, 'other-target.json', 'preserve another session');
  const reset = describeDecisionSessionReset({ root: f.root, cache }),
    before = snapshot(f.home);
  const plan = prepared({ ...f.options, repositoryPlan: f.repositoryPlan(), sessionReset: reset });
  assert.deepEqual(plan.sessionReset, reset);
  assert.equal(
    (await applyInitOrchestration(plan, { dryRun: true })).sessionReset?.state,
    'untouched',
  );
  assert.deepEqual(snapshot(f.home), before);
  const result = await applyInitOrchestration(plan);
  assert.equal(result.state, 'applied');
  assert.equal(result.sessionReset?.state, 'cleared');
  assert.equal(result.children.repository.state, 'applied');
  assert.equal(result.children.skills.state, 'applied');
  assert.equal(fs.existsSync(file), false);
  assert.equal(
    fs.readFileSync(path.join(cache, 'other-target.json'), 'utf8'),
    'preserve another session',
  );
});

test('stale reset cache, live lock and resealed arbitrary deletion path refuse before both child effects', async (t) => {
  for (const conflict of ['stale', 'lock', 'namespace']) {
    const f = fixture(t),
      cache = path.join(f.home, 'sessions'),
      file = sessionFile(f.root, cache);
    write(cache, path.basename(file), 'old session');
    const plan = prepared({
      ...f.options,
      repositoryPlan: f.repositoryPlan(),
      sessionReset: describeDecisionSessionReset({ root: f.root, cache }),
    });
    if (conflict === 'stale') fs.appendFileSync(file, ' user progress');
    if (conflict === 'lock') write(cache, `${path.basename(file)}.lock`, 'active session writer');
    if (conflict === 'namespace') {
      plan.sessionReset!.file = path.join(cache, 'unrelated.json');
      reseal(plan);
    }
    const before = snapshot(f.home);
    await assert.rejects(applyInitOrchestration(plan), /session.*changed|writer|namespace/);
    assert.deepEqual(snapshot(f.home), before);
    assert.equal(fs.existsSync(f.root), false);
    assert.equal(fs.existsSync(f.userHome), false);
  }
});

test('interrupted repository or skill application never clears selected session progress', async (t) => {
  for (const child of ['repository', 'skills']) {
    const f = fixture(t),
      cache = path.join(f.home, 'sessions'),
      file = sessionFile(f.root, cache);
    write(cache, path.basename(file), 'keep resumable progress');
    const plan = prepared({
      ...f.options,
      repositoryPlan: f.repositoryPlan(),
      sessionReset: describeDecisionSessionReset({ root: f.root, cache }),
    });
    const result = await applyInitOrchestration(
      plan,
      child === 'repository'
        ? { failAfterRepositoryOperations: 1 }
        : { failAfterSkillOperations: 1 },
    );
    assert.equal(result.state, 'partial');
    assert.equal(result.sessionReset?.state, 'untouched');
    assert.equal(fs.readFileSync(file, 'utf8'), 'keep resumable progress');
  }
});

test('post-success session cleanup refusal preserves both completed child states and reports its separate failure', async (t) => {
  const f = fixture(t),
    cache = path.join(f.home, 'sessions'),
    file = sessionFile(f.root, cache);
  write(cache, path.basename(file), 'retained progress');
  const plan = prepared({
    ...f.options,
    repositoryPlan: f.repositoryPlan(),
    sessionReset: describeDecisionSessionReset({ root: f.root, cache }),
  });
  const original = fs.unlinkSync;
  t.mock.method(fs, 'unlinkSync', (...args: Parameters<typeof fs.unlinkSync>) => {
    if (String(args[0]) === file) throw new Error('fixture cache cleanup denied');
    return original(...args);
  });
  let result;
  try {
    result = await applyInitOrchestration(plan);
  } finally {
    t.mock.restoreAll();
  }
  assert.equal(result.state, 'applied-with-findings');
  assert.equal(result.ok, false);
  assert.equal(result.sessionReset?.state, 'failed');
  assert.equal(result.children.repository.state, 'applied');
  assert.equal(result.children.skills.state, 'applied');
  assert.equal(fs.readFileSync(file, 'utf8'), 'retained progress');
  assert.equal(fs.existsSync(`${file}.lock`), false);
  assert.equal(result.verification?.skills.installations[0].state, 'ready');
});

test('session reset is the only selected effect on ready setup and an absent reset stays an entirely write-free no-op', async (t) => {
  const f = fixture(t);
  f.ready();
  await applyInitOrchestration(prepared(f.options));
  const cache = path.join(f.home, 'sessions'),
    file = sessionFile(f.root, cache);
  write(cache, path.basename(file), 'obsolete completed session');
  const beforeRoot = snapshot(f.root),
    beforeSkills = snapshot(f.userHome);
  const resetOnly = await applyInitOrchestration(
    prepared({ ...f.options, sessionReset: describeDecisionSessionReset({ root: f.root, cache }) }),
  );
  assert.equal(resetOnly.state, 'applied');
  assert.equal(resetOnly.children.repository.state, 'satisfied');
  assert.equal(resetOnly.children.skills.state, 'satisfied');
  assert.equal(resetOnly.sessionReset?.state, 'cleared');
  assert.deepEqual(snapshot(f.root), beforeRoot);
  assert.deepEqual(snapshot(f.userHome), beforeSkills);
  const absentCache = path.join(f.home, 'absent cache');
  const descriptor = describeDecisionSessionReset({ root: f.root, cache: absentCache });
  assert.equal(descriptor.beforeHash, null);
  const before = snapshot(f.home),
    absent = await applyInitOrchestration(prepared({ ...f.options, sessionReset: descriptor }));
  assert.equal(absent.state, 'unchanged');
  assert.equal(absent.sessionReset?.state, 'absent');
  assert.deepEqual(snapshot(f.home), before);
  assert.equal(fs.existsSync(absentCache), false);
});

test('session cleanup cannot delete cache content inside the managed ownership/read namespace', (t) => {
  const f = fixture(t);
  f.ready();
  applyManagedSkills(planManagedSkills({ ...f.options.skills, operation: 'install', alignment }));
  const cache = path.join(f.userHome, '.agents/skills/stavel'),
    file = sessionFile(f.root, cache);
  write(cache, path.basename(file), 'conflicting session location');
  const before = snapshot(f.home);
  assert.throws(
    () =>
      prepared({
        ...f.options,
        sessionReset: describeDecisionSessionReset({ root: f.root, cache }),
      }),
    /cleanup\/child read collision/,
  );
  assert.deepEqual(snapshot(f.home), before);
});
