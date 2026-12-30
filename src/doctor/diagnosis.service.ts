import { contextDecisions } from '../configuration/context-decisions.service.js';
import { presetStatus } from '../configuration/preset.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { suggestArtifactOwners } from '../artifact/artifact-ownership.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { fileHash, targetRoot } from '../filesystem/filesystem.service.js';
import type { InitializationReadiness } from '../initialization/initialization.types.js';
import { initializationReadiness } from '../initialization/readiness.service.js';
import { missingPinnedAssets } from '../initialization/restoration.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { documentFilename } from '../naming/naming.service.js';
import { recommendTestingLayout } from '../testing/testing.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import type { DiagnoseRepositoryOptions, DoctorReport, Finding } from './doctor.types.js';

export async function diagnoseRepository(
  options: DiagnoseRepositoryOptions,
): Promise<DoctorReport> {
  const root = targetRoot(options.root),
    findings: Finding[] = [];
  let inputs: Record<string, string | null> = {};
  let workRegistryFile: string | undefined;
  let initialization: InitializationReadiness | undefined;
  try {
    const distribution = locateDistribution(options.sourceRoot);
    const resolved = resolveRepositoryConfiguration({
      root,
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
      scope: options.scope,
    });
    initialization = initializationReadiness({
      root,
      sourceRoot: options.sourceRoot,
      guardBundlePath: options.guardBundlePath,
    });
    Object.assign(inputs, initialization.inputs);
    const policy = resolved.config.workflow?.context;
    const preset = presetStatus(root, policy, options.scope);
    if (preset && !preset.effective)
      findings.push({
        id: 'pending-enforcement',
        state: 'review-required',
        severity: 'warning',
        message: preset.activated
          ? 'Activated preset degraded. Requalify before relying on enforcement.'
          : 'Preset configured. Activation blocked pending independent qualification.',
        evidence: preset.gaps.map((g) => g.control),
      });
    try {
      const scope = options.scope ?? 'repository';
      const selection = { root, scope, sourceRoot: options.sourceRoot };
      const alignment = contextDecisions(
        inspectRepository(selection),
        scope,
        resolvePhilosophies(selection).surfaces,
        distribution.root,
        policy?.use === 'checks-only',
      );
      const gaps = [...alignment.unresolved, ...alignment.unknown];
      findings.push({
        id: 'configuration-alignment',
        state: gaps.length ? 'review-required' : 'passed',
        severity: gaps.length ? 'warning' : 'info',
        message: gaps.length
          ? 'Review affected questions with config status'
          : 'Applicable required answers supported',
        evidence: gaps,
      });
    } catch {
      findings.push({
        id: 'configuration-alignment',
        state: 'unavailable',
        severity: 'warning',
        message: 'Review configuration inputs before alignment',
        evidence: [],
      });
    }
    const guards = initialization.guards;
    if (guards) {
      findings.push({
        id: 'git-guards',
        state: ['not-selected', 'disabled', 'ready'].includes(guards.state)
          ? 'passed'
          : guards.state === 'incomplete'
            ? 'failed'
            : 'unavailable',
        severity: ['not-selected', 'disabled', 'ready'].includes(guards.state) ? 'info' : 'error',
        message: (
          'Git protection is ' +
          guards.state +
          '; activation is ' +
          (guards.active ? 'active' : 'inactive') +
          '. ' +
          guards.issues.map((issue) => issue.message).join(' ')
        ).trim(),
        evidence: [
          `policy: ${guards.policy.state}`,
          `hooksPath: ${guards.policy.hooksPath}`,
          `Git: ${guards.git.state}`,
          ...guards.assets.map(
            (asset) =>
              asset.path +
              ': ' +
              (asset.currentHash === asset.expectedHash
                ? 'verified'
                : asset.currentHash === null
                  ? 'missing'
                  : 'modified'),
          ),
        ],
        repairable: guards.repairable,
      });
    }
    for (const owner of resolved.owners.filter((owner) => owner.role === 'product')) {
      const overview =
        owner.canonical?.['artifact.product-overview'] ??
        owner.path +
          '/' +
          documentFilename(
            'product',
            'overview',
            resolved.config.documentation?.naming ?? { shape: 'typed', identifierCase: 'kebab' },
          );
      const hash = fileHash(root, overview);
      inputs[overview] = hash;
      if (hash === null)
        findings.push({
          id: `product-overview:${owner.id}`,
          state: 'unavailable',
          severity: 'error',
          path: overview,
          message:
            'The selected product owner has no available canonical overview. ' +
            'Map the existing owner document or use guided init to align ' +
            'missing product facts before generation.',
          evidence: [`product owner: ${owner.id}`],
        });
    }
    for (const suggestion of suggestArtifactOwners(root, resolved.owners))
      findings.push({
        id: `ownership:${suggestion.surface}`,
        state: 'review-required',
        severity: 'info',
        message: suggestion.message,
        evidence: suggestion.evidence,
      });
    const inspection = inspectRepository({
      root,
      sourceRoot: options.sourceRoot,
      scope: options.scope,
    });
    inputs = {
      ...inputs,
      ...Object.fromEntries(inspection.files.map((file) => [file.path, file.hash])),
      ...resolved.inputs,
    };
    for (const scope of [undefined, ...Object.keys(resolved.config.testing?.scopes ?? {})]) {
      const recommendation = recommendTestingLayout({
        config: resolved.config,
        scope,
        files: inspection.files.map((file) => file.path),
      });
      findings.push({
        id: `testing-layout:${scope ?? 'repository'}`,
        state: recommendation.state === 'configured' ? 'passed' : 'review-required',
        severity: 'info',
        message: recommendation.reason,
        evidence: recommendation.sources,
      });
    }
    const result = await checkRepository({
      root,
      sourceRoot: options.sourceRoot,
      scope: options.scope,
    });
    const workOptions = workOptionsForConfiguration(root, resolved.config);
    workRegistryFile = workOptions.registryFile!;
    const work = readWork(workOptions);
    for (const source of work.sources) inputs[source.path] = source.sha256;
    if (work.state === 'migration-needed')
      findings.push({
        id: workOptions.backend === 'markdown' ? 'migrate-work-authority' : 'migrate-work-schema',
        state: 'failed',
        severity: 'warning',
        message:
          workOptions.backend === 'markdown'
            ? work.issues.join('; ')
            : 'Work schema version 1 has a supported preserving migration to version 2.',
        evidence: work.sources.map((source) => source.path),
        repairable: workOptions.backend !== 'markdown',
      });
    else if (work.state === 'missing')
      findings.push({
        id: 'work-registry',
        state: 'unavailable',
        severity: resolved.kind === 'absent' ? 'warning' : 'error',
        message:
          'The selected work registry is unavailable; an empty valid ' +
          'registry and missing evidence are distinct.',
        evidence: [workRegistryFile],
      });
    else if (work.state === 'invalid')
      findings.push({
        id: 'work-records',
        state: 'failed',
        severity: 'error',
        message: work.issues.join('; '),
        evidence: work.sources.map((source) => source.path),
      });
    findings.push(
      ...result.diagnostics.map((item, index): Finding => ({
        id: `${item.ruleId}:${index}`,
        state: 'failed',
        severity: item.severity,
        ...(item.path ? { path: item.path } : {}),
        message: item.message,
        evidence: ['packaged structural check'],
      })),
    );
    if (result.ok)
      findings.push({
        id: 'mechanical-checks',
        state: 'passed',
        severity: 'info',
        message: 'Packaged mechanical checks passed.',
        evidence: ['checkRepository'],
      });
    for (const note of result.notes)
      findings.push({
        id: `review:${findings.length}`,
        state: 'review-required',
        severity: 'info',
        message: note,
        evidence: ['checkRepository observation'],
      });
    const manifest = loadManifest(root);
    const restorations = missingPinnedAssets({ root, sourceRoot: options.sourceRoot });
    inputs['.stavel.json'] = fileHash(root, '.stavel.json');
    if (!manifest)
      findings.push(
        initialization.state === 'ready' || initialization.documentsReady
          ? {
              id: 'adoption',
              state: 'passed',
              severity: 'info',
              message:
                'Validated manual/source adoption uses its selected configuration ' +
                'and owner documents; no installer registration is required.',
              evidence: ['.stavel.json absent', `selected adoption: ${initialization.adoption}`],
            }
          : {
              id: 'adoption',
              state: 'unavailable',
              severity: 'warning',
              message:
                'Setup is incomplete; inspect the selected component gaps before adoption or repair.',
              evidence: ['.stavel.json absent', ...initialization.gaps.map((gap) => gap.id)],
            },
      );
    for (const [name, expected] of Object.entries(
      (manifest?.files as Record<string, string>) ?? {},
    )) {
      inputs[name] = fileHash(root, name);
      if (inputs[name] !== null) continue;
      const repairable = restorations.has(name);
      findings.push({
        id: `restore:${name}`,
        state: repairable ? 'failed' : 'unavailable',
        severity: 'warning',
        path: name,
        message: repairable
          ? 'A missing pinned framework asset can be restored exactly.'
          : 'Exact pinned bytes are unavailable; no replacement from a different version is proposed.',
        evidence: [`manifest sha256:${expected}`],
        repairable,
      });
    }
  } catch (error) {
    findings.push({
      id: 'configuration-or-inspection',
      state: 'failed',
      severity: 'error',
      message: (error as Error).message,
      evidence: ['read-only diagnosis refused invalid inputs'],
    });
  }
  findings.push({
    id: 'semantic-review',
    state: 'review-required',
    severity: 'info',
    message:
      'An agent or human must review ownership, duplicated concepts, ' +
      'stale reasoning and philosophy adherence. Structural success ' +
      'cannot establish those properties.',
    evidence: [],
  });
  return {
    root,
    state: findings.some(
      (item) =>
        item.state === 'failed' || (item.state === 'unavailable' && item.severity === 'error'),
    )
      ? 'failed'
      : 'review-required',
    mechanicalPassed: !findings.some(
      (item) =>
        (item.state === 'failed' || item.state === 'unavailable') && item.severity === 'error',
    ),
    readyForClosure: false,
    findings,
    repairable: findings.filter((item) => item.repairable).map((item) => item.id),
    inputs,
    ...(workRegistryFile ? { workRegistryFile } : {}),
    ...(options.scope ? { scope: options.scope } : {}),
    ...(initialization ? { initialization } : {}),
  };
}
