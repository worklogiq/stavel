import type { ArtifactTemplateSource } from './artifact.types.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  readJson,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { renameDocument } from '../naming/naming.service.js';
import { remapAsset } from '../planning/documents.service.js';

import type { ArtifactDefinition } from './artifact.types.js';

export function artifactTemplateSource(
  root: string,
  distributionRoot: string,
  config: FrameworkConfig,
  artifact: ArtifactDefinition,
): ArtifactTemplateSource {
  const selectedStory =
    artifact.id === 'artifact.story' ? config.workflow?.stories?.template : undefined;
  const selectedStoryBytes = selectedStory ? fileBytes(root, selectedStory) : null;
  if (
    selectedStory &&
    !selectedStoryBytes &&
    selectedStory !== 'docs/internal/templates/design/story.template.md'
  )
    throw new Refused(`Selected story template does not exist: ${selectedStory}`);
  let repositoryPath = selectedStoryBytes
    ? selectedStory
    : artifact.templateSource === 'repository'
      ? artifact.template
      : undefined;
  const templateInputs: Record<string, string | null> = {};
  if (
    !repositoryPath &&
    artifact.templateSource === undefined &&
    ['artifact.idea', 'artifact.task'].includes(artifact.id)
  ) {
    const asset = locateDistribution(distributionRoot).catalog.assets.find(
      (value) => value.source === artifact.template && value.role === 'repository-template',
    );
    if (asset) {
      const manifestBytes = fileBytes(root, '.stavel.json');
      const manifest = manifestBytes
        ? readJson<{ product?: string; format?: number; framework_path?: string }>(
            contained(root, '.stavel.json'),
          )
        : undefined;
      if (manifest && (manifest.product !== 'stavel' || manifest.format !== 2))
        throw new Refused(
          'unsupported Stavel manifest while resolving the repository capture template',
        );
      const home = manifest?.framework_path ?? config.documentation?.roots?.[0];
      const mapped = remapAsset(asset.target, home, config);
      const candidate = config.documentation?.naming
        ? renameDocument(mapped, config.documentation.naming)
        : mapped;
      const localBytes = fileBytes(root, candidate);
      if (manifest && !localBytes)
        throw new Refused(
          `installed editable capture template is missing: ${candidate}; ` +
            'restore the selected repository template before capture',
        );
      templateInputs[candidate] = localBytes ? digest(localBytes) : null;
      templateInputs['.stavel.json'] = manifestBytes ? digest(manifestBytes) : null;
      if (localBytes) repositoryPath = candidate;
    }
  }
  const bytes = repositoryPath
    ? fileBytes(root, repositoryPath)
    : fileBytes(distributionRoot, artifact.template);
  if (!bytes?.length)
    throw new Refused(
      `artifact template is missing or empty: ${repositoryPath ?? artifact.template}`,
    );
  const text = bytes.toString('utf8').replace(/^\uFEFF/, '');
  if (!/^\s*kind:\s*["']?template["']?\s*$/m.test(text))
    throw new Refused(
      `artifact template must declare kind: template: ${repositoryPath ?? artifact.template}`,
    );
  return {
    text,
    ...(repositoryPath ? { repositoryPath } : {}),
    inputs: { ...templateInputs, ...(repositoryPath ? { [repositoryPath]: digest(bytes) } : {}) },
  };
}
