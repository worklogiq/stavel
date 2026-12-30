import { Refused } from '../filesystem/filesystem.service.js';
import type { ConfigurationDefinitions } from './configuration.types.js';

export const priorStoryTemplate = 'docs/internal/templates/design/story.template.md';
export const priorStoryAsset = 'docs-internal-templates-design-story.template.md';
export const retiredStory =
  'Native story generation is retired. Supply existing stories as inputs.';

// Original version-1 amendment targets remain addressable during resolution only.
// No prompts, renderable sections or template bytes are reconstructed.
export const historicalDefinitions: Record<string, readonly string[]> = {
  questions: ['workflow.stories.generation', 'workflow.stories.template'],
  artifacts: ['artifact.story'],
  sections: [
    'outcome-and-scope',
    'canonical-requirements-and-design',
    'acceptance',
    'delivery-slices-and-dependencies',
    'non-goals-open-decisions-and-status',
  ].map((s) => 'section.story.' + s),
};
export function omitHistoricalDefinitions(definitions: ConfigurationDefinitions) {
  for (const [group, ids] of Object.entries(historicalDefinitions)) {
    const records = definitions[group as keyof ConfigurationDefinitions];
    if (records) for (const id of ids) delete records[id];
  }
}
export function assertCurrentArtifact(
  id: string,
  record?: { family?: unknown; kind?: unknown; template?: unknown; kindAliases?: unknown },
) {
  if (
    id === 'artifact.story' ||
    record?.family === 'story' ||
    record?.kind === 'story' ||
    record?.template === priorStoryTemplate ||
    (Array.isArray(record?.kindAliases) && record.kindAliases.includes('story'))
  )
    throw new Refused(retiredStory);
}
