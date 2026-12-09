import type { MigrationPlan } from '../framework.types.js';
import { recordAdoptionManifest } from './adoption-manifest.service.js';
import { planCatalogAssets } from './catalog-assets.service.js';
import { planConfigurationFiles } from './configuration-files.service.js';
import { finalizePlan } from './finalization.service.js';
import { planMigratedReferences } from './migrated-references.service.js';
import type { PlanningOptions } from './planning.types.js';
import { preparePlanning } from './preparation.service.js';
import { planRepositoryDocuments } from './repository-documents.service.js';
import { planRepositoryInstructions } from './repository-instructions.service.js';
import {
  preparePhilosophyOwnership,
  planRepositoryPhilosophies,
} from './philosophy-adoption.service.js';
export { DEFAULT_ENTRYPOINTS } from './planning.defaults.js';

export function createPlan(options: PlanningOptions): MigrationPlan {
  const context = preparePlanning(options);
  preparePhilosophyOwnership(context);
  const assets = planCatalogAssets(context);
  const documents = planRepositoryDocuments(context, assets);
  planConfigurationFiles(context);
  const routing = planRepositoryInstructions(context, documents);
  planMigratedReferences(context);
  planRepositoryPhilosophies(context, Object.values(documents.entrypoints));
  const profileVersion = recordAdoptionManifest(context, assets, documents, routing);
  return finalizePlan(context, profileVersion);
}
