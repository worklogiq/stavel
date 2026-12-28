import { spawnSync } from 'node:child_process';
import { inGit } from './inventory.service.js';
import path from 'node:path';
import { Refused, fileHash, repositoryPathVisible } from '../filesystem/filesystem.service.js';

/** A native archive must remain visible to the same reader used by request-ID retries. */
export function archiveDiscoveryInputs(
  root: string,
  destinations: string[],
  context: 'archive' | 'work' = 'archive',
): Record<string, string | null> {
  const inputs: Record<string, string | null> = {};
  const git = inGit(root);
  for (const name of destinations) {
    if (
      context === 'work' &&
      (/^(?:\.git|\.stavel)\//.test(name) ||
        (name.startsWith('.stavel-config/') && !name.endsWith('.json')))
    )
      throw new Refused(
        'work destination conflicts with repository/configuration authority: ' + name,
      );
    if (
      !repositoryPathVisible(name) &&
      !(context === 'work' && name.startsWith('.stavel-config/') && name.endsWith('.json'))
    )
      throw new Refused(
        `${context} destination is excluded from repository discovery: ${name}; select a visible ${context} root`,
      );
    let directory = path.posix.dirname(name);
    while (directory !== '.') {
      const ignore = `${directory}/.gitignore`;
      inputs[ignore] = fileHash(root, ignore);
      directory = path.posix.dirname(directory);
    }
    inputs['.gitignore'] = fileHash(root, '.gitignore');
    if (!git) continue;
    const ignored = spawnSync(
      'git',
      ['-C', root, 'check-ignore', '--no-index', '--quiet', '--', name],
      { encoding: 'utf8', timeout: 5000, windowsHide: true },
    );
    if (ignored.status === 0)
      throw new Refused(
        `${context} destination is Git-ignored: ${name}; align the selected ignore rules before moving work`,
      );
    if (ignored.error && (ignored.error as NodeJS.ErrnoException).code !== 'ENOENT')
      throw new Refused(`cannot check archive discovery: ${ignored.error.message}`);
    if (ignored.status !== null && ![1, 128].includes(ignored.status))
      throw new Refused(`cannot check archive discovery: ${ignored.stderr.trim()}`);
    if (ignored.status === 128 && !/not a git repository/i.test(ignored.stderr))
      throw new Refused(`cannot check archive discovery: ${ignored.stderr.trim()}`);
  }
  return inputs;
}
