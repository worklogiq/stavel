#!/usr/bin/env node
import { runReview } from './review.cli.js';
import { runDocs } from './docs-transport.cli.js';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { locateDistribution } from '../distribution/distribution.service.js';
import { annotateEffects, bindPlanInputs } from '../effects/effects.service.js';
import { Refused, jsonText, readJson } from '../filesystem/filesystem.service.js';
import type { AnswersDocument, MigrationPlan, Track } from '../framework.types.js';
import { discoverScope } from '../guided/scope.service.js';
import { runInitCli } from '../initialization/init.cli.js';
import { runManagedSkillsCli } from '../managed-skills/managed-skills.cli.js';
import { applyPlan } from '../migration/migration.service.js';
import { listRules } from '../rules/registry.service.js';
import { parse, readOnlyRefusal } from './arguments.cli.js';
import { runCaptureCommand } from './capture.cli.js';
import type { CliCommandContext, CliIo } from './cli.types.js';
import { runChangesCommand } from './changes.cli.js';
import { runContextCommand } from './context.cli.js';
import { ContextSelectionError } from '../inspection/engineering-context.service.js';
import { runDoctorCommand } from './doctor.cli.js';
import { runHelpCommand } from './help.cli.js';
import { runHooksCommand } from './hooks.cli.js';
import { runLintCommand } from './lint.cli.js';
import { runRepositoryCommand } from './repository.cli.js';
import { runStatusCommand } from './status.cli.js';
import { runTrackingCommand } from './tracking.cli.js';
import { runWorkspaceCommand } from './workspace.cli.js';
import { runPhilosophiesCommand } from './philosophies.cli.js';
import { PhilosophyReviewRequired } from '../philosophies/philosophy-review.service.js';

export async function runCli(
  argv: string[],
  io: CliIo = {},
  stalled: () => void = () => {},
): Promise<number> {
  const out = io.out ?? ((text: string) => process.stdout.write(text));
  const error = io.error ?? ((text: string) => process.stderr.write(text));
  try {
    if (['--version', '-v', '--v'].includes(argv[0])) {
      if (argv.length !== 1) throw new Refused('version flags must be used alone');
      out(`${locateDistribution().version}\n`);
      return 0;
    }
    if (argv[0] === 'docs') return await runDocs(argv.slice(1), io, stalled);
    if (argv[0] === 'rules' && argv[1] === 'list') {
      if (argv.length !== 2) throw new Refused('rules list takes no extra arguments');
      out(jsonText(listRules()));
      return 0;
    }
    let parsed;
    try {
      parsed = parse(argv);
    } catch (failure) {
      if (['context', 'changes'].includes(argv[0]) && failure instanceof Refused)
        throw new ContextSelectionError(failure.message);
      throw failure;
    }
    const { values, flags } = parsed;
    if (
      !flags.has('help') &&
      !flags.has('h') &&
      !['help', '--help', '-h'].includes(parsed.command)
    ) {
      const refusal = readOnlyRefusal(parsed);
      if (refusal) {
        error(flags.has('json') ? jsonText(refusal) : 'Refused: ' + refusal.message + '\n');
        return 1;
      }
    }
    if (parsed.command === 'philosophies')
      return runPhilosophiesCommand({ parsed, values, flags, out, error });
    if (parsed.command === 'init' && (flags.has('help') || flags.has('h')))
      return await runInitCli({ values, flags, out, error });
    if (parsed.command === 'skills' || parsed.command === 'update') {
      const ask =
        flags.has('json') || flags.has('non-interactive')
          ? undefined
          : (io.ask ??
            (process.stdin.isTTY
              ? async (prompt: string): Promise<string> => {
                  const terminal = createInterface({
                    input: process.stdin,
                    output: process.stderr,
                  });
                  try {
                    return await terminal.question(prompt + '\n> ');
                  } finally {
                    terminal.close();
                  }
                }
              : undefined));
      return await runManagedSkillsCli({
        command: parsed.command,
        subcommand: parsed.command === 'update' ? 'update' : parsed.subcommand,
        values,
        flags,
        out,
        error,
        ask,
      });
    }
    if (['help', '--help', '-h'].includes(parsed.command) || flags.has('help') || flags.has('h'))
      return await runHelpCommand({ values, flags, out });
    if (parsed.command === 'changes') return runChangesCommand(parsed, out);
    if (parsed.command === 'capabilities' || parsed.command === 'context')
      return runContextCommand(parsed, out);
    const required = (name: string): string => {
      const value = values[name];
      if (!value) throw new Refused(`--${name} is required`);
      return value;
    };
    const root = values.target ?? process.cwd();
    const sourceRoot = values['source-root'];
    if (
      values['configuration-home'] &&
      !['root', 'directory'].includes(values['configuration-home'])
    )
      throw new Refused('--configuration-home must be root or directory');
    if (
      parsed.command !== 'check' &&
      values.mode &&
      !['bootstrap', 'adopt', 'migrate'].includes(values.mode)
    )
      throw new Refused('--mode must be bootstrap, adopt or migrate');
    if (flags.has('apply') && flags.has('preview'))
      throw new Refused('--apply conflicts with --preview');
    const track = (values.track ?? 'existing') as Track;
    if (!['greenfield', 'existing', 'research'].includes(track))
      throw new Refused(`invalid track: ${track}`);
    if (parsed.command === 'status')
      return await runStatusCommand({ values, flags, sourceRoot, out, error });
    const answers = values.answers
      ? readJson<AnswersDocument>(path.resolve(values.answers))
      : undefined;
    const ask =
      flags.has('json') || flags.has('non-interactive')
        ? undefined
        : (io.ask ??
          (process.stdin.isTTY
            ? async (prompt: string): Promise<string> => {
                const terminal = createInterface({ input: process.stdin, output: process.stderr });
                try {
                  return await terminal.question(prompt + '\n> ');
                } finally {
                  terminal.close();
                }
              }
            : undefined));
    const authorKind =
      values['performed-by'] === 'agent' ? ('agent-assisted' as const) : ('deterministic' as const);
    if (values['performed-by'] && !['agent', 'deterministic'].includes(values['performed-by']))
      throw new Refused('--performed-by must be agent or deterministic');
    const reportProvenance = (plan: MigrationPlan): MigrationPlan => {
      const result =
        authorKind === 'agent-assisted'
          ? annotateEffects(plan, authorKind, values.instruction)
          : plan;
      for (const warning of result.execution?.warnings ?? []) error(`Warning: ${warning}\n`);
      return result;
    };
    if (parsed.command === 'init')
      return await runInitCli({
        values,
        flags,
        answers,
        out,
        error,
        ask,
        reviewRepositoryPlan: reportProvenance,
      });
    const selectedScope = async (): Promise<string | undefined> => {
      const scope = discoverScope({ target: values.target });
      if (scope.state === 'selected') return scope.root;
      if (ask) {
        const answer = await ask(
          'Select the project scope:\n' +
            scope.candidates
              .map(
                (candidate, index) =>
                  `${index + 1}. ${candidate.path} (${candidate.evidence.join(', ')})`,
              )
              .join('\n') +
            '\nEnter its number:',
        );
        const index = Number(answer.trim()) - 1;
        if (!Number.isInteger(index) || index < 0 || index >= scope.candidates.length)
          throw new Refused('scope selection must match a listed candidate');
        return scope.candidates[index].path;
      }
      out(
        jsonText({
          state: 'input-required',
          questions: [
            {
              id: 'scope',
              prompt: 'Select a project root using --target.',
              candidates: scope.candidates,
            },
          ],
        }),
      );
      return undefined;
    };
    const input = <T>(): T => readJson<T>(path.resolve(required('input')));
    let configurationInputs: Record<string, string | null> = {};
    const applyOrPreview = (plan: MigrationPlan): void => {
      const reviewed = reportProvenance(bindPlanInputs(plan, configurationInputs));
      out(
        jsonText(
          flags.has('apply') ? applyPlan(reviewed, { dryRun: flags.has('dry-run') }) : reviewed,
        ),
      );
    };
    const context: CliCommandContext = {
      issueReadHost: io.issueReadHost ?? io.issueExportHost,
      issueExportHost: io.issueExportHost,
      parsed,
      values,
      flags,
      root,
      sourceRoot,
      track,
      answers,
      ask,
      out,
      error,
      authorKind,
      required,
      selectedScope,
      input,
      reportProvenance,
      applyOrPreview,
      setConfigurationInputs: (inputs) => {
        configurationInputs = inputs;
      },
    };
    if (parsed.command === 'review') return runReview(context);
    if (parsed.command === 'lint') return await runLintCommand(context);
    if (parsed.command === 'tracking') return await runTrackingCommand(context);
    if (parsed.command === 'hooks') return await runHooksCommand(context);
    if (['idea', 'task', 'defect'].includes(parsed.command))
      return await runCaptureCommand(context);
    if (values.scope && ['init', 'bootstrap', 'adopt', 'plan', 'migrate'].includes(parsed.command))
      throw new Refused(
        '--scope selects workflow/check views; adoption writes repository ' +
          'policy and require a project --target instead',
      );
    if (parsed.command === 'doctor') return await runDoctorCommand(context);
    if (['config', 'work', 'artifacts', 'packet'].includes(parsed.command))
      return await runWorkspaceCommand(context);
    return await runRepositoryCommand(context);
  } catch (failure) {
    if (failure instanceof PhilosophyReviewRequired) {
      out(jsonText({ state: 'review-required', proposals: failure.proposals }));
      return 2;
    }
    error(`Refused: ${(failure as Error).message}\n`);
    return failure instanceof ContextSelectionError ? 2 : 1;
  }
}

// Node keeps a paused stdio write alive even after destroy(). Only the executable
// may terminate it, after child settlement, diagnostics and private spool cleanup.
let stalledPipe = false;
void runCli(process.argv.slice(2), {}, () => {
  stalledPipe = true;
}).then((code) => {
  if (stalledPipe) process.exit(1);
  process.exitCode = code;
});
