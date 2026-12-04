import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { bundle, launcher, owned } from './assets.service.js';
import { activationId, names } from './git-guard.schema.js';
import type {
  AugmentGitGuardPlanOptions,
  AugmentGitGuardPlanResult,
  GitGuardActivation,
  GitGuardInstallPlan,
  GitGuardInstallationOptions,
  OwnedManifest,
} from './git-guard.types.js';
import { inspectGitGuards } from './inspection.service.js';

export function planGitGuardInstallation(
  options: GitGuardInstallationOptions,
): GitGuardInstallPlan {
  const inspection = inspectGitGuards(options),
    root = inspection.root;
  const changes: Array<{ path: string; content: Buffer; reason: string }> = [];
  const finish = (activation?: GitGuardActivation): GitGuardInstallPlan => {
    const fileInputs = { ...inspection.inputs };
    delete fileInputs['.git/config'];
    const assets = mutationPlan({
      root,
      alignment: options.alignment,
      changes,
      inputs: fileInputs,
    });
    if (activation) {
      assets.gitGuardActivation = activation;
      assets.id = planDigest(assets);
    }
    return { assets, ...(activation ? { activation } : {}), inspection };
  };
  if (!inspection.policy.enabled) return finish();
  if (['conflict', 'unsupported'].includes(inspection.state))
    throw new Refused(
      'guard installation preserves existing integration: ' +
        inspection.issues.map((issue) => issue.message).join('; '),
    );
  const policy = inspection.policy,
    ownership = owned(root, policy.hooksPath),
    available = bundle(options);
  const installed = fileBytes(root, `${policy.hooksPath}/stavel.git-hook.cjs`);
  if (options.upgradeRuntime !== undefined && typeof options.upgradeRuntime !== 'boolean')
    throw new Refused('runtime upgrade selection must be an explicit boolean');
  const upgrade = Boolean(options.upgradeRuntime && ownership);
  if (upgrade) {
    const metadata = fileBytes(root, `${policy.hooksPath}/ownership.json`)!;
    if (
      Object.keys(ownership!).some(
        (key) =>
          !['files', 'hooksPath', 'product', 'schemaVersion', 'controlsVersion'].includes(key),
      ) ||
      (ownership!.controlsVersion !== undefined && ownership!.controlsVersion !== 1) ||
      !metadata.equals(Buffer.from(jsonText(ownership))) ||
      names.some((name) => fileHash(root, `${policy.hooksPath}/${name}`) !== ownership!.files[name])
    )
      throw new Refused(
        'explicit runtime upgrade requires intact owned assets/ownership; ' +
          'first restore exact pinned bytes without discarding edits',
      );
    if (!available.bytes)
      throw new Refused(
        'explicit runtime upgrade needs the selected package bundle; ' +
          'rebuild/reinstall it before previewing an upgrade',
      );
  }
  const runtime = upgrade
    ? available.bytes
    : ownership
      ? installed && digest(installed) === ownership.files['stavel.git-hook.cjs']
        ? installed
        : available.bytes && digest(available.bytes) === ownership.files['stavel.git-hook.cjs']
          ? available.bytes
          : undefined
      : available.bytes;
  if (!runtime)
    throw new Refused(
      'exact selected/pinned guard runtime is unavailable; ' +
        'rebuild/reinstall matching package bytes or explicitly plan an ' +
        'upgrade',
    );
  const contents = new Map<string, Buffer>([
    ['pre-commit', Buffer.from(launcher('pre-commit'))],
    ['pre-push', Buffer.from(launcher('pre-push'))],
    ['stavel.git-hook.cjs', runtime],
  ]);
  const manifest: OwnedManifest = {
    schemaVersion: 1,
    product: 'stavel-git-guard',
    hooksPath: policy.hooksPath,
    files: Object.fromEntries([...contents].map(([name, bytes]) => [name, digest(bytes)])),
    ...(!ownership || upgrade || ownership.controlsVersion === 1
      ? { controlsVersion: 1 as const }
      : {}),
  };
  contents.set('ownership.json', Buffer.from(jsonText(manifest)));
  const assets = [...contents].map(([name, bytes]) => {
    const filename = `${policy.hooksPath}/${name}`,
      before = fileHash(root, filename),
      after = digest(bytes);
    inspection.inputs[filename] = before;
    const ownedUpgrade =
      upgrade &&
      ((name === 'stavel.git-hook.cjs' && before === ownership!.files[name]) ||
        (name === 'ownership.json' && before === digest(Buffer.from(jsonText(ownership)))));
    if (before !== null && before !== after && !ownedUpgrade)
      throw new Refused(
        `guard installer refuses to overwrite modified or foreign bytes: ${filename}`,
      );
    if (before !== after)
      changes.push({
        path: filename,
        content: bytes,
        reason: ownedUpgrade
          ? 'explicit selected-package runtime upgrade; preserve previous ' +
            'owned bytes in the generic file journal'
          : 'install selected standalone Stavel guard with explicit owned metadata',
      });
    return {
      path: filename,
      sha256: after,
      created: before === null,
      executable: name === 'pre-commit' || name === 'pre-push',
    };
  });
  if (inspection.git.state !== 'ordinary') return finish();
  const descriptor: GitGuardActivation = {
    schemaVersion: 1,
    kind: 'stavel-git-guard-activation',
    id: '',
    root,
    hooksPath: policy.hooksPath,
    gitConfigPath: '.git/config',
    beforeConfigHash: inspection.git.configHash!,
    policyHash: digest(jsonText(policy)),
    inputs: { ...inspection.inputs },
    assets,
  };
  for (const asset of assets) descriptor.inputs[asset.path] = asset.sha256;
  delete descriptor.inputs['.git/config'];
  descriptor.id = activationId(descriptor);
  return finish(descriptor);
}

export function augmentGitGuardPlan(
  plan: MigrationPlan,
  options: AugmentGitGuardPlanOptions,
): AugmentGitGuardPlanResult {
  const selected = planGitGuardInstallation({
    root: plan.root,
    config: options.config,
    sourceRoot: options.sourceRoot,
    bundlePath: options.bundlePath,
    upgradeRuntime: options.upgradeRuntime,
    alignment: plan.alignment,
  });
  const result = structuredClone(plan);
  for (const [name, hash] of Object.entries(selected.assets.inputs)) {
    if (name in result.inputs && result.inputs[name] !== hash)
      throw new Refused(`conflicting guard setup input: ${name}`);
    result.inputs[name] = hash;
  }
  for (const operation of selected.assets.operations) {
    if (
      result.operations.some(
        (existing) => existing.path === operation.path || existing.from === operation.path,
      )
    )
      throw new Refused(
        `guard asset collides with another initialization operation: ${operation.path}`,
      );
    result.operations.push(operation);
  }
  let activation = selected.activation ? structuredClone(selected.activation) : undefined;
  if (activation) {
    if (
      result.operations.some((operation) =>
        [operation.path, operation.from].some(
          (name) => name?.replace(/\\/g, '/').toLowerCase() === '.git/config',
        ),
      )
    )
      throw new Refused(
        'local Git config effects belong to the checked activation ' +
          'descriptor, not generic file operations',
      );
    // Readiness/doctor may inspect Git config, but activation owns its transition.
    // Retaining the old hash as an untouched file input poisons later recovery.
    delete result.inputs['.git/config'];
    activation.inputs = { ...result.inputs };
    delete activation.inputs['.git/config'];
    for (const operation of result.operations) {
      activation.inputs[operation.path] = operation.afterHash;
      if (operation.kind === 'move' && operation.from && operation.from !== operation.path)
        activation.inputs[operation.from] = null;
    }
    activation.id = activationId(activation);
    result.gitGuardActivation = activation;
  }
  result.operations.forEach((operation, index) => {
    operation.id = `op-${index + 1}`;
  });
  result.id = planDigest(result);
  return { plan: result, ...(activation ? { activation } : {}), inspection: selected.inspection };
}
