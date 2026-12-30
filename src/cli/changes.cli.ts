import path from 'node:path';
import { jsonText } from '../filesystem/filesystem.service.js';
import { discoverScope } from '../guided/scope.service.js';
import { ContextSelectionError } from '../configuration/context-policy.service.js';
import {
  discoverChanges,
  type ChangeOptions,
  type ChangeReport,
} from '../distribution/release.service.js';
import { releaseBytes, releaseJson } from '../distribution/release-data.service.js';
import {
  previewAdoption,
  previewChangeReview,
  applyChangeReview,
  type ChangeReviewInput,
  type ChangeReviewPreview,
} from '../configuration/change-review.service.js';
import type { AnswersDocument } from '../framework.types.js';
import type { Parsed } from './cli.types.js';

function input<T>(name: string) {
  const file = path.resolve(name),
    bytes = releaseBytes(path.dirname(file), path.basename(file));
  if (!bytes) throw new ContextSelectionError('Select a local JSON file');
  return releaseJson<T>(bytes);
}

function requestedAction({ values: v, flags, subcommand }: Parsed, out: (s: string) => void) {
  const review = subcommand === 'review';
  const allowed = review
    ? ['target', 'source-root', 'input']
    : ['target', 'source-root', 'input', 'intent-ref', 'scope', 'id', 'journal'];
  if (
    Object.keys(v).some((k) => !allowed.includes(k)) ||
    [...flags].some(
      (k) => !['preview', 'json', 'quiet', 'non-interactive', review ? 'apply' : 'all'].includes(k),
    ) ||
    (review
      ? !v.input || flags.has('preview') === flags.has('apply')
      : !flags.has('preview') || flags.has('all') === !!v.id)
  )
    throw new ContextSelectionError(
      'Use changes review --input FILE --preview|--apply or changes adopt --preview --id ID|--all',
    );
  const target = discoverScope({ target: v.target });
  if (target.state !== 'selected' || !target.root)
    throw new ContextSelectionError('Select a project with --target');
  const options = { root: target.root, sourceRoot: v['source-root'] };
  if (review) {
    const result = flags.has('apply')
      ? applyChangeReview({ ...options, preview: input<ChangeReviewPreview>(v.input) })
      : previewChangeReview({ ...options, input: input<ChangeReviewInput>(v.input) });
    out(jsonText(result));
    return 0;
  }
  const result = previewAdoption({
    ...options,
    id: v.id,
    all: flags.has('all') || undefined,
    scope: v.scope,
    intentRef: v['intent-ref'],
    journal: v.journal,
    answers: v.input ? input<AnswersDocument>(v.input) : undefined,
  });
  out(jsonText(result));
  return result.coverage === 'complete' ? 0 : 1;
}

function human(report: ChangeReport) {
  const lines = [
    'Release changes  ' + report.scope + '  ' + report.coverage,
    'Alignment  ' + report.alignment,
    ...report.unresolved.map((k) => '  Unresolved  ' + k),
    ...report.unknown.map((k) => '  Unknown  ' + k),
    ...report.blockers.map((x) => '  Blocked  ' + x),
  ];
  if ('runtime' in report) {
    lines.push(
      'Source  ' + report.source + '  ' + report.runtime + '  Catalog ' + report.catalog,
      'Installation origin  ' + (report.origin ?? 'unknown') + '  ' + report.setup,
      'Review history  ' + report.reviews + '  Local records do not establish authority.',
      'Distribution  ' + report.distribution,
      'Assessment  ' + report.assessment,
      ...report.installations.map(
        (i) => 'Skill  ' + i.host + '  ' + i.state + '  Loaded ' + i.active,
      ),
    );
    if (report.bootstrap)
      lines.push(
        'Current setup  ' + JSON.stringify(report.bootstrap),
        'Use --view all for current optional choices.',
      );
    if (report.pack) lines.push('Pack  ' + JSON.stringify(report.pack));
  }
  lines.push('Results  ' + report.items.length + ' of ' + report.total);
  for (const row of report.items) {
    if (!('title' in row)) {
      lines.push('  ' + JSON.stringify(row));
      continue;
    }
    lines.push(
      '',
      row.id + '  r' + row.revision + '  ' + row.title,
      [row.action, row.applicable, row.decision, ...row.reasons].join('  '),
      row.why,
      'Before  ' + row.before,
      'After  ' + row.after,
      'Cost  ' + row.cost,
      'Facts  ' + JSON.stringify(row.facts),
      'Basis  ' + row.basis,
      'Configured  ' +
        (row.configured ?? 'unknown') +
        '  Activation  ' +
        row.activation +
        '  Verification  ' +
        row.verification,
      ...row.blockers.map((b) => '  Blocked  ' + b),
      ...(row.options ?? []).map(
        (o) =>
          '  ' +
          o.id +
          '  ' +
          o.route +
          (o.id === row.recommend && row.recommended ? '  recommended' : ''),
      ),
      ...row.docs.map((d) => '  ' + d),
    );
  }
  if (report.nextCursor) lines.push('Continue with --cursor ' + report.nextCursor);
  lines.push('Inspection grants no change authority.');
  return (
    lines.join('\n').replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, '') + '\n'
  );
}
export function runChangesCommand(
  { values: v, flags, subcommand }: Parsed,
  out: (s: string) => void,
) {
  if (subcommand === 'review' || subcommand === 'adopt')
    return requestedAction({ command: 'changes', values: v, flags, subcommand }, out);
  if (
    Object.keys(v).some(
      (k) =>
        ![
          'input',
          'scope',
          'target',
          'source-root',
          'limit',
          'cursor',
          'intent',
          'intent-ref',
          'view',
          'id',
          'decision',
          'journal',
        ].includes(k),
    ) ||
    [...flags].some((f) => !['json', 'quiet', 'non-interactive'].includes(f)) ||
    (v.limit !== undefined && !/^[1-9]\d{0,2}$/.test(v.limit))
  )
    throw new ContextSelectionError('changes accepts only read-only selections');
  const target = discoverScope({ target: v.target });
  if (target.state !== 'selected' || !target.root)
    throw new ContextSelectionError('Select a project with --target');
  let upstream: ChangeOptions['upstream'];
  if (v.input) {
    const file = path.resolve(v.input),
      bytes = releaseBytes(path.dirname(file), path.basename(file), 1024 * 1024);
    if (!bytes) throw new ContextSelectionError('Select one local pack candidate file');
    upstream = releaseJson(bytes);
  }
  const report = discoverChanges({
    root: target.root,
    sourceRoot: v['source-root'],
    scope: v.scope,
    journal: v.journal,
    operation: subcommand as ChangeOptions['operation'],
    view: v.view as ChangeOptions['view'],
    decision: v.decision as ChangeOptions['decision'],
    id: v.id,
    cursor: v.cursor,
    limit: v.limit ? Number(v.limit) : undefined,
    intent: v.intent,
    intentRef: v['intent-ref'],
    upstream,
  });
  out(flags.has('json') ? jsonText(report) : human(report));
  return report.coverage === 'complete' ? 0 : 1;
}
