import { applyPlan } from '../migration/migration.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { requireKeys } from './association-identity.service.js';
import { inspectAssociations } from './association-projection.service.js';
import { matchIssues } from './issue-match.service.js';
import { prepareImport } from './issue-import.service.js';
import { checkedImport } from './issue-import-lock.service.js';
import { authorizeRead } from './issue-host.service.js';
import { selectKeys } from './issue-read.service.js';
import type {
  IssueReadHost,
  IssueSelection,
  IssueComparison,
  IssueImport,
  IssueImportControl,
} from './issue-exchange.types.js';

export { discoverIssueTools } from './issue-host.service.js';

export async function compareIssues(
  options: IssueSelection,
  host?: IssueReadHost,
): Promise<IssueComparison> {
  return (await matchIssues(structuredClone(options), host)).comparison;
}

function recent(stamp: string) {
  if (
    typeof stamp !== 'string' ||
    !Number.isFinite(Date.parse(stamp)) ||
    new Date(stamp).toISOString() !== stamp ||
    Date.parse(stamp) > Date.now() ||
    Date.now() - Date.parse(stamp) > 900000
  )
    throw new Refused('issue review absent or expired; compare and preview again');
}

async function prepare(input: IssueImport, host?: IssueReadHost) {
  requireKeys(input, [...selectKeys, 'at', 'source', 'disclosure', 'decisions', 'reviewedAt']);
  const {
    at,
    source,
    disclosure,
    decisions,
    reviewedAt = new Date().toISOString(),
    ...query
  } = input;
  recent(reviewedAt);
  const scan = await matchIssues(query, host);
  const { preview, plan } = prepareImport(input, scan, reviewedAt);
  return { preview, plan, scan, query };
}

export async function planIssueImport(options: IssueImport, host?: IssueReadHost) {
  const { preview } = await prepare(structuredClone(options), host);
  return preview;
}

export async function applyIssueImport(
  options: IssueImport,
  host: IssueReadHost | undefined,
  controls: IssueImportControl,
) {
  const input = structuredClone(options);
  requireKeys(controls, ['approved', 'failAfterOperations']);
  recent(input.reviewedAt!);
  if (typeof controls.approved !== 'string' || !/^[a-f0-9]{64}$/.test(controls.approved))
    throw new Refused('exact reviewed issue import approval required');
  const { preview, plan, scan, query } = await prepare(input, host);
  if (preview.digest !== controls.approved)
    throw new Refused('digest differs from reviewed issue import');
  if (scan.source.route)
    authorizeRead(
      host!,
      query,
      scan.source.selected.dest!,
      scan.source.route,
      'local.import',
      preview.digest,
    );
  const verify = () => {
    recent(preview.reviewedAt);
    const { root, sourceRoot, scope } = input;
    if (inspectAssociations({ root, sourceRoot, scope }).digest !== scan.local.report.digest)
      throw new Refused('local association evidence changed before import');
  };
  const application = checkedImport(plan, verify, () =>
    applyPlan(plan, { failAfterOperations: controls.failAfterOperations }),
  );
  return { ...preview, application };
}
