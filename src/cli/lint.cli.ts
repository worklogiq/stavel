import { spawnSync } from 'node:child_process';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { lintRepository, planLintBaseline } from '../lint/lint.service.js';
import type { CliCommandContext } from './cli.types.js';

export async function runLintCommand(context: CliCommandContext): Promise<number> {
  const { parsed, values, flags, sourceRoot, out, selectedScope, applyOrPreview } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
  if (!parsed.subcommand) {
    let changedFiles: string[] | undefined;
    if (flags.has('staged')) {
      const staged = spawnSync(
        'git',
        ['-C', selected, 'diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
        { encoding: 'utf8', windowsHide: true },
      );
      if (staged.error || staged.status !== 0)
        throw new Refused('lint --staged requires a readable Git index');
      changedFiles = staged.stdout.split('\0').filter(Boolean);
      // Rules currently inspect working bytes; refuse any unstaged delta so staged results are truthful.
      const unstaged = spawnSync('git', ['-C', selected, 'diff', '--name-only', '-z'], {
        encoding: 'utf8',
        windowsHide: true,
      });
      if (
        unstaged.error ||
        unstaged.status !== 0 ||
        unstaged.stdout.split('\0').some((name) => changedFiles!.includes(name))
      )
        throw new Refused(
          'lint --staged requires selected files to match their staged ' +
            'bytes; stage or restore their working changes',
        );
    }
    const result = await lintRepository({
      root: selected,
      sourceRoot,
      scope: values.scope,
      changedFiles,
    });
    out(jsonText(result));
    return result.ok ? 0 : 1;
  }
  if (parsed.subcommand !== 'baseline') throw new Refused('use lint or lint baseline');
  if (flags.has('staged')) throw new Refused('lint baseline requires a full repository scan');
  const plan = await planLintBaseline({
    root: selected,
    sourceRoot,
    scope: values.scope,
    alignment: { confirmed: !!values.instruction, instruction: values.instruction ?? '' },
    tighten: flags.has('tighten'),
  });
  applyOrPreview(plan);
  return 0;
}
