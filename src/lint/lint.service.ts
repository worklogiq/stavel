import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  fileHash,
  jsonText,
  relativeName,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';
import { checkPolicy } from '../rules/registry.service.js';
import {
  baselineEntries,
  compareBaseline,
  readBaseline,
  validateLintBaseline,
} from './lint-baseline.service.js';
import { LINT_CONFIGURATION_FILE, resolveLintConfiguration } from './lint-configuration.service.js';
import type { LintBaseline, LintBaselineOptions, LintOptions, LintResult } from './lint.types.js';

import type { LintConfiguration } from './lint-configuration.types.js';

function selectedBaseline(selected: LintConfiguration): LintBaseline | undefined {
  if (selected.settings) {
    if (!selected.settings.ratchet?.enabled) return;
    const baseline = selected.settings.ratchet.baseline;
    if (!baseline)
      throw new Refused(
        `lint baseline missing in ${LINT_CONFIGURATION_FILE}; capture reviewed debt explicitly`,
      );
    return validateLintBaseline(
      baseline,
      `${LINT_CONFIGURATION_FILE}#ratchet.baseline`,
      selected.policyHash,
      selected.ruleVersions,
    );
  }
  return selected.baseline
    ? readBaseline(selected.root, selected.baseline, selected.policyHash)
    : undefined;
}

export async function lintRepository(options: LintOptions): Promise<LintResult> {
  const selected = resolveLintConfiguration(options);
  const selectedFiles =
    options.changedFiles === undefined
      ? undefined
      : new Set(options.changedFiles.map(relativeName));
  const checked = await checkPolicy({
    root: selected.root,
    config: selected.config,
    inputs: options.changedFiles,
    changedFiles: options.changedFiles,
  });
  const diagnostics = selectedFiles
    ? checked.diagnostics.filter(
        (item) => !item.path || item.path === '.' || selectedFiles.has(item.path),
      )
    : checked.diagnostics;
  const originalBaseline = selectedBaseline(selected);
  const baseline =
    originalBaseline && selected.settings
      ? {
          ...originalBaseline,
          entries: originalBaseline.entries.filter((entry) =>
            selected.enabledRules.includes(entry.ruleId),
          ),
        }
      : originalBaseline;
  const compared = baseline
    ? compareBaseline(diagnostics, {
        ...baseline,
        entries: selectedFiles
          ? baseline.entries.filter((entry) => selectedFiles.has(entry.path))
          : baseline.entries,
      })
    : { diagnostics, accepted: [], resolved: [] };
  const baselinePath = baseline
    ? selected.configurationPath
      ? `${LINT_CONFIGURATION_FILE}#ratchet.baseline`
      : selected.baseline
    : undefined;
  return {
    ok: !compared.diagnostics.some((item) => item.severity === 'error'),
    ...compared,
    enabledRules: selected.enabledRules,
    ...(baselinePath ? { baseline: baselinePath } : {}),
    ...(selected.configurationPath ? { configuration: selected.configurationPath } : {}),
  };
}

/** Explicitly capture or tighten debt. Preparing the plan never writes settings/baselines. */
export async function planLintBaseline(options: LintBaselineOptions) {
  if (options.changedFiles)
    throw new Refused(
      'baseline capture/tightening requires a full repository lint, not a changed-files subset',
    );
  const selected = resolveLintConfiguration(options);
  if (selected.settings ? !selected.settings.ratchet?.enabled : !selected.baseline)
    throw new Refused(
      selected.settings
        ? 'set ratchet.enabled to true in ' +
            LINT_CONFIGURATION_FILE +
            ' before explicitly capturing debt'
        : 'configure tooling.lint.baseline before explicitly capturing debt',
    );
  const observedInputs = Object.fromEntries(
    repositoryFiles(selected.root).map((name) => [name, fileHash(selected.root, name)]),
  );
  const checked = await checkPolicy({ root: selected.root, config: selected.config });
  const oldEmbedded = selected.settings?.ratchet?.baseline;
  const priorEmbedded = oldEmbedded
    ? validateLintBaseline(
        oldEmbedded,
        LINT_CONFIGURATION_FILE,
        oldEmbedded.policyHash,
        options.tighten ? selected.ruleVersions : {},
      )
    : undefined;
  const inactive =
    priorEmbedded?.entries.filter((entry) => !selected.enabledRules.includes(entry.ruleId)) ?? [];
  const baseline: LintBaseline = {
    schemaVersion: 1,
    policyHash: selected.policyHash,
    ...(selected.settings
      ? { ruleVersions: { ...priorEmbedded?.ruleVersions, ...selected.ruleVersions } }
      : {}),
    entries: [...inactive, ...baselineEntries(checked.diagnostics)],
  };
  if (options.tighten) {
    const previous = selectedBaseline(selected)!;
    if (compareBaseline(checked.diagnostics, previous).diagnostics.length)
      throw new Refused(
        'tighten refuses new or worsened debt; fix it or explicitly review a new baseline',
      );
  }
  const content = selected.settings
    ? jsonText({ ...selected.settings, ratchet: { ...selected.settings.ratchet, baseline } })
    : jsonText(baseline);
  return mutationPlan({
    root: selected.root,
    alignment: options.alignment,
    inputs: { ...observedInputs, ...selected.configInputs },
    changes: [
      {
        path: selected.configurationPath ?? selected.baseline!,
        content,
        reason: options.tighten
          ? 'Explicitly tighten lint debt allowances'
          : 'Explicitly capture reviewed lint debt',
      },
    ],
  });
}
