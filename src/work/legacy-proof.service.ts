import { Refused, digest } from '../filesystem/filesystem.service.js';
import {
  prepareSourceReference,
  readSourceReference,
} from '../lifecycle/source-reference.service.js';
import type { SourceReference } from '../lifecycle/lifecycle.types.js';
import { bindWorkSources } from './source-bindings.service.js';
import { plain } from './work.schema.js';
import type { WorkItem, WorkReport, WorkChange } from './work.types.js';

/** Standalone JSON has no Markdown cells; retain the same immutable reference and seal object creation in WorkPlan. */
export function legacyProof(report: WorkReport, item: WorkItem) {
  const retained: WorkChange[] = [];
  if (item.workType !== 'defect') return retained;
  if (item.status !== 'completed') {
    delete item.closureReferences;
    return retained;
  }
  if (!plain(item.verification) || typeof item.verification.source !== 'string')
    throw new Refused('resolution lacks verification source');
  const proof = prepareSourceReference(report.target, item.verification.source, true);
  if (proof.reference.sha256 !== item.verification.sha256)
    throw new Refused('retest hash mismatch');
  bindWorkSources(report, proof.inputs);
  item.closureReferences = [proof.reference];
  for (const effect of proof.changes) {
    const content = Buffer.from(effect.content!).toString('utf8');
    if (digest(content) !== proof.reference.sha256)
      throw new Refused('retest proof requires exact UTF-8 bytes');
    retained.push({
      path: effect.path,
      content,
      beforeHash: null,
      afterHash: proof.reference.sha256,
    });
  }
  return retained;
}

export function verifyLegacyProof(report: WorkReport, item: WorkItem) {
  if (item.workType !== 'defect') return;
  for (const event of item.history ?? []) {
    if (!plain(event) || !plain(event.changes) || event.changes.status !== 'completed') continue;
    if (
      !plain(event.changes.verification) ||
      !Array.isArray(event.closureReferences) ||
      event.closureReferences.length !== 1
    )
      throw new Refused('missing historical retest reference');
    const ref = event.closureReferences[0] as SourceReference;
    if (
      ref?.sha256 !== event.changes.verification.sha256 ||
      ref.path !== event.changes.verification.source
    )
      throw new Refused('historical defect retest mismatch');
    bindWorkSources(report, readSourceReference(report.target, ref).inputs, [ref]);
  }
}
