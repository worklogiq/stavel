import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import {
  Refused,
  contained,
  fileHash,
  jsonText,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import { choicesPath } from './managed-skills.defaults.js';
import {
  destination,
  destinations,
  hashPattern,
  keys,
  object,
  parse,
  receiptPath,
  seal,
  selectedHosts,
  validateReceipt,
} from './managed-skills.schema.js';
import type { ManagedSkillReceipt, ManagedSkillsPlan } from './managed-skills.types.js';

export function validateWrapper(wrapper: ManagedSkillsPlan): void {
  keys(
    wrapper,
    [
      'kind',
      'schemaVersion',
      'id',
      'root',
      'sourceRoot',
      'sourceInputs',
      'sourceFingerprint',
      'request',
      'inspection',
      'plan',
      'residuals',
    ],
    'managed skill plan',
  );
  if (
    wrapper.kind !== 'stavel-managed-skills-plan' ||
    wrapper.schemaVersion !== 1 ||
    wrapper.id !== seal(wrapper)
  )
    throw new Refused('managed skill plan checksum/schema does not match; regenerate the preview');
  keys(
    wrapper.request,
    ['scope', 'hosts', 'destinations', 'operation', 'saveChoices', 'allowDowngrade'],
    'managed skill request',
  );
  const request = wrapper.request;
  if (
    !['user', 'project'].includes(request.scope) ||
    !['install', 'update', 'remove'].includes(request.operation) ||
    typeof request.saveChoices !== 'boolean' ||
    typeof request.allowDowngrade !== 'boolean'
  )
    throw new Refused('invalid managed skill request');
  selectedHosts(request.hosts);
  destinations(request.destinations);
  if (
    !request.hosts.length ||
    Object.keys(request.destinations).sort().join('|') !== [...request.hosts].sort().join('|')
  )
    throw new Refused('managed plan destinations do not match selected hosts');
  if (
    targetRoot(wrapper.root) !== wrapper.root ||
    targetRoot(wrapper.sourceRoot) !== wrapper.sourceRoot ||
    wrapper.plan.root !== wrapper.root
  )
    throw new Refused('managed skill plan root identity mismatch');
  const names = request.hosts.map((host) =>
    destination(wrapper.root, host, request.destinations[host]),
  );
  validateDestinations(names);
  if (!object(wrapper.sourceInputs) || !Object.keys(wrapper.sourceInputs).length)
    throw new Refused('missing managed source inputs');
  for (const [name, hash] of Object.entries(wrapper.sourceInputs)) {
    contained(wrapper.sourceRoot, name);
    if (hash !== null && !hashPattern.test(hash))
      throw new Refused('invalid managed source digest');
  }
  validatePlan(wrapper.plan);
  if (
    wrapper.plan.gitGuardActivation ||
    wrapper.plan.operations.some((operation) => operation.from || operation.kind === 'move')
  )
    throw new Refused('managed skill plan cannot contain unrelated effects');
  for (const operation of wrapper.plan.operations) {
    const allowed =
      names.some((name) => operation.path.startsWith(`${name}/`)) ||
      request.hosts.some((host) => operation.path === receiptPath(host)) ||
      (request.saveChoices && operation.path === choicesPath);
    if (!allowed)
      throw new Refused(`effect is outside selected managed skill destinations: ${operation.path}`);
  }
  if (
    !Array.isArray(wrapper.inspection.installations) ||
    wrapper.inspection.root !== wrapper.root ||
    wrapper.inspection.scope !== request.scope ||
    wrapper.inspection.sourceFingerprint !== wrapper.sourceFingerprint
  )
    throw new Refused('invalid managed plan ownership inspection');
  for (const host of request.hosts) {
    const name = request.destinations[host]!;
    const prior = wrapper.inspection.installations.find((item) => item.host === host);
    if (!prior || prior.destination !== name || prior.receiptPath !== receiptPath(host))
      throw new Refused('managed plan is missing its original ownership inspection');
    const previous = prior.receipt
      ? validateReceipt(prior.receipt, wrapper.root, request.scope, host, name)
      : null;
    const receiptOperation = wrapper.plan.operations.find(
      (operation) => operation.path === receiptPath(host),
    );
    let next: ManagedSkillReceipt | null = null;
    if (receiptOperation && receiptOperation.kind !== 'delete') {
      next = validateReceipt(
        parse(Buffer.from(receiptOperation.content!, 'base64'), 'planned receipt'),
        wrapper.root,
        request.scope,
        host,
        name,
      );
      if (request.operation === 'remove' || next.sourceFingerprint !== wrapper.sourceFingerprint)
        throw new Refused('planned managed receipt has an unrelated source identity');
    }
    for (const operation of wrapper.plan.operations.filter((operation) =>
      operation.path.startsWith(`${name}/`),
    )) {
      const file = operation.path.slice(name.length + 1);
      if (operation.kind === 'delete') {
        if (
          !previous ||
          !Object.hasOwn(previous.files, file) ||
          operation.beforeHash !== previous.files[file] ||
          (request.operation !== 'remove' && next?.files[file])
        )
          throw new Refused(`deletion lacks unchanged prior managed ownership: ${operation.path}`);
      } else if (
        !next ||
        next.files[file] !== operation.afterHash ||
        (previous &&
          Object.hasOwn(previous.files, file) &&
          operation.beforeHash !== previous.files[file]) ||
        ((!previous || !Object.hasOwn(previous.files, file)) && operation.beforeHash !== null)
      )
        throw new Refused(`write lacks complete managed receipt ownership: ${operation.path}`);
    }
    if (receiptOperation?.kind === 'delete' && (!previous || request.operation !== 'remove'))
      throw new Refused('receipt deletion lacks an explicit owned removal');
  }
}

export function validateSource(wrapper: ManagedSkillsPlan): void {
  for (const [name, hash] of Object.entries(wrapper.sourceInputs))
    if (fileHash(wrapper.sourceRoot, name) !== hash)
      throw new Refused(`managed skill source changed since preview: ${name}`);
  const source = assembleManagedSkillExport({ sourceRoot: wrapper.sourceRoot });
  if (
    source.fingerprint !== wrapper.sourceFingerprint ||
    jsonText(source.inputs) !== jsonText(wrapper.sourceInputs)
  )
    throw new Refused('managed skill source inventory changed since preview');
}
