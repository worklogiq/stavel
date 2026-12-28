import { isDeepStrictEqual } from 'node:util';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { bindWorkPlanInputs } from '../work/application.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { updateWorkPlan } from '../work/update.service.js';
import { plain } from '../work/work.schema.js';
import type { WorkPlan } from '../work/work.types.js';
import { inspectLegacyReferences, projectLegacyReferences } from './legacy-inventory.service.js';
import type { InterpretationInput, LegacyInventoryOptions } from './legacy-inventory.types.js';

export function planLegacyInterpretation(
  options: LegacyInventoryOptions,
  input: InterpretationInput,
): WorkPlan {
  return interpretationPlanAt(options, input, new Date().toISOString());
}

/** Replay only a reviewed interpretation. Ordinary inventory and mapping never infer a grant. */
export function interpretationPlanAt(
  options: LegacyInventoryOptions,
  input: InterpretationInput,
  now: string,
): WorkPlan {
  if (
    !plain(input) ||
    Object.keys(input).some(
      (k) => !['at', 'carrier', 'binding', 'instruction', 'supersedes'].includes(k),
    ) ||
    !plain(input.binding) ||
    typeof input.instruction !== 'string' ||
    !input.instruction.trim() ||
    input.instruction !== input.binding.authority
  )
    throw new Refused(
      'explicit matching interpretation instruction and decision authority required',
    );
  const root = targetRoot(options.root);
  const current = inspectLegacyReferences(options);
  if (input.at !== current.digest)
    throw new Refused('stale interpretation inventory; inspect again');
  const rows = current.work.filter((row) => row.id === input.carrier);
  const row = rows[0];
  if (
    rows.length !== 1 ||
    !row ||
    row.item.status !== 'active' ||
    row.item.archive ||
    row.item.historicalReadOnly
  )
    throw new Refused('interpretation requires one active writable carrier');
  const prior = row.item.legacyInterpretation;
  const same = isDeepStrictEqual(prior, input.binding);
  if (!same && prior !== undefined) {
    if (
      !plain(prior) ||
      !prior.sha256 ||
      prior.sha256 !== input.supersedes ||
      prior.ref === input.binding.ref
    )
      throw new Refused(
        'explicit supersession requires prior digest and a distinct retained decision',
      );
    const previous = String(prior.ref).split('#')[0]!;
    if (current.inputs[previous] !== prior.sha256)
      throw new Refused('retain the earlier interpretation decision before supersession');
  } else if (input.supersedes !== undefined && !same)
    throw new Refused('no prior interpretation to supersede');
  const projected = same
    ? current
    : projectLegacyReferences(options, { carrier: row.id, binding: input.binding });
  const selected = projected.interpretations?.filter((i) => i.carrier === row.id) ?? [];
  if (
    selected.length !== 1 ||
    !selected[0]?.applied ||
    selected[0].findings.length ||
    projected.findings.some((issue) => !current.findings.includes(issue))
  )
    throw new Refused(
      'invalid, conflicting or stale interpretation: ' + projected.findings.join('; '),
    );
  const distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    scope: options.scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const work = workOptionsForConfiguration(root, resolved.config);
  const planned = updateWorkPlan(
    { ...work, now },
    {
      itemId: row.id,
      capabilityId: row.owner,
      changes: same ? {} : { legacyInterpretation: JSON.parse(jsonText(input.binding)) },
      source: input.instruction,
      reason: 'Reviewed record-scoped historical interpretation',
    },
  );
  if (
    planned.changes.length !== (same ? 0 : 1) ||
    planned.changes.some((c) => c.path !== row.sourceFile || !c.beforeHash)
  )
    throw new Refused('interpretation must update only its existing carrier');
  const preimage = fileBytes(root, row.sourceFile);
  if (!preimage || digest(preimage) !== current.inputs[row.sourceFile])
    throw new Refused('stale interpretation carrier');
  const checked = bindWorkPlanInputs(planned, current.inputs, false, true);
  const { id: _id, ...body } = checked;
  const value = {
    ...body,
    schemaVersion: 4 as const,
    interpretation: {
      options: { ...structuredClone(options), root },
      input: structuredClone(input),
      now,
      remaining: projected.findings,
      ...(same ? {} : { preimage: preimage.toString('base64') }),
    },
  };
  return { ...value, id: digest(jsonText(value)) };
}

export function verifyInterpretationResult(plan: WorkPlan) {
  const { input, options, remaining } = plan.interpretation!;
  const report = inspectLegacyReferences(options);
  const expected = new Map(plan.sources.map((s) => [s.path, s.sha256]));
  for (const change of plan.changes) expected.set(change.path, change.afterHash);
  if (Object.entries(report.inputs).some(([name, hash]) => expected.get(name) !== hash))
    throw new Refused('historical inventory changed during interpretation');
  const row = report.work.find((w) => w.id === input.carrier);
  const selected = report.interpretations?.find((i) => i.carrier === input.carrier);
  if (
    !isDeepStrictEqual(row?.item.legacyInterpretation, input.binding) ||
    !selected?.applied ||
    selected.findings.length ||
    !isDeepStrictEqual(report.findings, remaining)
  )
    throw new Refused('interpretation readback differs from preview');
}
