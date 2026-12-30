import { Refused } from '../filesystem/filesystem.service.js';
import { plain } from './work.schema.js';
import { queryWork } from './query.service.js';
import type { WorkOptions, WorkQuery } from './work.types.js';

/** Read-only reconciliation over the same scoped discovery and proof checks used by work update. */
export function reviewWork(options: WorkOptions, query: WorkQuery = {}) {
  if (!plain(query as unknown) || query.limit !== undefined || query.cursor !== undefined)
    throw new Refused('work review requires a complete unpaged query; use work list for pages');
  const page = queryWork(options, { ...query, limit: 200 });
  while (page.nextCursor) {
    const more = queryWork(options, { ...query, limit: 200, cursor: page.nextCursor });
    if (more.total !== page.total || more.coverage !== 'complete')
      throw new Refused('inventory changed during whole work review');
    page.items.push(...more.items);
    page.nextCursor = more.nextCursor;
  }
  const diagnostics = [...page.issues];
  if (query.itemId && page.total === 0) diagnostics.push('unknown work identity: ' + query.itemId);
  for (const { item, assessment, capabilityId } of page.items) {
    const key = capabilityId + ':' + item.id;
    for (const finding of assessment.findings) diagnostics.push(key + ': ' + finding);
    if (assessment.residual.length)
      diagnostics.push(key + ': outstanding criteria ' + assessment.residual.join(', '));
    if (assessment.integration.state === 'pending')
      diagnostics.push(key + ': merged-candidate verification pending');
    if (item.blockers.length) diagnostics.push(key + ': ' + item.blockers.join(', '));
  }

  return { ...page, ok: page.coverage === 'complete' && !diagnostics.length, diagnostics };
}
