import {
  Refused,
  canonicalPath,
  contained,
  fileHash,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { owned } from './assets.service.js';
import { commandGuardAllowance, localGuardSetting } from './controls.service.js';
import { names } from './git-guard.schema.js';
import type { GitHookOptions, GitHookResult } from './git-guard.types.js';
import { runtimePolicy } from './policy.service.js';
import { git, gitFacts } from './repository.service.js';

export function runGitHook(options: GitHookOptions): GitHookResult {
  const root = targetRoot(options.cwd),
    facts = gitFacts(root);
  if (facts.state !== 'ordinary' && facts.state !== 'worktree')
    throw new Refused(
      `Stavel guard requires a supported ordinary Git repository; found ${facts.state}`,
    );
  const policy = runtimePolicy(root);
  if (!policy.enabled) return { ok: true };
  if (facts.state === 'worktree' && facts.effectiveHooksPath !== policy.hooksPath)
    throw new Refused(
      'linked checkout requires the selected relative hooks path from its primary repository',
    );
  const manifest = owned(root, policy.hooksPath);
  if (!manifest)
    throw new Refused(
      'guard ownership/configuration is missing; restore selected setup ' +
        'rather than bypassing the hook',
    );
  for (const name of names)
    if (fileHash(root, `${policy.hooksPath}/${name}`) !== manifest.files[name])
      throw new Refused(`guard asset missing/modified: ${name}; restore the owned installation`);
  if (
    options.runtimePath &&
    canonicalPath(options.runtimePath) !==
      canonicalPath(contained(root, `${policy.hooksPath}/stavel.git-hook.cjs`))
  )
    throw new Refused('guard runtime is outside the selected owned installation');
  if (commandGuardAllowance(root) === true)
    return {
      ok: true,
      exception: 'Explicit git -c stavel.allow=true exception for this Git invocation.',
    };
  if (facts.state === 'ordinary' && localGuardSetting(root) === 'disabled')
    return {
      ok: true,
      exception:
        'Git guards are explicitly disabled in this checkout (hooks enable --local to restore).',
    };
  for (const name of policy.protectedBranches)
    if (git(root, ['check-ref-format', `refs/heads/${name}`], true).status !== 0)
      throw new Refused(`invalid exact protected branch identity: ${name}`);
  // Case-insensitive ordinary files repositories permit MAIN to alias main.
  // Deny that ambiguity for destinations too; an offline hook cannot know the
  // remote platform. Case-sensitive files/reftable retain exact identities.
  const storageResult = git(root, ['config', '--get', 'extensions.refStorage'], true),
    ignoreCase = git(root, ['config', '--bool', '--get', 'core.ignoreCase'], true);
  if (![0, 1].includes(storageResult.status) || ![0, 1].includes(ignoreCase.status))
    throw new Refused(
      'cannot establish Git reference case behavior; refuse uncertain branch protection',
    );
  const caseAliases =
    storageResult.stdout.trim() !== 'reftable' &&
    (process.platform === 'win32' || ignoreCase.stdout.trim() === 'true');
  const protectedName = (branch: string) =>
    policy.protectedBranches.find(
      (name) => name === branch || (caseAliases && name.toLowerCase() === branch.toLowerCase()),
    );
  if (options.hook === 'pre-commit') {
    const ref = git(root, ['symbolic-ref', '--quiet', 'HEAD'], true);
    if (ref.status !== 0 || !ref.stdout.trim().startsWith('refs/heads/'))
      throw new Refused('Stavel blocked detached-HEAD commit; create/select a task branch first');
    const branch = ref.stdout.trim().slice('refs/heads/'.length);
    if (protectedName(branch))
      throw new Refused(
        'Stavel blocked commit on protected branch ' +
          branch +
          '; create/select a task branch. Do not bypass with --no-verify.',
      );
  } else if (options.hook === 'pre-push') {
    for (const line of (options.stdin ?? '').split(/\r?\n/).filter((line) => line.trim())) {
      const parts = line.trim().split(/\s+/);
      if (
        parts.length !== 4 ||
        !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(parts[1]!) ||
        !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(parts[3]!) ||
        git(root, ['check-ref-format', parts[2]!], true).status !== 0
      )
        throw new Refused('malformed pre-push ref input; refusing uncertain updates');
      const destination = parts[2]!;
      if (
        destination.startsWith('refs/heads/') &&
        protectedName(destination.slice('refs/heads/'.length))
      )
        throw new Refused(
          'Stavel blocked push updating/deleting protected destination ' +
            destination +
            ', regardless of source branch. Do not bypass with --no-verify.',
        );
    }
  } else throw new Refused('unsupported Git guard adapter');
  return { ok: true };
}
