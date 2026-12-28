import { completionBasis } from './completion.service.js';
import path from 'node:path';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { ownerReference } from './references.service.js';
import { bindWorkSources } from './source-bindings.service.js';
import { plain, text } from './work.schema.js';
import type { WorkItem, WorkReport } from './work.types.js';

/** Only an actual packet may substitute its existing checked acceptance and closure for standalone criteria. */
export function requireTaskIntent(
  root: string,
  sourceFile: string,
  prior: WorkItem | undefined,
  item: WorkItem,
  report?: WorkReport,
) {
  if (item.workType !== 'task') return;
  const fresh = !prior || prior.workType !== 'task';
  const closing =
    (item.status ?? item.coordinationStatus) === 'completed' &&
    (prior?.status ?? prior?.coordinationStatus) !== 'completed';
  if (!fresh && !closing) return;
  if (fresh && closing)
    throw new Refused('new work cannot be created completed; use verified closure');
  const byRequest = closing && completionBasis(item) === 'user-directed';
  const acceptance = item.acceptance;
  if (item.packetFile || item.tracker) {
    const native =
      typeof item.packetFile === 'string' &&
      item.recordType === 'initiative' &&
      sourceFile.toLowerCase().endsWith('.md');
    const macro =
      typeof item.tracker === 'string' ? ownerReference(root, sourceFile, item.tracker) : undefined;
    const manifest = native
      ? String(item.packetFile)
      : macro
        ? path.posix.dirname(macro) + '/packet.manifest.json'
        : undefined;
    if (manifest && fileBytes(root, manifest)) {
      const packet = readExecutionPacket(root, manifest);
      if (!packet.states.length || (!native && packet.manifest.macro !== macro))
        throw new Refused('TASK requires its actual packet criteria');
      if (closing && !byRequest && !packet.closed)
        throw new Refused('TASK coordination requires checked packet closure');
      if (report) bindWorkSources(report, packet.inputs, packet.sourceReferences);
      if (acceptance === undefined && !item.capture) return;
    }
  }
  if (byRequest && (acceptance === undefined || (Array.isArray(acceptance) && !acceptance.length)))
    return;
  if (
    !Array.isArray(acceptance) ||
    !acceptance.length ||
    acceptance.some((a) => typeof a !== 'string' || !a.trim()) ||
    new Set(acceptance).size !== acceptance.length
  )
    throw new Refused(
      'standalone TASK requires explicit acceptance criteria; align legacy intent before closure',
    );
  if (fresh) {
    text(item.outcome, 'TASK outcome');
    text(plain(item.capture) ? item.capture.source : item.source, 'TASK source');
  }
}
