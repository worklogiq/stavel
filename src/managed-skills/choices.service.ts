import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  fileBytes,
  jsonText,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { choicesPath } from './managed-skills.defaults.js';
import {
  anchor,
  assertExactCase,
  destination,
  destinations,
  parse,
  selectedHosts,
  validateChoices,
} from './managed-skills.schema.js';
import type {
  ManagedSkillChoices,
  ManagedSkillHost,
  ManagedSkillsOptions,
  PlanManagedSkillChoicesOptions,
  ReadManagedSkillChoicesOptions,
} from './managed-skills.types.js';

/** Read-only. Calling this does not create a configuration home. */
export function readManagedSkillChoices(
  options: ReadManagedSkillChoicesOptions = {},
): ManagedSkillChoices | null {
  const { root, scope } = anchor(options);
  assertExactCase(root, choicesPath);
  const bytes = fileBytes(root, choicesPath);
  return bytes === null ? null : validateChoices(parse(bytes, 'managed skill choices'), scope);
}

export function resolve(options: ManagedSkillsOptions) {
  const { root, scope } = anchor(options);
  const choices = readManagedSkillChoices({ root, scope });
  const selection = options.hosts === undefined ? choices?.hosts : selectedHosts(options.hosts);
  const chosen = selection ?? [];
  const custom = { ...choices?.destinations, ...options.destinations };
  destinations(custom);
  const names: Partial<Record<ManagedSkillHost, string>> = {};
  for (const host of chosen) names[host] = destination(root, host, custom[host]);
  validateDestinations(Object.values(names));
  return {
    root,
    scope,
    choices,
    chosen,
    names,
    inputRequired: selection === undefined || chosen.length === 0,
  };
}

/** Explicit choices-only operation, still using the checked plan/journal boundary. */
export function planManagedSkillChoices(options: PlanManagedSkillChoicesOptions): MigrationPlan {
  const selected = resolve(options);
  if (options.hosts === undefined)
    throw new Refused('saving managed skill choices requires explicit hosts');
  if (!selected.chosen.length) throw new Refused('select at least one managed skill host');
  const choices: ManagedSkillChoices = {
    product: 'stavel',
    schemaVersion: 1,
    scope: selected.scope,
    hosts: selected.chosen,
    destinations: selected.names,
  };
  return mutationPlan({
    root: selected.root,
    alignment: options.alignment,
    changes: [
      {
        path: choicesPath,
        content: jsonText(choices),
        reason: 'save explicitly selected managed skill choices',
      },
    ],
  });
}
