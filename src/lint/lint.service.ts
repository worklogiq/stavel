import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';
import { checkPolicy } from '../rules/registry.service.js';
import { baselineEntries, compareBaseline, validateLintBaseline } from './lint-baseline.service.js';
import { resolveLintConfiguration } from './lint-configuration.service.js';
import type { LintBaseline, LintBaselineOptions, LintOptions, LintResult } from './lint.types.js';
import type { LintConfiguration } from './lint-configuration.types.js';

function selectedBaseline(selected: LintConfiguration): LintBaseline | undefined {
  if (!selected.baseline) return;
  const bytes = fileBytes(selected.root, selected.baseline);
  if (!bytes)
    throw new Refused(
      `lint baseline missing: ${selected.baseline}; capture reviewed debt explicitly`,
    );
  let baseline: unknown;
  try {
    baseline = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw new Refused(`invalid lint baseline JSON: ${selected.baseline}`);
  }
  return validateLintBaseline(
    baseline,
    selected.baseline,
    selected.policyHash,
    selected.ruleVersions,
  );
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
  const original = selectedBaseline(selected);
  const baseline = original && {
    ...original,
    entries: original.entries.filter(
      (entry) =>
        selected.enabledRules.includes(entry.ruleId) &&
        (!selectedFiles || selectedFiles.has(entry.path)),
    ),
  };
  const compared = baseline
    ? compareBaseline(diagnostics, baseline)
    : { diagnostics, accepted: [], resolved: [] };
  return {
    ok: !compared.diagnostics.some((item) => item.severity === 'error'),
    ...compared,
    enabledRules: selected.enabledRules,
    ...(baseline ? { baseline: selected.baseline } : {}),
  };
}

/** Capture or tighten separate operational debt through the checked mutation engine. */
export async function planLintBaseline(options: LintBaselineOptions) {
  if (options.changedFiles)
    throw new Refused(
      'baseline capture/tightening requires a full repository lint, not a changed-files subset',
    );
  const selected = resolveLintConfiguration(options);
  if (!selected.baseline)
    throw new Refused(
      'configure tooling.lint.baseline and ratchet: no-new-or-worse before explicitly capturing debt',
    );
  const observedInputs = Object.fromEntries(
    repositoryFiles(selected.root).map((name) => [name, fileHash(selected.root, name)]),
  );
  const checked = await checkPolicy({ root: selected.root, config: selected.config });
  const oldBytes = fileBytes(selected.root, selected.baseline);
  let prior: LintBaseline | undefined;
  if (oldBytes) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(oldBytes.toString('utf8').replace(/^\uFEFF/, ''));
    } catch {
      throw new Refused(`invalid lint baseline JSON: ${selected.baseline}`);
    }
    const oldHash = (parsed as LintBaseline)?.policyHash;
    prior = validateLintBaseline(
      parsed,
      selected.baseline,
      oldHash,
      options.tighten ? selected.ruleVersions : {},
    );
  }
  const inactive =
    prior?.entries.filter((entry) => !selected.enabledRules.includes(entry.ruleId)) ?? [];
  const baseline: LintBaseline = {
    schemaVersion: 1,
    policyHash: selected.policyHash,
    ruleVersions: { ...prior?.ruleVersions, ...selected.ruleVersions },
    entries: [...inactive, ...baselineEntries(checked.diagnostics)],
  };
  if (options.tighten) {
    const previous = selectedBaseline(selected);
    if (!previous) throw new Refused('tighten requires an existing reviewed baseline');
    const active = {
      ...previous,
      entries: previous.entries.filter((entry) => selected.enabledRules.includes(entry.ruleId)),
    };
    if (compareBaseline(checked.diagnostics, active).diagnostics.length)
      throw new Refused(
        'tighten refuses new or worsened debt; fix it or explicitly review a new baseline',
      );
  }
  return mutationPlan({
    root: selected.root,
    alignment: options.alignment,
    inputs: {
      ...observedInputs,
      ...selected.configInputs,
      [selected.baseline]: oldBytes ? fileHash(selected.root, selected.baseline) : null,
    },
    changes: [
      {
        path: selected.baseline,
        content: jsonText(baseline),
        reason: options.tighten
          ? 'Explicitly tighten lint debt allowances'
          : 'Explicitly capture reviewed lint debt',
      },
    ],
  });
}
