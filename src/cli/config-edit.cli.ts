import {
  applyConfigurationEdit,
  configurationStatus,
  previewConfigurationEdit,
  type ConfigurationEdit,
} from '../configuration/config-edit.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { parseAnswer, questionPrompt } from '../guided/question-input.service.js';
import type { Question } from '../framework.types.js';
import type { CliCommandContext } from './cli.types.js';

export async function runConfigEdit(context: CliCommandContext, root: string) {
  const { values, flags, sourceRoot, ask, out, parsed } = context;
  const edit = parsed.subcommand === 'edit';
  const names = [
    'target',
    'source-root',
    'scope',
    'track',
    'intent-ref',
    ...(edit ? ['answers', 'profile', 'approve', 'instruction', 'performed-by'] : []),
  ];
  const switches = [
    'json',
    'non-interactive',
    ...(edit ? ['preview', 'apply', 'decisions-v2', 'worklogiq-defaults'] : []),
  ];
  if (
    Object.keys(values).some((k) => !names.includes(k)) ||
    [...flags].some((k) => !switches.includes(k))
  )
    throw new Refused('Unsupported configuration selection');
  const selected = {
    root,
    sourceRoot,
    scope: values.scope,
    track: values.track ? context.track : undefined,
    intentRef: values['intent-ref'],
  };
  if (!edit) {
    out(jsonText(configurationStatus(selected)));
    return 0;
  }
  if (flags.has('apply') !== !!values.approve || (flags.has('apply') && flags.has('preview')))
    throw new Refused('Use --preview or --apply --approve DIGEST');
  const answers = context.answers ?? {
    answers: {},
    alignment: { confirmed: false, instruction: '' },
  };
  const options: ConfigurationEdit = {
    ...selected,
    answers,
    decisionsV2: flags.has('decisions-v2'),
    profile: values.profile,
    worklogiqDefaults: flags.has('worklogiq-defaults'),
    kind: context.authorKind,
    source: values.instruction,
  };
  if (context.authorKind === 'agent-assisted') {
    if (!values.instruction) throw new Refused('Agent-assisted edits require --instruction SOURCE');
    context.error(
      'Warning: Agent-assisted configuration edits may be nondeterministic. Review the exact preview and source.\n',
    );
  }
  if (flags.has('apply')) {
    if (!context.answers)
      throw new Refused('Supply the aligned --answers file and exact preview approval');
    out(jsonText(applyConfigurationEdit(options, context.required('approve'))));
    return 0;
  }
  let report = previewConfigurationEdit(options);
  if (ask && !context.answers) {
    while (report.state === 'input-required') {
      const id = report.unresolved.find((key) => key !== 'alignment');
      if (!id) {
        const recap = jsonText({
          root,
          scope: report.scope,
          answers: answers.answers,
          policy: report.afterPolicy,
          preset: report.preset,
        });
        if (
          (
            await ask(recap + '\nType align to authorize preview of these exact choices.')
          ).trim() !== 'align'
        )
          break;
        answers.alignment = { confirmed: true, instruction: 'terminal:aligned-configuration' };
      } else {
        const row = report.after.questions.find((q) => q.id === id);
        if (!row || row.applicable !== true || Object.hasOwn(answers.answers, id)) break;
        const q = row as unknown as Question;
        answers.answers[id] = parseAnswer(q, (await ask(questionPrompt(q))).trim());
      }
      report = previewConfigurationEdit(options);
    }
  }
  out(jsonText({ ...report, ...(!context.answers ? { answers } : {}) }));
  return report.state === 'input-required' ? 2 : 0;
}
