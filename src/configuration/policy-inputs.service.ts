import { digest, fileBytes, jsonText, Refused } from '../filesystem/filesystem.service.js';
import type { ResolvedRepositoryConfiguration } from './configuration.types.js';
import { CONFIGURATION_ENTRYPOINT as entry, parsed } from './configuration-schema.service.js';

// Freshness of effective controls only. Checked writes and verdicts still pin exact file bytes.
export function policyInputs(resolution: ResolvedRepositoryConfiguration) {
  const inputs = { ...resolution.inputs };
  if (!resolution.layout) return inputs;
  const bytes = fileBytes(resolution.root, entry);
  if (!bytes || digest(bytes) !== inputs[entry])
    throw new Refused('Configuration changed during policy assessment');
  const doc = parsed(bytes, entry);
  const topics = { ...resolution.layout.topics };
  const path = topics.decisions;
  if (path) {
    delete inputs['.stavel-config/' + path];
    delete topics.decisions;
    if (resolution.decisions.length)
      inputs['.stavel-config/' + path] = digest(jsonText(resolution.decisions));
  }
  inputs[entry] = digest(jsonText({ ...doc, topics }));
  return inputs;
}
