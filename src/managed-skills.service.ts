import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Alignment, MigrationPlan } from './framework.types.js';
import { assembleManagedSkillExport } from './export.service.js';
import { mutationPlan } from './effects.service.js';
import { applyPlan, preflightPlan, readMigrationRecoveryContext, resumeMigration, rollbackMigration } from './migration.service.js';
import { validatePlan } from './planning.service.js';
import { contained, digest, fileBytes, fileHash, jsonText, readJson, Refused, relativeName, targetRoot, validateDestinations } from './filesystem.service.js';

export type ManagedSkillHost = 'codex' | 'claude-code';
export type ManagedSkillScope = 'user' | 'project';
export interface ManagedSkillsOptions {
  sourceRoot?: string;
  userHome?: string;
  projectRoot?: string;
  root?: string;
  scope?: ManagedSkillScope;
  hosts?: ManagedSkillHost[];
  /** Relative to the selected home/project root; absolute paths must remain inside it. */
  destinations?: Partial<Record<ManagedSkillHost, string>>;
}
export interface ManagedSkillChoices {
  product: 'stavel'; schemaVersion: 1; scope: ManagedSkillScope;
  hosts: ManagedSkillHost[]; destinations: Partial<Record<ManagedSkillHost, string>>;
}
export interface ManagedSkillReceipt {
  product: 'stavel'; schemaVersion: 1; adapterVersion: 1;
  host: ManagedSkillHost; scope: ManagedSkillScope; root: string; destination: string;
  frameworkVersion: string; profileVersion: string; sourceRoot: string;
  sourceFingerprint: string; exportManifestHash: string; runtime: 'bundled';
  operationId: string; files: Record<string, string>;
}
export interface ManagedSkillInstallation {
  host: ManagedSkillHost; destination: string; absoluteDestination: string; receiptPath: string;
  state: 'missing' | 'ready' | 'stale' | 'conflict' | 'legacy' | 'foreign';
  receipt: ManagedSkillReceipt | null; findings: string[]; additions: string[];
  discovery: 'unverified'; invocation: 'unverified';
}
export interface ManagedSkillsInspection {
  root: string; scope: ManagedSkillScope; sourceRoot: string; frameworkVersion: string;
  sourceFingerprint: string; hosts: ManagedSkillHost[]; inputRequired: boolean;
  choicesPath: string; choices: ManagedSkillChoices | null;
  installations: ManagedSkillInstallation[];
  recovery: { journal: string; planId: string; managedPlanAvailable: boolean; finding?: string } | null;
  notes: string[];
}
export interface ManagedSkillsPlan {
  kind: 'stavel-managed-skills-plan'; schemaVersion: 1; id: string;
  root: string; sourceRoot: string; sourceInputs: Record<string, string | null>; sourceFingerprint: string;
  request: { scope: ManagedSkillScope; hosts: ManagedSkillHost[]; destinations: Partial<Record<ManagedSkillHost, string>>; operation: 'install' | 'update' | 'remove'; saveChoices: boolean; allowDowngrade: boolean };
  inspection: ManagedSkillsInspection;
  plan: MigrationPlan;
  residuals: string[];
}
const hosts: ManagedSkillHost[] = ['codex', 'claude-code'];
const choicesPath = '.stavel/skills.config.json';
const defaults: Record<ManagedSkillHost, string> = { codex: '.agents/skills/stavel', 'claude-code': '.claude/skills/stavel' };
const hashPattern = /^[0-9a-f]{64}$/;
function object(value: unknown): value is Record<string, unknown> { return !!value && typeof value === 'object' && !Array.isArray(value); }
function keys(value: unknown, expected: string[], label: string): asserts value is Record<string, unknown> {
  if (!object(value) || Object.keys(value).sort().join('|') !== [...expected].sort().join('|')) throw new Refused(`invalid ${label} schema/fields`);
}
function selectedHosts(value: unknown): ManagedSkillHost[] {
  if (!Array.isArray(value) || value.some(host => !hosts.includes(host)) || new Set(value).size !== value.length) throw new Refused('invalid or duplicate managed skill hosts');
  return [...value] as ManagedSkillHost[];
}
function destinations(value: unknown): asserts value is Partial<Record<ManagedSkillHost, string>> {
  if (!object(value) || Object.entries(value).some(([host, name]) => !hosts.includes(host as ManagedSkillHost) || typeof name !== 'string')) throw new Refused('invalid managed skill destinations');
}
function assertExactCase(root: string, name: string): void {
  let current = root;
  for (const piece of name.split('/')) {
    if (!fs.existsSync(current)) return;
    const matches = fs.readdirSync(current).filter(entry => entry.normalize('NFC').toLowerCase() === piece.normalize('NFC').toLowerCase());
    if (matches.length > 1 || (matches.length === 1 && matches[0] !== piece)) throw new Refused(`ambiguous or differing destination casing: ${name}`);
    current = path.join(current, piece);
  }
}
function destination(root: string, host: ManagedSkillHost, custom?: string): string {
  const name = custom === undefined ? defaults[host] : path.isAbsolute(custom) ? path.relative(root, custom).replace(/\\/g, '/') : custom;
  const relative = relativeName(name); contained(root, relative);
  assertExactCase(root, relative);
  if (relative.toLowerCase() === '.stavel' || relative.toLowerCase().startsWith('.stavel/')) throw new Refused('skill destination collides with Stavel configuration/runtime');
  return relative;
}
function validateChoices(value: unknown, scope: ManagedSkillScope): ManagedSkillChoices {
  keys(value, ['product', 'schemaVersion', 'scope', 'hosts', 'destinations'], 'managed skill choices');
  if (value.product !== 'stavel' || value.schemaVersion !== 1 || value.scope !== scope) throw new Refused('unsupported managed skill choices schema/scope');
  selectedHosts(value.hosts); destinations(value.destinations);
  return value as unknown as ManagedSkillChoices;
}
/** Read-only. Calling this does not create a configuration home. */
export function readManagedSkillChoices(options: { userHome?: string; projectRoot?: string; root?: string; scope?: ManagedSkillScope } = {}): ManagedSkillChoices | null {
  const { root, scope } = anchor(options);
  assertExactCase(root, choicesPath);
  const bytes = fileBytes(root, choicesPath);
  return bytes === null ? null : validateChoices(parse(bytes, 'managed skill choices'), scope);
}
function parse(bytes: Buffer, label: string): unknown { try { return JSON.parse(bytes.toString('utf8')); } catch { throw new Refused(`invalid JSON in ${label}`); } }
function anchor(options: Pick<ManagedSkillsOptions, 'userHome' | 'projectRoot' | 'root' | 'scope'>): { root: string; scope: ManagedSkillScope } {
  const scope = options.scope ?? 'user';
  if (!['user', 'project'].includes(scope)) throw new Refused('unsupported managed skill scope');
  const value = scope === 'user' ? options.userHome ?? options.root ?? os.homedir() : options.projectRoot ?? options.root;
  if (!value) throw new Refused('project-scoped skill installation requires an explicit projectRoot');
  return { root: targetRoot(value), scope };
}
function receiptPath(host: ManagedSkillHost): string { return `.stavel/skills/${host}.receipt.json`; }
function validateReceipt(value: unknown, root: string, scope: ManagedSkillScope, host: ManagedSkillHost, name: string): ManagedSkillReceipt {
  keys(value, ['product', 'schemaVersion', 'adapterVersion', 'host', 'scope', 'root', 'destination', 'frameworkVersion', 'profileVersion', 'sourceRoot', 'sourceFingerprint', 'exportManifestHash', 'runtime', 'operationId', 'files'], 'managed skill receipt');
  if (value.product !== 'stavel' || value.schemaVersion !== 1 || value.adapterVersion !== 1 || value.host !== host || value.scope !== scope || value.root !== (scope === 'project' ? '.' : root) || value.destination !== name || value.runtime !== 'bundled') throw new Refused('unsupported or foreign managed skill receipt identity');
  for (const key of ['frameworkVersion', 'profileVersion', 'sourceRoot']) if (typeof value[key] !== 'string' || !value[key]) throw new Refused(`invalid receipt ${key}`);
  for (const key of ['sourceFingerprint', 'exportManifestHash', 'operationId']) if (typeof value[key] !== 'string' || !hashPattern.test(value[key])) throw new Refused(`invalid receipt ${key}`);
  if (!object(value.files) || !Object.keys(value.files).length || Object.entries(value.files).some(([file, hash]) => { relativeName(file); return typeof hash !== 'string' || !hashPattern.test(hash); })) throw new Refused('invalid receipt owned-file hashes');
  validateDestinations(Object.keys(value.files));
  if (digest(jsonText({ files: value.files })) !== value.sourceFingerprint) throw new Refused('receipt file inventory does not match its export content fingerprint');
  if (value.files['assets/manifest.json'] !== value.exportManifestHash || !value.files['SKILL.md'] || !value.files['scripts/stavel.cli.cjs'] || !value.files['scripts/mdcomposer.cli.cjs'] || !value.files.LICENSE) throw new Refused('receipt lacks the complete skill/runtime identity');
  return value as unknown as ManagedSkillReceipt;
}
/** Destination ownership must observe every addition, including source-walker exclusions. */
function inventory(root: string, name: string): string[] {
  const result: string[] = [];
  const visit = (directory: string): void => {
    const absolute = contained(root, directory);
    if (!fs.existsSync(absolute)) return;
    if (!fs.statSync(absolute).isDirectory()) throw new Refused(`expected skill destination directory: ${directory}`);
    const seen = new Set<string>();
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const key = entry.name.normalize('NFC').toLowerCase();
      if (seen.has(key)) throw new Refused(`case-insensitive destination inventory collision: ${directory}/${entry.name}`);
      seen.add(key);
      const child = `${directory}/${entry.name}`;
      contained(root, child); // Checks every ancestor and the entry for links/junctions.
      if (entry.isSymbolicLink()) throw new Refused(`skill destination is a symlink or junction: ${child}`);
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile()) result.push(child.slice(name.length + 1));
      else throw new Refused(`unsupported skill destination entry: ${child}`);
    }
  };
  visit(name); return result;
}
function resolve(options: ManagedSkillsOptions) {
  const { root, scope } = anchor(options);
  const choices = readManagedSkillChoices({ root, scope });
  const selection = options.hosts === undefined ? choices?.hosts : selectedHosts(options.hosts);
  const chosen = selection ?? [];
  const custom = { ...choices?.destinations, ...options.destinations };
  destinations(custom);
  const names: Partial<Record<ManagedSkillHost, string>> = {};
  for (const host of chosen) names[host] = destination(root, host, custom[host]);
  validateDestinations(Object.values(names));
  return { root, scope, choices, chosen, names, inputRequired: selection === undefined || chosen.length === 0 };
}

/** Inspection proves bytes and ownership only. Host loading and invocation remain unverified. */
export function inspectManagedSkills(options: ManagedSkillsOptions = {}): ManagedSkillsInspection {
  const selected = resolve(options);
  const source = assembleManagedSkillExport(options);
  const { root, scope, choices, chosen, names, inputRequired } = selected;
  const installations = chosen.map(host => {
    const name = names[host]!; const record = receiptPath(host); const findings: string[] = [];
    assertExactCase(root, record);
    let receipt: ManagedSkillReceipt | null = null;
    let state: ManagedSkillInstallation['state'];
    const bytes = fileBytes(root, record);
    const actual = inventory(root, name);
    if (bytes !== null) {
      try {
        receipt = validateReceipt(parse(bytes, record), root, scope, host, name);
        const manifestBytes = fileBytes(root, `${name}/assets/manifest.json`);
        if (manifestBytes && digest(manifestBytes) === receipt.exportManifestHash) {
          const manifest = parse(manifestBytes, 'owned export manifest');
          const owned = Object.fromEntries(Object.entries(receipt.files).filter(([file]) => file !== 'assets/manifest.json'));
          if (!object(manifest) || manifest.product !== 'stavel' || manifest.framework_version !== receipt.frameworkVersion || manifest.profile_version !== receipt.profileVersion || jsonText(manifest.files) !== jsonText(owned)) throw new Refused('receipt owned-file inventory disagrees with its unchanged export manifest');
        }
      }
      catch (error) { findings.push((error as Error).message); }
      if (!receipt || findings.length) { receipt = null; state = 'conflict'; }
      else {
        for (const [file, hash] of Object.entries(receipt.files)) {
          if (fileHash(root, `${name}/${file}`) !== hash) findings.push(`owned file modified or missing: ${file}`);
        }
        state = findings.length ? 'conflict' : receipt.sourceFingerprint === source.fingerprint ? 'ready' : 'stale';
      }
    } else if (fs.existsSync(contained(root, name))) {
      state = actual.includes('assets/manifest.json') ? 'legacy' : 'foreign';
      findings.push('no managed ownership receipt; explicit import is not supported');
    } else state = 'missing';
    const additions = actual.filter(file => !receipt || !Object.hasOwn(receipt.files, file));
    return { host, destination: name, absoluteDestination: contained(root, name), receiptPath: record, state, receipt, findings, additions, discovery: 'unverified' as const, invocation: 'unverified' as const };
  });
  let recovery: ManagedSkillsInspection['recovery'] = null;
  const lockBytes = fileBytes(root, '.stavel/runtime/writer.lock');
  if (lockBytes) {
    const lock = parse(lockBytes, 'writer lock');
    if (object(lock) && lock.kind === 'migration' && typeof lock.journal === 'string' && typeof lock.planId === 'string') {
      recovery = { journal: relativeName(lock.journal), planId: lock.planId, managedPlanAvailable: false };
      try { const retained = readManagedSkillsRecovery({ root, journal: recovery.journal }); if (retained.plan.id !== lock.planId) throw new Refused('writer identity does not match managed recovery journal'); recovery.managedPlanAvailable = true; }
      catch (error) { recovery.finding = `Managed journal recovery context is unavailable: ${(error as Error).message}`; }
    }
  }
  return { root, scope, sourceRoot: source.root, frameworkVersion: source.version, sourceFingerprint: source.fingerprint, hosts: chosen, inputRequired, choicesPath, choices, installations, recovery, notes: ['File integrity does not prove host discovery or a successful skill invocation.', 'Other host-managed, enterprise or plugin installations and their effective precedence are not queried.'] };
}
function older(version: string, previous: string): boolean {
  const a = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(version), b = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(previous);
  if (!a || !b) return version !== previous;
  for (let i = 1; i <= 3; i++) { if (+a[i] < +b[i]) return true; if (+a[i] > +b[i]) return false; }
  // A changed prerelease identity needs explicit review; build metadata alone does not change precedence.
  return version.split('+')[0] !== previous.split('+')[0];
}
function seal(plan: ManagedSkillsPlan): string { return digest(jsonText({ ...plan, id: '' })); }
export function planManagedSkills(options: ManagedSkillsOptions & { operation: 'install' | 'update' | 'remove'; alignment: Alignment; saveChoices?: boolean; allowDowngrade?: boolean }): ManagedSkillsPlan {
  if (!['install', 'update', 'remove'].includes(options.operation)) throw new Refused('unsupported managed skill operation');
  const inspection = inspectManagedSkills(options);
  if (inspection.inputRequired) throw new Refused('managed skill host selection is input-required; choose codex and/or claude-code explicitly');
  if (inspection.recovery) throw new Refused(`managed operation is interrupted; use explicit recovery: ${inspection.recovery.journal}`);
  const source = assembleManagedSkillExport(options);
  if (source.fingerprint !== inspection.sourceFingerprint) throw new Refused('managed skill source changed during planning');
  const inputs: Record<string, string | null> = { [choicesPath]: fileHash(inspection.root, choicesPath) };
  const changes: Array<{ path: string; content: Buffer | string | null; reason: string }> = [];
  const residuals: string[] = [];
  const names: Partial<Record<ManagedSkillHost, string>> = {};
  for (const item of inspection.installations) {
    names[item.host] = item.destination;
    inputs[item.receiptPath] = fileHash(inspection.root, item.receiptPath);
    for (const file of new Set([...item.additions, ...Object.keys(item.receipt?.files ?? {}), ...source.files.keys()])) inputs[`${item.destination}/${file}`] = fileHash(inspection.root, `${item.destination}/${file}`);
    if (options.operation === 'remove') {
      if (item.state === 'missing') continue;
      if (!item.receipt) throw new Refused(`cannot remove ${item.host}: ${item.state}; ownership is unproven`);
      const retained: Record<string, string> = {};
      for (const [file, hash] of Object.entries(item.receipt.files)) {
        const name = `${item.destination}/${file}`;
        if (fileHash(inspection.root, name) === hash) changes.push({ path: name, content: null, reason: 'remove unchanged managed skill file' });
        else { retained[file] = hash; residuals.push(name); }
      }
      residuals.push(...item.additions.map(file => `${item.destination}/${file}`));
      // Retain the original receipt when modified/missing owned files remain: future repair must not infer new ownership.
      if (!Object.keys(retained).length) changes.push({ path: item.receiptPath, content: null, reason: 'remove completed managed ownership receipt' });
      continue;
    }
    if (['conflict', 'foreign', 'legacy'].includes(item.state)) throw new Refused(`cannot ${options.operation} ${item.host}: ${item.state}; ${item.findings.join('; ')}`);
    if (options.operation === 'install' && item.state === 'stale') throw new Refused(`selected ${item.host} skill is stale; explicit update is required`);
    if (options.operation === 'update' && item.receipt && older(source.version, item.receipt.frameworkVersion) && !options.allowDowngrade) throw new Refused('managed skill downgrade requires explicit allowDowngrade');
    if (item.state === 'ready') continue;
    for (const file of item.additions) if (source.files.has(file)) throw new Refused(`new managed asset collides with a user addition: ${item.destination}/${file}`);
    for (const [file, content] of source.files) changes.push({ path: `${item.destination}/${file}`, content, reason: 'materialize complete managed skill export' });
    for (const file of Object.keys(item.receipt?.files ?? {})) if (!source.files.has(file)) changes.push({ path: `${item.destination}/${file}`, content: null, reason: 'remove unchanged retired managed asset' });
    const receipt: ManagedSkillReceipt = { product: 'stavel', schemaVersion: 1, adapterVersion: 1, host: item.host, scope: inspection.scope, root: inspection.scope === 'project' ? '.' : inspection.root, destination: item.destination, frameworkVersion: source.version, profileVersion: source.profileVersion, sourceRoot: inspection.scope === 'project' ? `content-sha256:${source.fingerprint}` : source.root, sourceFingerprint: source.fingerprint, exportManifestHash: digest(source.files.get('assets/manifest.json')!), runtime: 'bundled', operationId: digest(jsonText({ source: source.fingerprint, destination: item.destination, before: inputs[item.receiptPath] })), files: Object.fromEntries([...source.files].map(([name, bytes]) => [name, digest(bytes)])) };
    changes.push({ path: item.receiptPath, content: jsonText(receipt), reason: 'record complete managed skill ownership and matching bundled runtime' });
  }
  if (options.saveChoices) {
    const choices: ManagedSkillChoices = { product: 'stavel', schemaVersion: 1, scope: inspection.scope, hosts: inspection.hosts, destinations: names };
    changes.push({ path: choicesPath, content: jsonText(choices), reason: 'save explicitly selected managed skill host choices' });
  }
  const plan = mutationPlan({ root: inspection.root, alignment: options.alignment, changes, inputs, version: source.version });
  const sourceNames = Object.keys(source.inputs).map(name => contained(source.root, name).toLowerCase());
  for (const operation of options.operation === 'remove' ? [] : plan.operations) {
    const output = contained(inspection.root, operation.path).toLowerCase();
    if (sourceNames.some(name => name === output || name.startsWith(`${output}${path.sep}`))) throw new Refused(`managed destination would replace selected package source: ${operation.path}`);
  }
  const result: ManagedSkillsPlan = { kind: 'stavel-managed-skills-plan', schemaVersion: 1, id: '', root: inspection.root, sourceRoot: source.root, sourceInputs: source.inputs, sourceFingerprint: source.fingerprint, request: { scope: inspection.scope, hosts: inspection.hosts, destinations: names, operation: options.operation, saveChoices: !!options.saveChoices, allowDowngrade: !!options.allowDowngrade }, inspection, plan, residuals };
  result.id = seal(result); return result;
}
function validateWrapper(wrapper: ManagedSkillsPlan): void {
  keys(wrapper, ['kind', 'schemaVersion', 'id', 'root', 'sourceRoot', 'sourceInputs', 'sourceFingerprint', 'request', 'inspection', 'plan', 'residuals'], 'managed skill plan');
  if (wrapper.kind !== 'stavel-managed-skills-plan' || wrapper.schemaVersion !== 1 || wrapper.id !== seal(wrapper)) throw new Refused('managed skill plan checksum/schema does not match; regenerate the preview');
  keys(wrapper.request, ['scope', 'hosts', 'destinations', 'operation', 'saveChoices', 'allowDowngrade'], 'managed skill request');
  const request = wrapper.request;
  if (!['user', 'project'].includes(request.scope) || !['install', 'update', 'remove'].includes(request.operation) || typeof request.saveChoices !== 'boolean' || typeof request.allowDowngrade !== 'boolean') throw new Refused('invalid managed skill request');
  selectedHosts(request.hosts); destinations(request.destinations);
  if (!request.hosts.length || Object.keys(request.destinations).sort().join('|') !== [...request.hosts].sort().join('|')) throw new Refused('managed plan destinations do not match selected hosts');
  if (targetRoot(wrapper.root) !== wrapper.root || targetRoot(wrapper.sourceRoot) !== wrapper.sourceRoot || wrapper.plan.root !== wrapper.root) throw new Refused('managed skill plan root identity mismatch');
  const names = request.hosts.map(host => destination(wrapper.root, host, request.destinations[host])); validateDestinations(names);
  if (!object(wrapper.sourceInputs) || !Object.keys(wrapper.sourceInputs).length) throw new Refused('missing managed source inputs');
  for (const [name, hash] of Object.entries(wrapper.sourceInputs)) { contained(wrapper.sourceRoot, name); if (hash !== null && !hashPattern.test(hash)) throw new Refused('invalid managed source digest'); }
  validatePlan(wrapper.plan);
  if (wrapper.plan.gitGuardActivation || wrapper.plan.operations.some(operation => operation.from || operation.kind === 'move')) throw new Refused('managed skill plan cannot contain unrelated effects');
  for (const operation of wrapper.plan.operations) {
    const allowed = names.some(name => operation.path.startsWith(`${name}/`)) || request.hosts.some(host => operation.path === receiptPath(host)) || (request.saveChoices && operation.path === choicesPath);
    if (!allowed) throw new Refused(`effect is outside selected managed skill destinations: ${operation.path}`);
  }
  if (!Array.isArray(wrapper.inspection.installations) || wrapper.inspection.root !== wrapper.root || wrapper.inspection.scope !== request.scope || wrapper.inspection.sourceFingerprint !== wrapper.sourceFingerprint) throw new Refused('invalid managed plan ownership inspection');
  for (const host of request.hosts) {
    const name = request.destinations[host]!;
    const prior = wrapper.inspection.installations.find(item => item.host === host);
    if (!prior || prior.destination !== name || prior.receiptPath !== receiptPath(host)) throw new Refused('managed plan is missing its original ownership inspection');
    const previous = prior.receipt ? validateReceipt(prior.receipt, wrapper.root, request.scope, host, name) : null;
    const receiptOperation = wrapper.plan.operations.find(operation => operation.path === receiptPath(host));
    let next: ManagedSkillReceipt | null = null;
    if (receiptOperation && receiptOperation.kind !== 'delete') {
      next = validateReceipt(parse(Buffer.from(receiptOperation.content!, 'base64'), 'planned receipt'), wrapper.root, request.scope, host, name);
      if (request.operation === 'remove' || next.sourceFingerprint !== wrapper.sourceFingerprint) throw new Refused('planned managed receipt has an unrelated source identity');
    }
    for (const operation of wrapper.plan.operations.filter(operation => operation.path.startsWith(`${name}/`))) {
      const file = operation.path.slice(name.length + 1);
      if (operation.kind === 'delete') {
        if (!previous || !Object.hasOwn(previous.files, file) || operation.beforeHash !== previous.files[file] || (request.operation !== 'remove' && next?.files[file])) throw new Refused(`deletion lacks unchanged prior managed ownership: ${operation.path}`);
      } else if (!next || next.files[file] !== operation.afterHash || (previous && Object.hasOwn(previous.files, file) && operation.beforeHash !== previous.files[file]) || ((!previous || !Object.hasOwn(previous.files, file)) && operation.beforeHash !== null)) throw new Refused(`write lacks complete managed receipt ownership: ${operation.path}`);
    }
    if (receiptOperation?.kind === 'delete' && (!previous || request.operation !== 'remove')) throw new Refused('receipt deletion lacks an explicit owned removal');
  }
}
function validateSource(wrapper: ManagedSkillsPlan): void {
  for (const [name, hash] of Object.entries(wrapper.sourceInputs)) if (fileHash(wrapper.sourceRoot, name) !== hash) throw new Refused(`managed skill source changed since preview: ${name}`);
  const source = assembleManagedSkillExport({ sourceRoot: wrapper.sourceRoot });
  if (source.fingerprint !== wrapper.sourceFingerprint || jsonText(source.inputs) !== jsonText(wrapper.sourceInputs)) throw new Refused('managed skill source inventory changed since preview');
}
/** Apply one anchor-root transaction. Separate user/project roots are separate outcomes. */
export function applyManagedSkills(wrapper: ManagedSkillsPlan, options: { dryRun?: boolean; failAfterOperations?: number; journalPath?: string } = {}): ReturnType<typeof applyPlan> {
  validateWrapper(wrapper); validateSource(wrapper); preflightPlan(wrapper.plan);
  // Regenerate semantic effects from current ownership and source, preventing a resealed generic child plan from bypassing the managed contract.
  const expected = planManagedSkills({ root: wrapper.root, scope: wrapper.request.scope, sourceRoot: wrapper.sourceRoot, hosts: wrapper.request.hosts, destinations: wrapper.request.destinations, operation: wrapper.request.operation, saveChoices: wrapper.request.saveChoices, allowDowngrade: wrapper.request.allowDowngrade, alignment: wrapper.plan.alignment });
  if (jsonText(expected.plan.operations) !== jsonText(wrapper.plan.operations) || jsonText(expected.plan.inputs) !== jsonText(wrapper.plan.inputs)) throw new Refused('managed skill effects no longer match the reviewed ownership plan');
  const { plan: ignoredPlan, ...managedPlan } = wrapper;
  return applyPlan(wrapper.plan, { ...options, recoveryContext: { kind: 'stavel-managed-skills-recovery', schemaVersion: 1, managedPlan } });
}
/** Read the exact sealed managed wrapper retained inside its locked, checksummed journal. */
export function readManagedSkillsRecovery(options: { root: string; journal: string }): ManagedSkillsPlan {
  const root = targetRoot(options.root);
  const { plan, recoveryContext } = readMigrationRecoveryContext({ root, journal: options.journal });
  keys(recoveryContext, ['kind', 'schemaVersion', 'managedPlan'], 'managed recovery context');
  if (recoveryContext.kind !== 'stavel-managed-skills-recovery' || recoveryContext.schemaVersion !== 1 || !object(recoveryContext.managedPlan) || Object.hasOwn(recoveryContext.managedPlan, 'plan')) throw new Refused('unsupported managed recovery context');
  const wrapper = { ...recoveryContext.managedPlan, plan } as unknown as ManagedSkillsPlan;
  validateWrapper(wrapper);
  if (wrapper.root !== root) throw new Refused('managed recovery context belongs to another root');
  return wrapper;
}
/** Recovery requires the original sealed wrapper and exact matching child journal. */
export function recoverManagedSkills(wrapper: ManagedSkillsPlan, options: { journal?: string; mode: 'resume' | 'rollback'; dryRun?: boolean }): ReturnType<typeof resumeMigration> {
  validateWrapper(wrapper);
  if (!['resume', 'rollback'].includes(options.mode)) throw new Refused('unsupported managed skill recovery mode');
  // An explicit removal may have already removed its own retained source bundle.
  // Its exact reviewed wrapper/journal owns resume bytes; no replacement source is applied.
  if (options.mode === 'resume' && wrapper.request.operation !== 'remove') validateSource(wrapper);
  const journal = relativeName(options.journal ?? `.stavel/journals/${wrapper.plan.id}.json`);
  const record = readJson<{ plan?: MigrationPlan }>(contained(wrapper.root, journal));
  if (jsonText(record.plan) !== jsonText(wrapper.plan)) throw new Refused('recovery journal does not match the reviewed managed skill plan');
  // This is a read-only identity preview; actual recovery additionally verifies every journal snapshot and current transition.
  if (options.dryRun) return { ok: true, state: `preview-${options.mode}` };
  return options.mode === 'resume' ? resumeMigration({ root: wrapper.root, journal }) : rollbackMigration({ root: wrapper.root, journal });
}

/** Explicit choices-only operation, still using the checked plan/journal boundary. */
export function planManagedSkillChoices(options: ManagedSkillsOptions & { alignment: Alignment }): MigrationPlan {
  const selected = resolve(options);
  if (options.hosts === undefined) throw new Refused('saving managed skill choices requires explicit hosts');
  if (!selected.chosen.length) throw new Refused('select at least one managed skill host');
  const choices: ManagedSkillChoices = { product: 'stavel', schemaVersion: 1, scope: selected.scope, hosts: selected.chosen, destinations: selected.names };
  return mutationPlan({ root: selected.root, alignment: options.alignment, changes: [{ path: choicesPath, content: jsonText(choices), reason: 'save explicitly selected managed skill choices' }] });
}
