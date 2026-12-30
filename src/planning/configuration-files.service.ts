import { ownConfigurationValue } from '../configuration/configuration-schema.service.js';
import {
  directoryConfigurationFiles,
  extendedDecision,
  rootConfigurationFile,
} from '../configuration/configuration-serialization.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { styleCases } from './configuration.mapper.js';
import type { PlanningContext } from './planning.types.js';

export function planConfigurationFiles(context: PlanningContext): void {
  const {
    configurationHome,
    config,
    options,
    decisions,
    persistedDecisions,
    normalizedAnswers,
    resolved,
    desired,
    reasons,
  } = context;
  if (configurationHome === 'directory') {
    const naming = config.documentation?.naming;
    const namingStyle =
      naming?.shape === 'typed'
        ? 'typed'
        : Object.entries(styleCases).find(([, value]) => value === naming?.identifierCase)?.[0];
    const effectiveDefaults: Record<string, unknown> = {
      'documentation.naming.style': namingStyle,
      'documentation.naming.identifierCase': naming?.identifierCase,
      'documentation.naming.generatedIdentifierCase': naming?.generatedIdentifierCase,
      'source.naming.identifierCase': (config.source?.naming as Record<string, unknown> | undefined)
        ?.identifierCase,
      'source.languages': config.source?.languages,
      'source.scopes': config.source?.scopes,
    };
    if (options.upgradeBaseline) {
      for (const [id, value] of Object.entries(effectiveDefaults))
        if (
          Object.hasOwn(decisions, id) &&
          value !== undefined &&
          !Object.hasOwn(options.answers.answers, id) &&
          (!persistedDecisions.has(id) || persistedDecisions.get(id)!.origin === 'profile-default')
        )
          decisions[id] = value;
      config.source = {
        ...config.source,
        decisions: Object.fromEntries(
          Object.entries(decisions).filter(([id]) => id.startsWith('source.')),
        ),
      };
    }
    const records = Object.entries(decisions).map(([id, value]) => {
      const prior = persistedDecisions.get(id);
      const property = id.startsWith('configuration.')
        ? ownConfigurationValue(normalizedAnswers.configuration, id.slice('configuration.'.length))
        : { present: false };
      const explicit = Object.hasOwn(options.answers.answers, id) || property.present;
      // This v1 writer cannot re-issue evidence attached by a newer decision owner.
      if (prior && extendedDecision(prior)) {
        if (
          explicit ||
          prior.status !== 'accepted' ||
          jsonText(prior.value) !== jsonText(value) ||
          (options.upgradeBaseline && prior.origin === 'profile-default')
        )
          throw new Refused('Use a compatible writer to revise decision metadata for ' + id);
        return prior;
      }
      return {
        id,
        value,
        scope: 'repository',
        source:
          explicit ||
          (prior && jsonText(prior.value) !== jsonText(value)) ||
          (options.upgradeBaseline && prior?.origin === 'profile-default')
            ? normalizedAnswers.alignment.instruction
            : (prior?.source ?? normalizedAnswers.alignment.instruction),
        status: 'accepted' as const,
        origin: explicit
          ? 'explicit-answer'
          : (prior?.origin ?? (prior ? 'accepted-policy' : 'profile-default')),
        ...(property.present ? { declared: structuredClone(property.value) } : {}),
      };
    });
    const combined = new Map(
      resolved.decisions.map((record) => [`${record.scope}:${record.id}`, record]),
    );
    for (const record of records) combined.set(`repository:${record.id}`, record);
    const files = directoryConfigurationFiles({
      config,
      baseline: resolved.baselineProfile,
      decisions: [...combined.values()],
      previous: resolved,
      explicit: normalizedAnswers.configuration,
      inherited: context.philosophyProfileBase,
    });
    for (const [name, bytes] of Object.entries(files)) {
      desired.set(name, bytes);
      reasons.set(name, 'aligned committed configuration with pinned baseline');
    }
  } else {
    desired.set(
      'stavel.config.json',
      rootConfigurationFile({
        config,
        baseline: resolved.baselineProfile,
        previous: resolved,
        explicit: normalizedAnswers.configuration,
        inherited: context.philosophyProfileBase,
      }),
    );
    reasons.set('stavel.config.json', 'selected project configuration');
  }
}
