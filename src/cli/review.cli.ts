import { readFileSync } from 'node:fs';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { reviewDelivery, reviewPullRequest } from '../lifecycle/delivery-review.service.js';
import { applyCheckedClose, previewCheckedClose } from '../work/checked-close.service.js';
import type { WorkUpdateInput } from '../work/work.types.js';
import type { CliCommandContext } from './cli.types.js';

// Session input stays outside the candidate. Reject duplicate JSON members so
// a second verdict cannot silently replace the first one during parsing.
function assessment(file: string): NonNullable<Parameters<typeof reviewPullRequest>[0]['local']> {
  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(
      readFileSync(file === '-' ? 0 : file),
    );
    const value = JSON.parse(raw);
    const keys = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      keys(raw) === keys(JSON.stringify(value))
    )
      return value;
  } catch {
    // Keep malformed or sensitive input out of diagnostics.
  }
  throw new Refused('Supply unambiguous review JSON via --input FILE or --input -');
}

export function runReview(context: CliCommandContext) {
  const {
    parsed: { subcommand },
    flags,
    values,
    out,
    root,
    sourceRoot,
    required,
    input,
  } = context;
  const close = subcommand === 'close';
  const names = [
    'target',
    'source-root',
    'base',
    'scope',
    'intent-ref',
    'proposal-ref',
    ...(close ? ['input', 'approve'] : subcommand === 'pr' ? ['input'] : []),
  ];
  const switches = [
    'json',
    'non-interactive',
    ...(close ? ['preview', 'apply'] : subcommand === 'pr' ? ['requested'] : []),
  ];
  if (
    !subcommand ||
    !['status', 'pr', 'close'].includes(subcommand) ||
    Object.keys(values).some((k) => !names.includes(k)) ||
    [...flags].some((k) => !switches.includes(k))
  )
    throw new Refused('Use review status, pr or close with a local --base');
  const selection = {
    root,
    sourceRoot,
    base: required('base'),
    scope: values.scope,
    intentRef: values['intent-ref'],
    proposalRef: values['proposal-ref'],
  };
  if (close) {
    if (flags.has('apply') !== !!values.approve || (flags.has('apply') && flags.has('preview')))
      throw new Refused('Use --preview or --apply --approve DIGEST');
    required('input');
    if (flags.has('apply')) {
      const frozen = input<ReturnType<typeof previewCheckedClose>>();
      out(jsonText(applyCheckedClose(selection, frozen.plan, required('approve'))));
    } else {
      const request = input<{ work?: { now?: string }; update: WorkUpdateInput }>();
      if (!request || Object.keys(request).some((k) => !['work', 'update'].includes(k)))
        throw new Refused('Supply an isolated CLOSE update');
      out(jsonText(previewCheckedClose(selection, request.work ?? {}, request.update)));
    }
    return 0;
  }
  if (subcommand === 'pr') {
    const status = reviewPullRequest({
      ...selection,
      requested: flags.has('requested'),
      ...(values.input ? { local: assessment(values.input) } : {}),
    });
    out(jsonText(status));
    return status.canPrepare
      ? 0
      : status.offer || (status.state === 'missing' && !status.mandatory && !status.blockers.length)
        ? 2
        : 1;
  }
  const report = reviewDelivery(selection);
  out(jsonText(report));
  return report.state === 'passed'
    ? 0
    : report.state === 'missing' && !report.blockers.length
      ? 2
      : 1;
}
