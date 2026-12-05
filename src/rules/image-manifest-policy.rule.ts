import fs from 'node:fs';
import path from 'node:path';
import { compareImageReviewManifests, validateBaselineManifest } from './image-manifest.rule.js';
import type { ImageManifest } from './image-manifest.types.js';
import type { RuleModule } from './policy.types.js';
import { diagnostic, inside, stringList } from './shared.service.js';

export const imageRule: RuleModule = {
  id: 'image-manifest',
  version: 1,
  applicability:
    'Explicitly selected screenshot evidence manifests; no browser capture or visual judgment',
  check(context, options) {
    const readManifest = (name: unknown): ImageManifest => {
      if (typeof name !== 'string')
        throw new Error('image-manifest requires baseline and generated file paths.');
      const target = path.resolve(context.root, name);
      if (
        !inside(context.root, target) ||
        fs.lstatSync(target).isSymbolicLink() ||
        !inside(fs.realpathSync(context.root), fs.realpathSync(target))
      )
        throw new Error(`Manifest leaves repository: ${name}`);
      return JSON.parse(fs.readFileSync(target, 'utf8')) as ImageManifest;
    };
    const baseline = readManifest(options.baseline);
    const generated = readManifest(options.generated);
    const invalid = validateBaselineManifest(baseline).map((message) =>
      diagnostic('image-manifest', String(options.baseline), message, { severity: 'error' }),
    );
    if (invalid.length) return invalid;
    const findings = compareImageReviewManifests(baseline, generated, {
      requiredVariants: stringList(options.requiredVariants),
    });
    return findings.map((finding) =>
      diagnostic(
        'image-manifest',
        String(options.generated),
        `${finding.type}: ${finding.id ?? finding.variant ?? 'link evidence'}`,
        options,
      ),
    );
  },
};
