import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { contained, digest, fileHash, targetRoot } from '../filesystem/filesystem.service.js';
import { bundle, launcher, owned } from './assets.service.js';
import { commandGuardAllowance, localGuardSetting } from './controls.service.js';
import { readLock } from './coordination.service.js';
import { gitProtectionPolicy, names } from './git-guard.schema.js';
import type {
  GitGuardInspection,
  GitGuardInspectionOptions,
  OwnedManifest,
} from './git-guard.types.js';
import { currentConfiguration } from './policy.service.js';
import { directoryEntries, executable, git, gitFacts, sameHookPath } from './repository.service.js';

export function inspectGitGuards(options: GitGuardInspectionOptions): GitGuardInspection {
  const root = targetRoot(options.root),
    selected = options.config ? undefined : currentConfiguration(root),
    policy = gitProtectionPolicy(
      options.config ?? (selected!.kind === 'absent' ? { schemaVersion: 1 } : selected!.config),
    );
  const report: GitGuardInspection = {
    root,
    policy,
    state:
      policy.state === 'absent'
        ? 'not-selected'
        : policy.state === 'disabled'
          ? 'disabled'
          : 'incomplete',
    ready: false,
    active: false,
    repairable: false,
    issues: [],
    inputs: { ...selected?.inputs },
    git: { state: 'non-git' },
    assets: [],
  };
  report.git = gitFacts(root);
  if (report.git.state === 'ordinary' || report.git.state === 'worktree') {
    const local = report.git.state === 'ordinary' ? localGuardSetting(root) : 'inherit',
      commandAllow = commandGuardAllowance(root);
    report.controls = {
      local,
      effectiveEnabled: policy.enabled && local !== 'disabled' && commandAllow !== true,
      ...(commandAllow !== undefined ? { commandAllow } : {}),
    };
  }
  if (!policy.enabled) return report;
  const issue = (code: string, message: string, repairable = false) =>
    report.issues.push({ code, message, repairable });
  const available = bundle(options);
  if (available.path) report.bundlePath = available.path;
  let ownership: OwnedManifest | undefined;
  try {
    ownership = owned(root, policy.hooksPath);
    const entries = directoryEntries(root, policy.hooksPath);
    if (
      entries.some((name) => ![...names, 'ownership.json'].includes(name as any)) ||
      (entries.length && !ownership)
    )
      issue(
        'foreign-guard-directory',
        'Existing ' +
          policy.hooksPath +
          ' is not an intact Stavel-owned directory; no files will be ' +
          'replaced.',
      );
    const runtime =
      ownership?.files['stavel.git-hook.cjs'] ??
      (available.bytes ? digest(available.bytes) : undefined);
    if (!runtime)
      issue(
        'missing-runtime-bundle',
        'The selected standalone guard bundle is unavailable; ' +
          'build/reinstall the complete Stavel package.',
        false,
      );
    for (const name of names) {
      const expectedHash = name === 'stavel.git-hook.cjs' ? runtime : digest(launcher(name));
      if (!expectedHash) continue;
      const filename = `${policy.hooksPath}/${name}`,
        currentHash = fileHash(root, filename);
      report.inputs[filename] = currentHash;
      report.assets.push({ path: filename, expectedHash, currentHash, owned: Boolean(ownership) });
      if (currentHash === null)
        issue(
          `missing:${name}`,
          `Selected guard asset is missing: ${filename}`,
          name !== 'stavel.git-hook.cjs' ||
            Boolean(available.bytes && digest(available.bytes) === expectedHash),
        );
      else if (currentHash !== expectedHash)
        issue(
          `modified:${name}`,
          `Guard asset was modified; preserve user bytes and review integration: ${filename}`,
        );
      else if (name !== 'stavel.git-hook.cjs' && !executable(root, filename))
        issue(
          `executable:${name}`,
          `Owned launcher needs executable permission: ${filename}`,
          true,
        );
    }
    report.inputs[`${policy.hooksPath}/ownership.json`] = fileHash(
      root,
      `${policy.hooksPath}/ownership.json`,
    );
    if (!ownership && !entries.length && runtime)
      issue('missing-ownership', 'Selected guard ownership metadata has not been installed.', true);
    const node = spawnSync('node', ['--version'], {
      encoding: 'utf8',
      windowsHide: true,
      shell: false,
    });
    if (node.status !== 0 || node.error)
      issue(
        'missing-node',
        'Node is unavailable on PATH; Git adapters will fail closed until it is restored.',
      );
    if (report.git.state === 'non-git') {
      report.state = 'pending-git';
      issue(
        'git-pending',
        'Protection activation is pending Git setup; Stavel does not run git init.',
      );
    } else if (report.git.state === 'worktree') {
      report.active = report.git.effectiveHooksPath === policy.hooksPath && Boolean(ownership);
      if (
        report.active &&
        (!available.bytes || digest(available.bytes) !== ownership?.files['stavel.git-hook.cjs'])
      )
        issue(
          'unverified-linked-runtime',
          'Verify the pinned linked runtime with its matching distribution or explicitly upgrade the owned runtime.',
        );
      if (!report.active) {
        report.state = 'unsupported';
        issue(
          'unsupported-git-layout',
          'Linked checkout needs intact owned assets and primary activation of the selected relative hooks path.',
        );
      }
    } else if (report.git.state !== 'ordinary') {
      report.state = 'unsupported';
      issue(
        'unsupported-git-layout',
        'Guard activation does not support ' +
          report.git.state +
          ' repositories/shared configuration yet.',
      );
    } else {
      report.inputs['.git/config'] = report.git.configHash ?? null;
      const origin = git(root, ['config', '--show-origin', '--get', 'core.hooksPath'], true);
      const originFile = origin.status === 0 ? origin.stdout.split('\t')[0] : undefined;
      if (
        report.git.effectiveHooksPath != null &&
        (!originFile?.startsWith('file:') ||
          path.resolve(root, originFile.slice(5)) !== contained(root, '.git/config') ||
          !sameHookPath(root, report.git.effectiveHooksPath, policy.hooksPath) ||
          !ownership)
      )
        issue(
          'foreign-hooks-path',
          'An existing foreign/shared core.hooksPath or manager is active; ' +
            'no local override will disable it.',
        );
      const activeDirectory =
        report.git.effectiveHooksPath == null
          ? '.git/hooks'
          : sameHookPath(root, report.git.effectiveHooksPath, policy.hooksPath)
            ? policy.hooksPath
            : undefined;
      if (
        activeDirectory === '.git/hooks' &&
        directoryEntries(root, activeDirectory).some((name) => !name.endsWith('.sample'))
      )
        issue(
          'foreign-active-hooks',
          'The complete active default hooks directory contains custom ' +
            'files; preserve and integrate them explicitly.',
        );
      report.active = sameHookPath(root, report.git.effectiveHooksPath, policy.hooksPath);
      if (!report.active)
        issue(
          'activation-missing',
          'Selected owned guards are not activated through local core.hooksPath.',
          true,
        );
      if (readLock(root)?.kind === 'git-guard')
        issue(
          'activation-pending',
          'An activation journal is pending; run stavel hooks resume or ' +
            'hooks rollback before another setup.',
          false,
        );
    }
  } catch (error) {
    issue('inspection-refused', (error as Error).message);
  }
  const conflicts = report.issues.some((item) =>
    /^(?:foreign-|modified:|inspection-refused)/.test(item.code),
  );
  if (conflicts) report.state = 'conflict';
  report.ready = report.active && report.issues.length === 0;
  if (report.ready) report.state = 'ready';
  report.repairable =
    !conflicts &&
    !report.issues.some((item) =>
      ['missing-runtime-bundle', 'missing-node', 'activation-pending'].includes(item.code),
    ) &&
    report.git.state !== 'bare' &&
    report.git.state !== 'worktree' &&
    report.git.state !== 'unsupported' &&
    report.issues.some((item) => item.repairable);
  return report;
}
