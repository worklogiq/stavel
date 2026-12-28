import { jsonText } from '../filesystem/filesystem.service.js';
import { discoverScope } from '../guided/scope.service.js';
import {
  ContextSelectionError,
  resolveEngineeringContext,
} from '../inspection/engineering-context.service.js';
import type {
  EngineeringContext,
  EngineeringContextOptions,
} from '../inspection/engineering-context.types.js';
import type { Parsed } from './cli.types.js';

const common = ['mode', 'stage', 'intent', 'intent-ref', 'proposal-ref', 'base', 'at'];

function selection({ values: v, flags }: Parsed) {
  if (v.intent && v['intent-ref']) throw new ContextSelectionError('select one intent source');
  if (v.base && !flags.has('changed')) throw new ContextSelectionError('--base requires --changed');
  if (v.track && !['greenfield', 'existing', 'research'].includes(v.track))
    throw new ContextSelectionError('invalid context track');
  return {
    mode: v.mode,
    stage: v.stage,
    intent: v.intent,
    intentRef: v['intent-ref'],
    proposalRef: v['proposal-ref'],
    track: v.track as EngineeringContextOptions['track'],
    changed: flags.has('changed'),
    base: v.base,
    packetManifest: v.input,
    at: v.at,
  };
}

export function checkContextOptions(parsed: Parsed) {
  if (
    !parsed.flags.has('changed') &&
    !parsed.flags.has('context') &&
    !common.some((k) => parsed.values[k] !== undefined)
  )
    return;
  if (
    [...parsed.flags].some(
      (k) => !['changed', 'context', 'json', 'non-interactive', 'progress'].includes(k),
    ) ||
    Object.keys(parsed.values).some(
      (k) =>
        ![
          ...common,
          'track',
          'target',
          'source-root',
          'input',
          'scope',
          'work-query',
          'framework-path',
        ].includes(k),
    )
  )
    throw new ContextSelectionError('check context requires a full, unfiltered selection');
  return selection(parsed);
}

function human(report: EngineeringContext) {
  const lines = [
    'Engineering context  ' + report.stage + '  ' + report.scope,
    'Revision  ' + report.revision,
    'Inputs  ' + report.inputsDigest,
    'Inspection  ' + report.inspectionCoverage,
    'Gate  ' + report.gate.mode + ' / ' + report.gate.result,
    'Owners  ' + (report.owners.join(', ') || 'none'),
    'Readiness  ' +
      Object.entries(report.readiness)
        .map(([key, value]) => key + '=' + value)
        .join('  '),
    'Governing  ' + report.governing.state + '  ' + (report.governing.head ?? ''),
    'Alignment  ' + report.alignment + '  ' + report.unresolved.length + ' unresolved',
    'Work  ' + report.workState + '  Associations  ' + report.associations.coverage,
    'Planning  ' +
      report.planning +
      '  Confirmation  ' +
      report.confirmation.state +
      '  Verdict  ' +
      report.verdict.state,
    'Execution authority  none from inspection',
    ...Object.entries(report.roles).map(([name, state]) => '  ' + name + '  ' + state),
    'Blockers  ' + report.blockerCount,
    ...report.blockers.map((x) => '  - ' + x),
    'Next  ' + report.nextAction,
    report.text === undefined
      ? 'Results  ' + report.rows.length + ' of ' + report.total
      : 'Source  ' + report.inputsDigest,
    ...report.rows.map(
      (row) =>
        '  ' + row.scope + '  ' + row.kind + '  ' + row.id + '  ' + JSON.stringify(row.details),
    ),
  ];
  if (report.text !== undefined) lines.push('', report.text);
  if (report.nextCursor) lines.push('Continue with --cursor ' + report.nextCursor);
  return lines.join('\n').replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '') + '\n';
}

export function runContextCommand(parsed: Parsed, out: (text: string) => void): number {
  if (parsed.command === 'capabilities') {
    const inspect = parsed.subcommand === 'inspect';
    if (
      (!inspect && parsed.subcommand !== 'list') ||
      inspect !== !!parsed.values.id ||
      [...parsed.flags].some(
        (k) => !['json', 'non-interactive', inspect ? 'explain' : 'status'].includes(k),
      ) ||
      Object.keys(parsed.values).some(
        (k) =>
          ![
            'id',
            'target',
            'scope',
            'source-root',
            'intent',
            'intent-ref',
            'cursor',
            'limit',
          ].includes(k),
      )
    )
      throw new ContextSelectionError(
        'use capabilities list --status or capabilities inspect --id ID --explain',
      );
    const { id, ...values } = parsed.values;
    const flags = new Set(parsed.flags);
    flags.delete('status');
    flags.delete('explain');
    return runContextCommand(
      { ...parsed, command: 'context', values: { ...values, ...(id ? { owner: id } : {}) }, flags },
      out,
    );
  }
  const { values: v, flags } = parsed;
  const fields = [
    ...common,
    'target',
    'scope',
    'source-root',
    'input',
    'track',
    'owner',
    'concept',
    'text',
    'limit',
    'cursor',
  ];
  if (
    Object.keys(v).some((k) => !fields.includes(k)) ||
    [...flags].some(
      (k) => !['json', 'non-interactive', 'changed', 'dry-run', 'preview'].includes(k),
    )
  )
    throw new ContextSelectionError('context accepts only read-only selections');
  if (v.limit !== undefined && !/^[1-9]\d{0,2}$/.test(v.limit))
    throw new ContextSelectionError('invalid context page size');
  const target = discoverScope({ target: v.target });
  if (target.state !== 'selected' || !target.root)
    throw new ContextSelectionError('select a project with --target');
  const report = resolveEngineeringContext({
    ...selection(parsed),
    root: target.root,
    scope: v.scope,
    sourceRoot: v['source-root'],
    owner: v.owner,
    concept: v.concept,
    text: v.text,
    cursor: v.cursor,
    limit: v.limit ? Number(v.limit) : undefined,
  });
  out(flags.has('json') ? jsonText(report) : human(report));
  return report.inspectionCoverage === 'unavailable' ? 1 : 0;
}
