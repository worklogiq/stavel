import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import {
  planExternalReferences,
  planIssueReceiptReconciliation,
  prepareIssueDraft,
} from '../issue-tracking/issue-tracking.service.js';
import {
  discoverIssueTools,
  compareIssues,
  planIssueImport,
  applyIssueImport,
} from '../issue-tracking/issue-exchange.service.js';
import type {
  IssueDiscovery,
  IssueSelection,
  IssueImport,
} from '../issue-tracking/issue-exchange.types.js';
import { runIssueExport } from './issue-export.cli.js';
import type { CliCommandContext } from './cli.types.js';

export async function runTrackingCommand(context: CliCommandContext): Promise<number> {
  const { parsed, sourceRoot, out, selectedScope, input, applyOrPreview } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
  if (
    ['export', 'reserve', 'apply', 'recover'].includes(parsed.subcommand ?? '') ||
    (parsed.subcommand === 'prepare' && (parsed.values.operation || parsed.flags.has('apply')))
  )
    return runIssueExport(context, selected);
  if (['discover', 'compare', 'import'].includes(parsed.subcommand ?? '')) {
    const { flags, values, issueReadHost: host } = context;
    const discovering = parsed.subcommand === 'discover';
    const importing = parsed.subcommand === 'import';
    const options = ['target', 'source-root', 'scope', 'input', ...(importing ? ['approve'] : [])];
    const allowed = [
      'json',
      'non-interactive',
      ...(discovering ? ['local'] : []),
      ...(importing ? ['preview', 'apply'] : []),
    ];
    if (
      Object.keys(values).some((k) => !options.includes(k)) ||
      [...flags].some((k) => !allowed.includes(k))
    )
      throw new Refused('unsupported tracking operation or selection');
    if (
      flags.has('apply') !== !!values.approve ||
      (values.approve && !/^[a-f0-9]{64}$/.test(values.approve))
    )
      throw new Refused('use --apply with --approve and the exact local import preview digest');
    const request =
      discovering && !values.input
        ? { workflow: 'task', audience: 'public' }
        : input<IssueDiscovery | IssueSelection | IssueImport>();
    if (
      !request ||
      typeof request !== 'object' ||
      Array.isArray(request) ||
      ['root', 'sourceRoot', 'scope', 'host', 'approved', 'failAfterOperations'].some((k) =>
        Object.hasOwn(request, k),
      )
    )
      throw new Refused('provide selection data only, without target or authority overrides');
    const args = { ...request, root: selected, scope: values.scope, sourceRoot };
    if (discovering) {
      out(jsonText(discoverIssueTools(args as IssueDiscovery, host)));
      return 0;
    }
    if (!importing) {
      const result = await compareIssues(args as IssueSelection, host);
      out(jsonText(result));
      return result.coverage === 'unavailable' ? 1 : 0;
    }
    const proposal = args as IssueImport;
    const result = flags.has('apply')
      ? await applyIssueImport(proposal, host, { approved: values.approve })
      : await planIssueImport(proposal, host);
    out(jsonText(result));
    return 0;
  }
  if (parsed.subcommand === 'reconcile') {
    applyOrPreview(
      planIssueReceiptReconciliation({
        ...input<Omit<Parameters<typeof planIssueReceiptReconciliation>[0], 'root'>>(),
        root: selected,
      }),
    );
    return 0;
  }
  if (parsed.subcommand === 'references') {
    applyOrPreview(
      planExternalReferences({
        ...input<Omit<Parameters<typeof planExternalReferences>[0], 'root'>>(),
        root: selected,
      }),
    );
    return 0;
  }
  if (parsed.subcommand && parsed.subcommand !== 'prepare')
    throw new Refused(
      'use tracking discover, compare, import, export, reserve, prepare, apply, recover, references or reconcile',
    );
  const result = prepareIssueDraft({
    ...input<Omit<Parameters<typeof prepareIssueDraft>[0], 'root' | 'sourceRoot'>>(),
    root: selected,
    sourceRoot,
  });
  out(jsonText(result));
  return result.state === 'input-required' ? 2 : 0;
}
