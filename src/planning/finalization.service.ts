import { Refused, digest, fileBytes, fileHash } from '../filesystem/filesystem.service.js';
import type { MigrationPlan, PlanOperation } from '../framework.types.js';
import { planDigest } from './plan-digest.service.js';
import type { PlanningContext } from './planning.types.js';

export function finalizePlan(context: PlanningContext, profileVersion: string): MigrationPlan {
  const {
    desired,
    origins,
    root,
    mode,
    reasons,
    inputs,
    configurationHome,
    resolved,
    distribution,
    track,
    options,
    decisions,
  } = context;
  const operations: PlanOperation[] = [];
  for (const [name, record] of Object.entries(context.retiredAssets ?? {})) {
    if (record.retained || desired.has(name)) continue;
    if (fileHash(root, name) !== record.sha256)
      throw new Refused(`retired asset changed before planning: ${name}`);
    operations.push({
      id: `op-${operations.length + 1}`,
      kind: 'delete',
      path: name,
      beforeHash: record.sha256,
      afterHash: null,
      reason:
        'Explicit lean migration retires exact unchanged framework-owned bytes; customized files are retained.',
    });
  }
  for (const [name, content] of desired) {
    const from = origins[name];
    const previous = fileBytes(root, name);
    if (!from && previous?.equals(content)) continue;
    if (mode !== 'migrate' && previous && !previous.equals(content))
      throw new Refused(`no files written; differing destination requires review: ${name}`);
    const before = from ? fileHash(root, from) : previous ? digest(previous) : null;
    const kind = from && from !== name ? 'move' : previous ? 'update' : 'create';
    operations.push({
      id: `op-${operations.length + 1}`,
      kind,
      path: name,
      ...(from ? { from } : {}),
      beforeHash: before,
      afterHash: digest(content),
      content: content.toString('base64'),
      encoding: 'base64',
      reason: reasons.get(name) ?? 'selected framework adoption',
    });
    if (!(name in inputs)) inputs[name] = previous ? digest(previous) : null;
  }
  if (configurationHome === 'directory' && resolved.kind === 'legacy-root')
    operations.push({
      id: `op-${operations.length + 1}`,
      kind: 'delete',
      path: 'stavel.config.json',
      beforeHash: inputs['stavel.config.json'],
      afterHash: null,
      reason: 'explicit migration retires the legacy configuration authority',
    });

  const plan: MigrationPlan = {
    product: 'stavel',
    schemaVersion: 2,
    id: '',
    root,
    frameworkVersion: distribution.version,
    profileVersion,
    mode,
    track,
    projectName: options.name,
    alignment: options.answers.alignment,
    decisions,
    inputs,
    operations,
    diagnostics: [],
    createdAt: new Date().toISOString(),
  };
  plan.id = planDigest(plan);
  return plan;
}
