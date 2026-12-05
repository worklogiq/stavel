import path from 'node:path';
import { mutationPlan } from '../effects/effects.service.js';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import {
  Refused,
  contained,
  digest,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { inspectManagedSkills } from './inspection.service.js';
import { choicesPath } from './managed-skills.defaults.js';
import { seal } from './managed-skills.schema.js';
import type {
  ManagedSkillChoices,
  ManagedSkillHost,
  ManagedSkillReceipt,
  ManagedSkillsPlan,
  PlanManagedSkillsOptions,
} from './managed-skills.types.js';

export function older(version: string, previous: string): boolean {
  const a = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(version),
    b = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(previous);
  if (!a || !b) return version !== previous;
  for (let i = 1; i <= 3; i++) {
    if (+a[i] < +b[i]) return true;
    if (+a[i] > +b[i]) return false;
  }
  // A changed prerelease identity needs explicit review; build metadata alone does not change precedence.
  return version.split('+')[0] !== previous.split('+')[0];
}

export function planManagedSkills(options: PlanManagedSkillsOptions): ManagedSkillsPlan {
  if (!['install', 'update', 'remove'].includes(options.operation))
    throw new Refused('unsupported managed skill operation');
  const inspection = inspectManagedSkills(options);
  if (inspection.inputRequired)
    throw new Refused(
      'managed skill host selection is input-required; choose codex and/or claude-code ' +
        'explicitly',
    );
  if (inspection.recovery)
    throw new Refused(
      `managed operation is interrupted; use explicit recovery: ${inspection.recovery.journal}`,
    );
  const source = assembleManagedSkillExport(options);
  if (source.fingerprint !== inspection.sourceFingerprint)
    throw new Refused('managed skill source changed during planning');
  const inputs: Record<string, string | null> = {
    [choicesPath]: fileHash(inspection.root, choicesPath),
  };
  const changes: Array<{ path: string; content: Buffer | string | null; reason: string }> = [];
  const residuals: string[] = [];
  const names: Partial<Record<ManagedSkillHost, string>> = {};
  for (const item of inspection.installations) {
    names[item.host] = item.destination;
    inputs[item.receiptPath] = fileHash(inspection.root, item.receiptPath);
    for (const file of new Set([
      ...item.additions,
      ...Object.keys(item.receipt?.files ?? {}),
      ...source.files.keys(),
    ]))
      inputs[`${item.destination}/${file}`] = fileHash(
        inspection.root,
        `${item.destination}/${file}`,
      );
    if (options.operation === 'remove') {
      if (item.state === 'missing') continue;
      if (!item.receipt)
        throw new Refused(`cannot remove ${item.host}: ${item.state}; ownership is unproven`);
      const retained: Record<string, string> = {};
      for (const [file, hash] of Object.entries(item.receipt.files)) {
        const name = `${item.destination}/${file}`;
        if (fileHash(inspection.root, name) === hash)
          changes.push({
            path: name,
            content: null,
            reason: 'remove unchanged managed skill file',
          });
        else {
          retained[file] = hash;
          residuals.push(name);
        }
      }
      residuals.push(...item.additions.map((file) => `${item.destination}/${file}`));
      // Retain the original receipt when modified/missing owned files remain: future repair must
      // not infer new ownership.
      if (!Object.keys(retained).length)
        changes.push({
          path: item.receiptPath,
          content: null,
          reason: 'remove completed managed ownership receipt',
        });
      continue;
    }
    if (['conflict', 'foreign', 'legacy'].includes(item.state))
      throw new Refused(
        `cannot ${options.operation} ${item.host}: ${item.state}; ${item.findings.join('; ')}`,
      );
    if (options.operation === 'install' && item.state === 'stale')
      throw new Refused(`selected ${item.host} skill is stale; explicit update is required`);
    if (
      options.operation === 'update' &&
      item.receipt &&
      older(source.version, item.receipt.frameworkVersion) &&
      !options.allowDowngrade
    )
      throw new Refused('managed skill downgrade requires explicit allowDowngrade');
    if (item.state === 'ready') continue;
    for (const file of item.additions)
      if (source.files.has(file))
        throw new Refused(
          `new managed asset collides with a user addition: ${item.destination}/${file}`,
        );
    for (const [file, content] of source.files)
      changes.push({
        path: `${item.destination}/${file}`,
        content,
        reason: 'materialize complete managed skill export',
      });
    for (const file of Object.keys(item.receipt?.files ?? {}))
      if (!source.files.has(file))
        changes.push({
          path: `${item.destination}/${file}`,
          content: null,
          reason: 'remove unchanged retired managed asset',
        });
    const receipt: ManagedSkillReceipt = {
      product: 'stavel',
      schemaVersion: 1,
      adapterVersion: 1,
      host: item.host,
      scope: inspection.scope,
      root: inspection.scope === 'project' ? '.' : inspection.root,
      destination: item.destination,
      frameworkVersion: source.version,
      profileVersion: source.profileVersion,
      sourceRoot:
        inspection.scope === 'project' ? `content-sha256:${source.fingerprint}` : source.root,
      sourceFingerprint: source.fingerprint,
      exportManifestHash: digest(source.files.get('assets/manifest.json')!),
      runtime: 'bundled',
      operationId: digest(
        jsonText({
          source: source.fingerprint,
          destination: item.destination,
          before: inputs[item.receiptPath],
        }),
      ),
      files: Object.fromEntries([...source.files].map(([name, bytes]) => [name, digest(bytes)])),
    };
    changes.push({
      path: item.receiptPath,
      content: jsonText(receipt),
      reason: 'record complete managed skill ownership and matching bundled runtime',
    });
  }
  if (options.saveChoices) {
    const choices: ManagedSkillChoices = {
      product: 'stavel',
      schemaVersion: 1,
      scope: inspection.scope,
      hosts: inspection.hosts,
      destinations: names,
    };
    changes.push({
      path: choicesPath,
      content: jsonText(choices),
      reason: 'save explicitly selected managed skill host choices',
    });
  }
  const plan = mutationPlan({
    root: inspection.root,
    alignment: options.alignment,
    changes,
    inputs,
    version: source.version,
  });
  const sourceNames = Object.keys(source.inputs).map((name) =>
    contained(source.root, name).toLowerCase(),
  );
  for (const operation of options.operation === 'remove' ? [] : plan.operations) {
    const output = contained(inspection.root, operation.path).toLowerCase();
    if (sourceNames.some((name) => name === output || name.startsWith(`${output}${path.sep}`)))
      throw new Refused(
        `managed destination would replace selected package source: ${operation.path}`,
      );
  }
  const result: ManagedSkillsPlan = {
    kind: 'stavel-managed-skills-plan',
    schemaVersion: 1,
    id: '',
    root: inspection.root,
    sourceRoot: source.root,
    sourceInputs: source.inputs,
    sourceFingerprint: source.fingerprint,
    request: {
      scope: inspection.scope,
      hosts: inspection.hosts,
      destinations: names,
      operation: options.operation,
      saveChoices: !!options.saveChoices,
      allowDowngrade: !!options.allowDowngrade,
    },
    inspection,
    plan,
    residuals,
  };
  result.id = seal(result);
  return result;
}
