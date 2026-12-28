import path from 'node:path';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import { Refused, readJson, targetRoot } from '../filesystem/filesystem.service.js';
import type { ManagedSkillHost } from '../managed-skills/managed-skills.types.js';
import type { InitCliRequest } from './init-cli.types.js';
import type { InitOrchestrationPlan } from './init-orchestration.types.js';

export function selectedHosts(text: string): ManagedSkillHost[] {
  const hosts = text.split(',').map((value) => value.trim());
  if (
    !hosts.length ||
    hosts.some((host) => !['codex', 'claude-code'].includes(host)) ||
    new Set(hosts).size !== hosts.length
  )
    throw new Refused(
      '--agent must select codex and/or claude-code once each, separated by commas',
    );
  return hosts as ManagedSkillHost[];
}

export function retainedPlan(filename: string): InitOrchestrationPlan {
  const document = readJson<
    InitOrchestrationPlan | { root?: string; plan?: InitOrchestrationPlan }
  >(path.resolve(filename));
  const plan =
    document && 'kind' in document && document.kind === 'stavel-init-plan'
      ? document
      : document && 'plan' in document
        ? document.plan
        : undefined;
  if (!plan || plan.kind !== 'stavel-init-plan')
    throw new Refused(
      'init --plan requires the complete compound init envelope; an ' +
        'inner repository or managed skill plan is insufficient',
    );
  if (document.root && document.root !== plan.root)
    throw new Refused('retained init document root conflicts with its sealed envelope');
  return plan;
}

export function validateRetainedSelection(
  plan: InitOrchestrationPlan,
  request: InitCliRequest,
): void {
  const { values, flags } = request;
  for (const name of [
    'answers',
    'name',
    'track',
    'mode',
    'framework-path',
    'configuration-home',
    'instruction',
    'with',
    'profile',
  ])
    if (values[name])
      throw new Refused(
        `init --plan already binds preparation choices; --${name} requires a new preview`,
      );
  for (const flag of ['reset-session', 'upgrade-baseline', 'save-selection', 'worklogiq-defaults'])
    if (flags.has(flag))
      throw new Refused(
        `init --plan already binds preparation choices; --${flag} requires a new preview`,
      );
  if (values.target && targetRoot(values.target) !== plan.root)
    throw new Refused('--target conflicts with the compound init plan');
  if (
    values['source-root'] &&
    assembleManagedSkillExport({ sourceRoot: values['source-root'] }).root !== plan.sourceRoot
  )
    throw new Refused('--source-root conflicts with the compound init plan');
  if (values['skill-scope'] && values['skill-scope'] !== plan.skills.request.scope)
    throw new Refused('--skill-scope conflicts with the compound init plan');
  if (
    values['user-home'] &&
    (plan.skills.request.scope !== 'user' || targetRoot(values['user-home']) !== plan.skills.root)
  )
    throw new Refused('--user-home conflicts with the compound init plan');
  if (
    values.agent &&
    selectedHosts(values.agent).sort().join(',') !== [...plan.skills.request.hosts].sort().join(',')
  )
    throw new Refused('--agent conflicts with the compound init plan');
}
