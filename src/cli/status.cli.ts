import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { discoverScope } from '../guided/scope.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import { summarizeWork } from '../work/summary.service.js';
import type { CliCommandContext } from './cli.types.js';
import { releaseHint } from '../distribution/release-hint.service.js';
import { humanStatus } from './rendering.cli.js';

export async function runStatusCommand(
  context: Pick<CliCommandContext, 'values' | 'flags' | 'sourceRoot' | 'out' | 'error'>,
): Promise<number> {
  const { values, flags, sourceRoot, out } = context;
  for (const flag of flags)
    if (!['quiet', 'json', 'non-interactive', 'preview', 'dry-run'].includes(flag))
      throw new Refused(`status is read-only; --${flag} is not supported`);
  for (const name of Object.keys(values))
    if (!['target', 'source-root', 'scope', 'registry'].includes(name))
      throw new Refused(`status does not support --${name}`);
  const scope = discoverScope({ target: values.target });
  if (scope.state === 'ambiguous') {
    const result = {
      state: 'input-required',
      questions: [
        {
          id: 'scope',
          prompt: 'Select a project root using --target.',
          candidates: scope.candidates,
        },
      ],
    };
    out(
      flags.has('json')
        ? jsonText(result)
        : 'Project scope is ambiguous. Use --target to select a repository:\n' +
            scope.candidates.map((candidate) => `  ${candidate.path}`).join('\n') +
            '\n',
    );
    return 2;
  }
  const distribution = locateDistribution(sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root: scope.root!,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: values.scope,
  });
  const report = readWork({
    ...workOptionsForConfiguration(scope.root!, resolution.config),
    ...(values.registry ? { registryFile: values.registry } : {}),
  });
  const summary =
    report.state === 'missing' || report.state === 'invalid' ? undefined : summarizeWork(report);
  out(
    flags.has('json')
      ? jsonText({
          ...report,
          ...(summary ? { summary } : {}),
          ...(values.scope ? { scope: values.scope } : {}),
          configurationSources: Object.entries(resolution.inputs).map(([path, sha256]) => ({
            path,
            sha256,
          })),
        })
      : humanStatus(report, summary),
  );
  if (summary && !flags.has('json')) {
    const hint = releaseHint(scope.root!, { distribution, resolution, scope: values.scope, flags });
    if (hint) context.error(hint);
  }
  return summary ? 0 : 1;
}
