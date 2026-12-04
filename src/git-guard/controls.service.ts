import fs from 'node:fs';
import path from 'node:path';
import { directoryConfigurationFiles } from '../configuration/configuration-serialization.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  contained,
  digest,
  fileHash,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { owned } from './assets.service.js';
import { writerLock } from './coordination.service.js';
import { gitProtectionPolicy, names } from './git-guard.schema.js';
import type {
  GitProtectionPolicy,
  LocalGitGuardOptions,
  RepositoryGitGuardOptions,
} from './git-guard.types.js';
import { currentConfiguration, runtimePolicy } from './policy.service.js';
import { git, gitFacts } from './repository.service.js';

export function localGuardSetting(root: string): 'inherit' | 'enabled' | 'disabled' {
  const result = git(
    root,
    ['config', '--local', '--no-includes', '--get-all', 'stavel.guards.enabled'],
    true,
  );
  if (result.status === 1) return 'inherit';
  if (result.status !== 0 || !['true', 'false'].includes(result.stdout.trim()))
    throw new Refused(
      'invalid or duplicate local stavel.guards.enabled; use hooks ' +
        'enable/disable --local to select one boolean',
    );
  return result.stdout.trim() === 'true' ? 'enabled' : 'disabled';
}

function guardControlContext(root: string): GitProtectionPolicy {
  if (gitFacts(root).state !== 'ordinary')
    throw new Refused('guard controls require a supported ordinary Git repository');
  const policy = runtimePolicy(root),
    manifest = owned(root, policy.hooksPath);
  if (!manifest || manifest.controlsVersion !== 1)
    throw new Refused(
      'installed guard runtime predates explicit controls; select an ' +
        'owned runtime upgrade first',
    );
  for (const name of names)
    if (fileHash(root, `${policy.hooksPath}/${name}`) !== manifest.files[name])
      throw new Refused(
        'guard controls require intact owned assets; restore the installation first',
      );
  return policy;
}

function withControlLock<T>(root: string, action: () => T): T {
  const lock = contained(root, writerLock);
  fs.mkdirSync(path.dirname(lock), { recursive: true });
  try {
    fs.writeFileSync(lock, jsonText({ kind: 'git-guard-control', pid: process.pid }), {
      flag: 'wx',
    });
  } catch {
    throw new Refused(
      'another writer owns repository state; guard controls will not steal its lock',
    );
  }
  try {
    if (fileHash(root, '.git/config.lock') !== null)
      throw new Refused('foreign Git config.lock exists; no guard control was changed');
    return action();
  } finally {
    fs.unlinkSync(lock);
  }
}

/** A private checkout setting; never changes core.hooksPath or committed policy. */
export function setLocalGitGuards(options: LocalGitGuardOptions) {
  if (typeof options.enabled !== 'boolean') throw new Refused('enabled must be boolean');
  const root = targetRoot(options.root);
  guardControlContext(root);
  const before = localGuardSetting(root),
    after = options.enabled ? 'enabled' : 'disabled';
  if (options.dryRun || before === after)
    return {
      ok: true,
      scope: 'local',
      before,
      after,
      changed: false,
      ...(options.dryRun ? { dryRun: true } : {}),
    };
  return withControlLock(root, () => {
    git(root, [
      'config',
      '--local',
      '--replace-all',
      'stavel.guards.enabled',
      String(options.enabled),
    ]);
    return { ok: true, scope: 'local', before, after, changed: true };
  });
}

/** Committed policy changes reuse the pinned configuration serializer and file journal. */
export function planRepositoryGitGuards(options: RepositoryGitGuardOptions): MigrationPlan {
  const root = targetRoot(options.root),
    selected = currentConfiguration(root);
  if (!['configured-directory', 'legacy-root'].includes(selected.kind))
    throw new Refused('repository guard selection requires an adopted repository configuration');
  const policy = gitProtectionPolicy(selected.config);
  if (policy.state === 'absent')
    throw new Refused('select guard policy through init before toggling it');
  const next = structuredClone(selected.config);
  next.workflow!.gitProtection = {
    enabled: options.enabled,
    protectedBranches: policy.protectedBranches,
    hooksPath: policy.hooksPath,
  };
  gitProtectionPolicy(next);
  const files =
    selected.kind === 'legacy-root'
      ? { 'stavel.config.json': Buffer.from(jsonText(next)) }
      : directoryConfigurationFiles({
          config: next,
          baseline: selected.baselineProfile,
          previous: selected,
        });
  return mutationPlan({
    root,
    alignment: options.alignment,
    inputs: selected.inputs,
    changes: Object.entries(files)
      .filter(([name, bytes]) => fileHash(root, name) !== digest(bytes))
      .map(([name, content]) => ({
        path: name,
        content,
        reason:
          'explicit repository-wide Git guard selection; preserve pinned baseline and other policy',
      })),
  });
}

/** Only invocation-scoped Git values may select this exception. Persisted keys are ignored. */
export function commandGuardAllowance(root: string): boolean | undefined {
  const result = git(root, ['config', '--show-scope', '--null', '--get-all', 'stavel.allow'], true);
  if (result.status === 1) return;
  if (result.status !== 0) throw new Refused('cannot read command-scoped stavel.allow');
  const fields = result.stdout.split('\0');
  if (fields.pop() !== '' || fields.length % 2 !== 0)
    throw new Refused('invalid scoped Git configuration response');
  let value: string | undefined;
  for (let index = 0; index < fields.length; index += 2)
    if (fields[index] === 'command') value = fields[index + 1];
  if (value === undefined) return;
  if (!/^(?:true|false)$/i.test(value))
    throw new Refused('command-scoped stavel.allow must be true or false');
  return value.toLowerCase() === 'true';
}
