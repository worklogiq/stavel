import { discoverChanges } from '../distribution/release.service.js';
import { requireData } from '../distribution/release-data.service.js';
import type { projectRelease } from '../distribution/release-projection.service.js';

export interface ReviewSelection {
  root: string;
  sourceRoot?: string;
  scope?: string;
  intentRef?: string;
}
export type ReviewRow = ReturnType<typeof projectRelease>[number];

export function reviewAssessment({ root, sourceRoot, scope, intentRef }: ReviewSelection) {
  const query = { root, sourceRoot, scope, intentRef, view: 'all' as const };
  const report = discoverChanges(query);
  requireData(
    'assessment' in report && report.assessment,
    'Cannot assess this release. Check the distribution, repository and authority.',
  );
  const rows: ReviewRow[] = [];
  let page = report;
  for (;;) {
    for (const row of page.items) {
      requireData('semantics' in row);
      rows.push(row);
    }
    if (!page.nextCursor) break;
    const next = discoverChanges({ ...query, cursor: page.nextCursor });
    requireData(
      'assessment' in next && next.assessment === report.assessment,
      'Stale change review assessment',
    );
    page = next;
  }
  requireData(rows.length === report.total && rows.length <= 4096, 'Incomplete change selection');
  return { report, rows };
}
