export { packagedConfigurationDefinitions } from './configuration-definitions.service.js';
export { CONFIGURATION_ENTRYPOINT, ownConfigurationValue } from './configuration-schema.service.js';
export {
  directoryConfigurationFiles,
  plannedRepositoryConfiguration,
} from './configuration-serialization.service.js';
export {
  augmentDocumentationTaxonomy,
  configurationDecisionOverrides,
  mergeConfigurationOverrides,
} from './configuration-values.service.js';
export type {
  ConfigurationAmendment,
  ConfigurationCollection,
  ConfigurationDecision,
  ConfigurationDefinition,
  ConfigurationDefinitions,
  ConfigurationOrigin,
  ConfigurationOwner,
  ConfigurationScope,
  ResolveRepositoryConfigurationOptions,
  ResolvedRepositoryConfiguration,
} from './configuration.types.js';
export { resolveRepositoryConfiguration } from './repository-configuration.service.js';
