import {
  Refused,
  contained,
  digest,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import type { GitGuardActivation, GitProtectionPolicy } from './git-guard.types.js';

export const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export const isHash = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

const meaningful = (value: unknown): value is string => typeof value === 'string' && !!value.trim();

export const names = ['pre-commit', 'pre-push', 'stavel.git-hook.cjs'] as const;

export function gitProtectionPolicy(config: FrameworkConfig): GitProtectionPolicy {
  const raw = config.workflow?.gitProtection;
  if (raw === undefined)
    return { state: 'absent', enabled: false, protectedBranches: [], hooksPath: '.stavel-hooks' };
  if (
    !plain(raw) ||
    Object.keys(raw).some((key) => !['enabled', 'protectedBranches', 'hooksPath'].includes(key)) ||
    typeof raw.enabled !== 'boolean'
  )
    throw new Refused(
      'workflow.gitProtection needs enabled, protectedBranches and a ' +
        'contained hooksPath; unknown fields require explicit mapping',
    );
  const branches = raw.protectedBranches ?? (raw.enabled ? undefined : []);
  if (
    !Array.isArray(branches) ||
    (raw.enabled && !branches.length) ||
    branches.some(
      (name) =>
        !meaningful(name) ||
        name === '@' ||
        name.startsWith('refs/') ||
        /[\x00-\x20\x7f~^:?*\[\\]/.test(name) ||
        name.includes('..') ||
        name.includes('@{') ||
        name.includes('//') ||
        name.startsWith('/') ||
        name.endsWith('/') ||
        name.endsWith('.') ||
        name.split('/').some((part) => part.startsWith('.') || part.endsWith('.lock')),
    ) ||
    new Set(branches).size !== branches.length
  )
    throw new Refused(
      'gitProtection.protectedBranches must contain distinct exact Git ' +
        'branch identities (not patterns or refs)',
    );
  const hooksPath = relativeName(
    typeof raw.hooksPath === 'string' ? raw.hooksPath : '.stavel-hooks',
  );
  const reserved = hooksPath.toLowerCase();
  if (
    /[\x00-\x1f\x7f]/.test(hooksPath) ||
    reserved === '.git' ||
    reserved.startsWith('.git/') ||
    reserved === '.stavel/runtime' ||
    reserved.startsWith('.stavel/runtime/')
  )
    throw new Refused(
      'gitProtection.hooksPath must be a dedicated contained repository ' +
        'directory outside Git/runtime state',
    );
  return {
    state: raw.enabled ? 'enabled' : 'disabled',
    enabled: raw.enabled,
    protectedBranches: [...branches],
    hooksPath,
  };
}

export function activationId(value: GitGuardActivation): string {
  return digest(jsonText({ ...value, id: '' }));
}

export function validateGitGuardActivation(value: GitGuardActivation, rootValue?: string): void {
  if (
    !plain(value) ||
    value.schemaVersion !== 1 ||
    value.kind !== 'stavel-git-guard-activation' ||
    value.gitConfigPath !== '.git/config' ||
    !isHash(value.beforeConfigHash) ||
    !isHash(value.policyHash) ||
    !plain(value.inputs) ||
    !Array.isArray(value.assets) ||
    value.assets.length !== 4 ||
    value.id !== activationId(value)
  )
    throw new Refused('invalid or tampered Git guard activation descriptor');
  const root = targetRoot(value.root);
  if (root !== value.root || (rootValue && root !== targetRoot(rootValue)))
    throw new Refused('guard activation belongs to another repository');
  const hooksPath = gitProtectionPolicy({
    schemaVersion: 1,
    workflow: {
      gitProtection: { enabled: true, protectedBranches: ['main'], hooksPath: value.hooksPath },
    },
  }).hooksPath;
  const expected = new Set([...names, 'ownership.json'].map((name) => `${hooksPath}/${name}`));
  for (const asset of value.assets) {
    if (
      !plain(asset) ||
      !expected.delete(asset.path) ||
      !isHash(asset.sha256) ||
      typeof asset.created !== 'boolean' ||
      typeof asset.executable !== 'boolean' ||
      asset.executable !== /\/(?:pre-commit|pre-push)$/.test(asset.path)
    )
      throw new Refused('invalid guard activation asset ownership');
    contained(root, asset.path);
  }
  if (expected.size) throw new Refused('guard activation asset set is incomplete');
  for (const [name, hash] of Object.entries(value.inputs)) {
    contained(root, name);
    if (hash !== null && !isHash(hash))
      throw new Refused(`invalid guard activation read set: ${name}`);
  }
}
