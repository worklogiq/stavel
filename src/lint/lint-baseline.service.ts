import { Refused, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import type { PolicyDiagnostic } from '../rules/policy.types.js';
import type { LintBaseline } from './lint.types.js';

export function readBaseline(root: string, name: string, policyHash: string): LintBaseline {
  const bytes = fileBytes(root, name);
  if (!bytes)
    throw new Refused(
      `lint baseline missing: ${name}; create it explicitly before enabling the ratchet`,
    );
  let baseline: LintBaseline;
  try {
    baseline = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused(`invalid lint baseline JSON: ${name}`);
  }
  return validateLintBaseline(baseline, name, policyHash);
}

export function validateLintBaseline(
  baseline: unknown,
  name: string,
  policyHash: string,
  activeRuleVersions?: Record<string, number>,
): LintBaseline {
  const value = baseline as LintBaseline;
  if (
    !baseline ||
    typeof baseline !== 'object' ||
    value.schemaVersion !== 1 ||
    typeof value.policyHash !== 'string' ||
    !/^[0-9a-f]{64}$/.test(value.policyHash) ||
    (!(activeRuleVersions && value.ruleVersions) && value.policyHash !== policyHash) ||
    !Array.isArray(value.entries)
  )
    throw new Refused(
      `lint baseline policy/version mismatch: ${name}; review and recreate it explicitly`,
    );
  if (value.ruleVersions !== undefined) {
    if (
      !value.ruleVersions ||
      typeof value.ruleVersions !== 'object' ||
      Array.isArray(value.ruleVersions) ||
      Object.values(value.ruleVersions).some((version) => !Number.isInteger(version) || version < 1)
    )
      throw new Refused(`invalid lint baseline rule versions: ${name}`);
    for (const [id, version] of Object.entries(activeRuleVersions ?? {})) {
      if (value.ruleVersions[id] !== undefined && value.ruleVersions[id] !== version)
        throw new Refused(
          'lint baseline rule version mismatch for ' +
            id +
            ': ' +
            name +
            '; explicitly review this rule transition',
        );
    }
  }
  const seen = new Set<string>();
  for (const entry of value.entries) {
    if (!entry || typeof entry.ruleId !== 'string' || typeof entry.path !== 'string')
      throw new Refused(`invalid lint baseline entry: ${name}`);
    relativeName(entry.path);
    if (
      activeRuleVersions &&
      Object.hasOwn(activeRuleVersions, entry.ruleId) &&
      !Object.hasOwn(value.ruleVersions ?? {}, entry.ruleId)
    )
      throw new Refused(`missing lint baseline rule version binding for ${entry.ruleId}: ${name}`);
    if (entry.metric !== undefined && (!Number.isInteger(entry.metric) || entry.metric < 0))
      throw new Refused(`invalid lint baseline metric: ${name}`);
    if (
      entry.metric === undefined &&
      (typeof entry.message !== 'string' || !Number.isInteger(entry.count) || entry.count! < 1)
    )
      throw new Refused(`invalid lint baseline finding count: ${name}`);
    const key = entryKey(entry);
    if (seen.has(key)) throw new Refused(`duplicate lint baseline entry: ${name}`);
    seen.add(key);
  }
  return baseline as LintBaseline;
}

export function entryKey(entry: {
  ruleId: string;
  path?: string;
  metric?: number;
  message?: string;
}): string {
  return JSON.stringify([
    entry.ruleId,
    entry.path ?? '.',
    entry.metric === undefined ? entry.message : 'metric',
  ]);
}

export function baselineEntries(diagnostics: PolicyDiagnostic[]): LintBaseline['entries'] {
  const entries = new Map<string, LintBaseline['entries'][number]>();
  for (const finding of diagnostics) {
    if (!finding.path || finding.path === '.')
      throw new Refused('cannot baseline tool/configuration failures; fix those findings first');
    const key = entryKey(finding);
    if (finding.metric !== undefined)
      entries.set(key, { ruleId: finding.ruleId, path: finding.path, metric: finding.metric });
    else {
      const previous = entries.get(key);
      entries.set(key, {
        ruleId: finding.ruleId,
        path: finding.path,
        message: finding.message,
        count: (previous?.count ?? 0) + 1,
      });
    }
  }
  return [...entries.values()].sort((a, b) => entryKey(a).localeCompare(entryKey(b)));
}

export function compareBaseline(diagnostics: PolicyDiagnostic[], baseline: LintBaseline) {
  const remaining = new Map(baseline.entries.map((entry) => [entryKey(entry), { ...entry }]));
  const accepted: PolicyDiagnostic[] = [];
  const active: PolicyDiagnostic[] = [];
  const observed = new Set<string>();
  for (const finding of diagnostics) {
    const key = entryKey(finding);
    const allowance = remaining.get(key);
    observed.add(key);
    if (
      allowance &&
      (finding.metric !== undefined
        ? finding.metric <= allowance.metric!
        : (allowance.count ?? 0) > 0)
    ) {
      accepted.push(finding);
      if (finding.metric === undefined) allowance.count!--;
    } else
      active.push({
        ...finding,
        severity: 'error',
        message: `Ratchet: ${allowance ? 'worsened' : 'new'} violation. ${finding.message}`,
      });
  }
  return {
    accepted,
    diagnostics: active,
    resolved: baseline.entries.filter((entry) => !observed.has(entryKey(entry))),
  };
}
