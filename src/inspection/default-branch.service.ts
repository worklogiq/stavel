import { execFileSync } from 'node:child_process';

/** Bounded local evidence only. A checked-out task branch is never a default. */
export function discoverDefaultBranch(root: string): { branch?: string; source: string } {
  const git = (...args: string[]): string => {
    try {
      return execFileSync('git', ['-C', root, ...args], {
        encoding: 'utf8',
        timeout: 5000,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      return '';
    }
  };
  for (const remote of [
    'origin',
    ...git('remote')
      .split(/\r?\n/)
      .filter((name) => name && name !== 'origin'),
  ]) {
    const head = git('symbolic-ref', '--quiet', `refs/remotes/${remote}/HEAD`);
    const prefix = `refs/remotes/${remote}/`;
    if (head.startsWith(prefix) && git('rev-parse', '--verify', '--quiet', `${head}^{commit}`))
      return { branch: head.slice(prefix.length), source: `local ${remote}/HEAD` };
  }
  const branches = git('for-each-ref', '--format=%(refname:short)', 'refs/heads/')
    .split(/\r?\n/)
    .filter(Boolean);
  const conventional = branches.filter((name) => ['main', 'master', 'trunk'].includes(name));
  if (conventional.length === 1)
    return { branch: conventional[0], source: 'unambiguous local primary branch' };
  if (!branches.length) {
    const unborn = git('symbolic-ref', '--quiet', 'HEAD');
    if (unborn.startsWith('refs/heads/'))
      return { branch: unborn.slice('refs/heads/'.length), source: 'unborn repository HEAD' };
  }
  return {
    source:
      'default branch is inconclusive; select protectedBranches explicitly or disable local guards',
  };
}
