import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Refused, repositoryPathVisible } from '../filesystem/filesystem.service.js';
export function inGit(root: string) {
  let ancestor = root;
  while (!fs.existsSync(path.join(ancestor, '.git'))) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor) return false;
    ancestor = parent;
  }
  return true;
}

/** Inspect only selected authority paths. The ordinary working-tree scan omits absent index entries. */
export function verifyInventory(root: string, paths: string[], markdown = false) {
  if (!paths.length) return;
  if (markdown)
    for (const name of paths)
      if (!repositoryPathVisible(name + '/item.md'))
        throw new Refused('native work discovery root is excluded: ' + name);
  if (!inGit(root)) return;
  const run = (args: string[], input?: string) => {
    const result = spawnSync('git', ['-C', root, ...args], {
      input,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 15000,
      maxBuffer: 32 * 1024 * 1024,
    });
    if (result.error || (result.status !== 0 && !(input && result.status === 1)))
      throw new Refused(
        'cannot inspect work inventory: ' + (result.error?.message ?? result.stderr.trim()),
      );
    return result.stdout.split('\0').filter(Boolean);
  };
  const ignored = run(['check-ignore', '-z', '--stdin'], paths.join('\0') + '\0');
  if (ignored.length) throw new Refused('Git-ignored work authority: ' + ignored[0]);
  for (let offset = 0; offset < paths.length; offset += 64) {
    // Inspect names only. An ignored Markdown source can still own a request or
    // a historical identity, so its absence from the visible scan cannot prove absence.
    if (markdown) {
      const hidden = run([
        '--literal-pathspecs',
        'ls-files',
        '-z',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--',
        ...paths.slice(offset, offset + 64),
      ]).find((name) => /\.md$/i.test(name) && repositoryPathVisible(name));
      if (hidden) throw new Refused('incomplete work inventory: Git-ignored Markdown: ' + hidden);
    }
    for (const row of run([
      '--literal-pathspecs',
      'ls-files',
      '-t',
      '-z',
      '--cached',
      '--deleted',
      '--',
      ...paths.slice(offset, offset + 64),
    ])) {
      if (markdown && !/\.md$/i.test(row)) continue;
      if (/^[SMRU] /.test(row))
        throw new Refused(
          'incomplete work inventory (sparse, missing tracked or unmerged): ' + row.slice(2),
        );
    }
  }
}
