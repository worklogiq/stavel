import fs from 'node:fs';
import path from 'node:path';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileHash,
  jsonText,
  relativeName,
} from '../filesystem/filesystem.service.js';
import { launcher } from '../git-guard/assets.service.js';
import { gitProtectionPolicy, names } from '../git-guard/git-guard.schema.js';
import { inspectGitGuards } from '../git-guard/inspection.service.js';
import { currentConfiguration } from '../git-guard/policy.service.js';
import { directoryEntries } from '../git-guard/repository.service.js';
import type { GitProtectionPolicy } from '../git-guard/git-guard.types.js';

const runner = 'stavel.git-hook.cjs';
const manifest = 'ownership.json';
const assets = [...names, manifest];
type ReadGit = (...args: string[]) => Buffer;

function record(bytes: Buffer) {
  const text = new TextDecoder('utf8', { fatal: true }).decode(bytes);
  const parsed = JSON.parse(text);
  const keys = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
  if (!parsed || typeof parsed !== 'object' || keys(text) !== keys(JSON.stringify(parsed)))
    throw new Refused('Ambiguous guard ownership or policy');
  return parsed;
}

// Only qualify upgrades of an existing installation. Derive each endpoint from
// its own tracked tree, without checking it out or executing historical code.
function snapshot(read: ReadGit, commit: string, hooksPath: string) {
  const tree = read(
    'ls-tree',
    '-rz',
    commit,
    '--',
    ...['stavel.config.json', '.stavel-config/stavel.config.json', hooksPath].map(
      (name) => ':(literal)' + name,
    ),
  )
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  const blob = (name: string) => read('cat-file', 'blob', commit + ':' + name);
  const entry = '.stavel-config/stavel.config.json';
  const legacy = tree.some((row) => row.endsWith('\tstavel.config.json'));
  const modular = tree.some((row) => row.endsWith('\t' + entry));
  if (legacy === modular) throw new Refused('Guard upgrades require a single tracked policy');
  let workflow = 'stavel.config.json';
  if (modular) {
    const topic = record(blob(entry)).topics?.workflow;
    if (typeof topic !== 'string')
      throw new Refused('Guard upgrades require an explicit workflow topic');
    workflow = '.stavel-config/' + relativeName(topic);
  }
  const policy = gitProtectionPolicy(record(blob(workflow)));
  if (!policy.enabled || policy.hooksPath !== hooksPath)
    throw new Refused('Missing or redirected guard protection');
  const modes: Record<string, string> = {};
  const hashes: Record<string, string> = {};
  const files = tree.filter((row) => row.includes('\t' + hooksPath + '/'));
  if (files.length !== assets.length)
    throw new Refused('Foreign or incomplete tracked guard assets');
  for (const name of assets) {
    const file = hooksPath + '/' + name;
    const mode = name === runner || name === manifest ? '100644' : '100755';
    if (!files.some((row) => row.startsWith(mode + ' blob ') && row.endsWith('\t' + file)))
      throw new Refused('Unsafe tracked guard mode or missing asset: ' + file);
    modes[name] = mode;
    hashes[name] = digest(blob(file));
  }
  const owner = record(blob(hooksPath + '/' + manifest));
  const expected = {
    schemaVersion: 1,
    product: 'stavel-git-guard',
    hooksPath,
    controlsVersion: 1,
    files: {
      'pre-commit': digest(launcher('pre-commit')),
      'pre-push': digest(launcher('pre-push')),
      [runner]: hashes[runner],
    },
  };
  if (
    jsonText(owner) !== jsonText(expected) ||
    names.some((name) => hashes[name] !== expected.files[name])
  )
    throw new Refused('Unverified guard ownership or adapter');
  return { policy, modes, hashes };
}

// A portable skill carries its executable siblings in scripts, not in its
// framework asset tree. Never use the candidate's ownership digest as the pin.
function expectedBundle(sourceRoot?: string) {
  const distribution = locateDistribution(sourceRoot).root;
  const file =
    path.basename(distribution) === 'framework' &&
    path.basename(path.dirname(distribution)) === 'assets'
      ? contained(path.resolve(distribution, '../..'), 'scripts/' + runner)
      : contained(distribution, 'dist/' + runner);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile() || fs.statSync(file).nlink !== 1)
    throw new Refused('Independent guard bundle unavailable');
  return { file, hash: digest(fs.readFileSync(file)) };
}

function protection(base: GitProtectionPolicy, next: GitProtectionPolicy) {
  if (
    !next.enabled ||
    base.hooksPath !== next.hooksPath ||
    base.protectedBranches.some((name) => !next.protectedBranches.includes(name))
  )
    throw new Refused('Guard upgrade weakens existing protection');
}

export function reviewGuardChanges(
  root: string,
  mergeBase: string,
  head: string,
  changed: string[],
  read: ReadGit,
  sourceRoot?: string,
) {
  if (
    !changed.some(
      (name) =>
        name.startsWith('.stavel-hooks/') || assets.some((asset) => name.endsWith('/' + asset)),
    )
  )
    return;
  const { config } = currentConfiguration(root);
  const { hooksPath } = gitProtectionPolicy(config);
  const paths = changed.filter((name) => name.startsWith(hooksPath + '/'));
  if (!paths.length) return;
  if (paths.some((name) => !assets.includes(name.slice(hooksPath.length + 1))))
    throw new Refused('Foreign guard path');
  const base = snapshot(read, mergeBase, hooksPath);
  const candidate = snapshot(read, head, hooksPath);
  protection(base.policy, candidate.policy);
  const expected = expectedBundle();
  // Selecting another asset root cannot replace the executing distribution's pin.
  if (
    candidate.hashes[runner] !== expected.hash ||
    (sourceRoot && expectedBundle(sourceRoot).hash !== expected.hash)
  )
    throw new Refused('Guard does not match the independent distribution');
  for (const name of assets) {
    const file = hooksPath + '/' + name;
    const stat = fs.lstatSync(contained(root, file));
    if (
      !stat.isFile() ||
      stat.nlink !== 1 ||
      fileHash(root, file) !== candidate.hashes[name] ||
      (process.platform !== 'win32' &&
        !!(stat.mode & 0o111) !== (candidate.modes[name] === '100755'))
    )
      throw new Refused('Unsafe or uncommitted guard asset: ' + file);
  }
  if (
    read(
      'diff',
      '--cached',
      '--no-ext-diff',
      '--no-textconv',
      '--name-only',
      '-z',
      head,
      '--',
      ':(literal)' + hooksPath,
    ).length
  )
    throw new Refused('Staged guard changes need a committed candidate');
  const report = inspectGitGuards({ root, config, bundlePath: expected.file });
  // Activation requires the primary checkout. A read-only review can inspect
  // an already validated linked checkout with no activation or foreign hooks.
  const inactiveLinked =
    report.git.state === 'worktree' &&
    report.git.effectiveHooksPath === null &&
    !report.active &&
    directoryEntries(
      path.resolve(root, read('rev-parse', '--git-common-dir').toString('utf8').trimEnd()),
      'hooks',
    ).every((name) => name.endsWith('.sample'));
  if (
    !report.controls?.effectiveEnabled ||
    jsonText(report.policy) !== jsonText(candidate.policy) ||
    report.issues.some(
      (issue) =>
        issue.code !== 'activation-missing' &&
        !(inactiveLinked && issue.code === 'unsupported-git-layout'),
    )
  )
    throw new Refused(
      'Unsafe guard integration or ineffective protection: ' +
        report.issues.map((i) => i.code).join(', '),
    );
  return {
    hooksPath,
    paths,
    base,
    candidate,
    expectedRunner: expected.hash,
    active: report.active,
    controls: report.controls,
    checkout: report.git.state,
  };
}
