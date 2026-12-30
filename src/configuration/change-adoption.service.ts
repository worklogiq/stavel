import type { AnswersDocument } from '../framework.types.js';
import { targetRoot } from '../filesystem/filesystem.service.js';
import { ownerReceipt } from '../distribution/review-state.service.js';
import { fields, identifier, requireData } from '../distribution/release-data.service.js';
import { needs } from '../distribution/release-catalog.service.js';
import { previewConfigurationEdit } from './config-edit.service.js';
import { reviewAssessment, type ReviewSelection } from './change-review-assessment.service.js';

export interface AdoptionOptions extends ReviewSelection {
  id?: string;
  all?: boolean;
  journal?: string;
  answers?: AnswersDocument;
}

export function previewAdoption(options: AdoptionOptions) {
  fields(options, 'root sourceRoot scope intentRef id all journal answers');
  requireData(
    options.all === true
      ? options.id === undefined
      : options.all === undefined && identifier(options.id),
    'Select one change or all changes',
  );
  const { report, rows } = reviewAssessment(options);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const selected = new Set<string>();
  if (options.id) {
    requireData(byId.has(options.id), 'Unknown change');
    selected.add(options.id);
    for (const id of selected) for (const required of needs(byId.get(id)!)) selected.add(required);
  } else
    for (const row of rows)
      if (row.applicable !== 'no' && (!row.supersededBy || row.action === 'required'))
        selected.add(row.id);
  const root = targetRoot(options.root);
  const receipt = options.journal ? ownerReceipt(root, options.journal) : undefined;
  if (receipt)
    requireData(
      rows.some(
        (row) =>
          selected.has(row.id) && row.decision === 'adopt' && row.tips.includes(receipt.event),
      ),
      'Journal does not match the selected adoption',
    );
  const steps = rows
    .filter((row) => selected.has(row.id))
    .map((row) => {
      const blockers = [
        ...report.blockers,
        ...row.blockers.filter((b) => b !== 'adoption-unverified'),
      ];
      if (
        row.applicable !== 'yes' ||
        !row.available ||
        (row.supersededBy && row.action !== 'required')
      )
        blockers.push('unavailable-for-adoption');
      if (row.settled && ['decline', 'defer'].includes(row.decision))
        blockers.push('explicit-reconsideration-needed');
      if (!row.options?.length) blockers.push('information-only');
      const route =
        row.id === 'philosophy.governing'
          ? 'config.edit'
          : row.options?.find((o) => o.id === (row.reviewedOption ?? row.recommend))?.route;
      return {
        id: row.id,
        revision: row.revision,
        basis: row.basis,
        decision: row.decision,
        progress: row.progress,
        configured: row.configured,
        activation: row.activation,
        verification: row.verification,
        prerequisites: needs(row),
        route,
        options: row.options ?? [],
        blockers,
        owner: row.owner,
        cost: row.cost,
        authority: 'separate-owner-approval',
      };
    });
  let binding;
  if (options.answers) {
    const a = options.answers;
    const config = a.configuration;
    const bindings = config?.philosophies?.concepts?.bindings;
    requireData(
      options.id === 'philosophy.governing' &&
        report.coverage === 'complete' &&
        byId.get(options.id)?.applicable === 'yes' &&
        !steps.some((s) => s.blockers.length) &&
        Object.keys(a.answers).length === 0 &&
        config &&
        Object.keys(config).every((k) => ['schemaVersion', 'philosophies'].includes(k)) &&
        !config.philosophies?.packs?.length &&
        bindings?.length === 1 &&
        bindings[0].role === 'governing' &&
        bindings[0].scope === report.scope &&
        bindings[0].source?.kind === 'local',
      'Select one applicable local governing binding with a separate configuration preview',
    );
    fields(config.philosophies, 'packs concepts');
    fields(config.philosophies?.concepts, 'schemaVersion bindings');
    const preview = previewConfigurationEdit({
      root,
      scope: report.scope,
      sourceRoot: options.sourceRoot,
      intentRef: options.intentRef,
      answers: a,
    });
    binding = {
      state: preview.state,
      unresolved: preview.unresolved,
      governing: preview.after.governing,
      ...(preview.state === 'preview' ? { digest: preview.digest, effects: preview.effects } : {}),
    };
  }
  return {
    version: 1,
    scope: report.scope,
    source: report.source,
    assessment: report.assessment,
    coverage: report.coverage,
    authorized: false,
    alignment: report.alignment,
    unresolved: report.unresolved,
    receipt,
    steps,
    binding,
    next: 'Authorize each owner separately. Recheck actual evidence after each change.',
  };
}
