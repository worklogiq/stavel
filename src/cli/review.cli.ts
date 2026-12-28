import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { reviewDelivery, reviewPullRequest } from '../lifecycle/delivery-review.service.js';
import { applyCheckedClose, previewCheckedClose } from '../work/checked-close.service.js';
import type { WorkUpdateInput } from '../work/work.types.js';
import type { CliCommandContext } from './cli.types.js';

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
    ...(close ? ['input', 'approve'] : []),
  ];
  const switches = ['json', 'non-interactive', ...(close ? ['preview', 'apply'] : [])];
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
    const status = reviewPullRequest(selection);
    out(jsonText(status));
    return status.canPrepare ? 0 : status.offer ? 2 : 1;
  }
  const report = reviewDelivery(selection);
  out(jsonText(report));
  return report.state === 'passed'
    ? 0
    : report.state === 'missing' && !report.blockers.length
      ? 2
      : 1;
}
