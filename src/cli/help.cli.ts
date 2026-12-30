import { jsonText } from '../filesystem/filesystem.service.js';
import { discoverScope } from '../guided/scope.service.js';
import { effectiveHelp } from '../help/help.service.js';
import type { CliCommandContext } from './cli.types.js';
import { help } from './help.defaults.js';

export async function runHelpCommand(
  context: Pick<CliCommandContext, 'values' | 'flags' | 'out'>,
): Promise<number> {
  const { values, flags, out } = context;
  if (flags.has('json') || values.target || values.scope) {
    const context =
      values.target || values.scope ? discoverScope({ target: values.target }) : undefined;
    if (context?.state === 'ambiguous') {
      out(
        jsonText({
          state: 'input-required',
          questions: [
            {
              id: 'scope',
              prompt: 'Select a repository boundary with --target for contextual help.',
              candidates: context.candidates,
            },
          ],
        }),
      );
      return 2;
    }
    const records = effectiveHelp({
      root: context?.root,
      sourceRoot: values['source-root'],
      contextual: Boolean(context),
      scope: values.scope,
    });
    if (flags.has('json')) out(jsonText(records));
    else
      out(
        help +
          '\nEffective repository capabilities:\n' +
          [...records.commands, ...records.modes]
            .map(
              (item) =>
                '  ' +
                item.name.padEnd(14) +
                ' ' +
                item.summary +
                (item.availability === 'unavailable' ? ` [unavailable: ${item.reason}]` : ''),
            )
            .join('\n') +
          '\nUse help --json for the full catalog and configuration provenance.\n',
      );
  } else {
    const records = effectiveHelp({ sourceRoot: values['source-root'] });
    const start = help.indexOf('Agent workflows (');
    const end = help.indexOf('External stories remain');
    const modes =
      'Agent workflows (through the skill; these are not CLI execution subcommands):\n' +
      records.modes
        .map(
          (mode) =>
            '  ' +
            mode.name.padEnd(12) +
            ' ' +
            mode.summary +
            (mode.availability === 'unavailable' ? ` [unavailable: ${mode.reason}]` : ''),
        )
        .join('\n') +
      '\n';
    out(
      help.slice(0, start) +
        modes +
        help.slice(end) +
        '\nCommand summaries (shared capability records):\n' +
        records.commands
          .map(
            (command) =>
              '  ' +
              command.name.padEnd(14) +
              ' ' +
              command.summary +
              (command.availability === 'unavailable' ? ` [unavailable: ${command.reason}]` : ''),
          )
          .join('\n') +
        '\n',
    );
  }
  return 0;
}
