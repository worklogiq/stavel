import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import {
  planExternalReferences,
  planIssueReceiptReconciliation,
  prepareIssueDraft,
} from '../issue-tracking/issue-tracking.service.js';
import type { CliCommandContext } from './cli.types.js';

export async function runTrackingCommand(context: CliCommandContext): Promise<number> {
  const { parsed, sourceRoot, out, selectedScope, input, applyOrPreview } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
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
    throw new Refused('use tracking prepare, tracking references or tracking reconcile');
  const result = prepareIssueDraft({
    ...input<Omit<Parameters<typeof prepareIssueDraft>[0], 'root' | 'sourceRoot'>>(),
    root: selected,
    sourceRoot,
  });
  out(jsonText(result));
  return result.state === 'input-required' ? 2 : 0;
}
