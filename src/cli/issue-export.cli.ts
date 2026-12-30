import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import {
  previewIssueExport,
  reserveIssueExport,
  prepareIssueExport,
  applyIssueExport,
  recoverIssueExport,
} from '../issue-tracking/issue-export.service.js';
import type {
  IssueExportSelection,
  IssueExportBatch,
  IssueExportOperation,
} from '../issue-tracking/issue-export.types.js';
import type { CliCommandContext } from './cli.types.js';

export async function runIssueExport(
  context: Pick<
    CliCommandContext,
    'parsed' | 'values' | 'flags' | 'input' | 'out' | 'issueExportHost' | 'sourceRoot'
  >,
  root: string,
) {
  const { values, flags, input, out, issueExportHost: host, sourceRoot } = context;
  const action = context.parsed.subcommand;
  const apply = flags.has('apply');
  const approval = values.approve;
  const id = values.operation;
  const address = { root, scope: values.scope, sourceRoot };
  if (
    [...flags].some((k) => !['apply', 'preview', 'json', 'non-interactive'].includes(k)) ||
    Object.keys(values).some(
      (k) => !['operation', 'input', 'target', 'source-root', 'scope', 'approve'].includes(k),
    ) ||
    (id && !['prepare', 'recover'].includes(action!)) ||
    (action === 'recover' && !id) ||
    (action === 'prepare' && id && values.input) ||
    (action === 'export' && apply) ||
    (action !== 'export' && action !== 'recover' && !apply)
  )
    throw new Refused(
      'Select an explicit tracking operation with a supported preview or apply mode',
    );
  const needsApproval = apply && action !== 'prepare';
  if (needsApproval !== !!approval || (approval && !/^[a-f0-9]{64}$/.test(approval)))
    throw new Refused(
      'Supply --approve DIGEST only for reviewed reservation, submission or recovery',
    );
  const payload = id && !values.input ? {} : input<Record<string, unknown>>();
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    [
      'root',
      'scope',
      'sourceRoot',
      'operation',
      'approved',
      'host',
      'ledger',
      'grant',
      'writer',
      'control',
    ].some((k) => Object.hasOwn(payload, k))
  )
    throw new Refused('Supply only selection or recovery evidence in the input file');
  const request = { ...payload, ...address };
  const control = { approved: approval };
  let result;
  switch (action) {
    case 'export':
      result = await previewIssueExport(request as IssueExportSelection, host);
      break;
    case 'reserve':
      result = await reserveIssueExport(request as IssueExportSelection, host, control);
      break;
    case 'prepare':
      result = await prepareIssueExport(
        id ? { ...address, operation: id } : (request as IssueExportBatch),
        host,
      );
      break;
    case 'apply':
      result = await applyIssueExport(request as IssueExportBatch, host, control);
      break;
    case 'recover':
      result = await recoverIssueExport(
        { ...request, operation: id } as IssueExportOperation,
        host,
        apply ? control : undefined,
      );
      break;
    default:
      throw new Refused('Unknown exchange operation');
  }
  out(jsonText(result));
  return ['disabled', 'unavailable', 'blocked', 'partial', 'pending', 'confirmed'].includes(
    result.state,
  )
    ? 1
    : 0;
}
