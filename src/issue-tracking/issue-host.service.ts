import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { Refused, digest, jsonText } from '../filesystem/filesystem.service.js';
import type { IssueDestination, IssuePolicy } from '../configuration/issue-policy.types.js';
import { validateIssuePolicy } from '../configuration/issue-policy.service.js';
import { associationContext } from './association-projection.service.js';
import { requireKeys } from './association-identity.service.js';
import type {
  IssueDiscovery,
  IssueRead,
  IssueReadHost,
  IssueRoute,
  IssueSelection,
} from './issue-exchange.types.js';

export const hashValue = (v: unknown) => digest(jsonText(v));
export function label(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9_@.:-]{0,159}$/i.test(value))
    throw new Refused('invalid issue exchange identity');
}

export function selection(options: IssueDiscovery) {
  label(options.audience);
  if (!['idea', 'task', 'defect'].some((kind) => kind === options.workflow))
    throw new Refused('unsupported issue workflow');
  const context = associationContext(options);
  const policy: IssuePolicy = context.resolution.config.workflow?.issueTracking ?? {};
  validateIssuePolicy(policy);
  const named = options.destination;
  if (
    named !== undefined &&
    !(typeof named === 'string' && /^[a-z0-9_-]+:[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(named))
  )
    label(named);
  const kind = policy[options.workflow];
  const selected =
    named && kind?.destinations?.includes(named) ? policy.destinations?.[named] : undefined;
  const legacy =
    kind?.provider && kind.project && named === kind.provider + ':' + kind.project
      ? {
          provider: kind.provider,
          project: kind.project,
          instance: kind.provider === 'github' ? 'github.com' : '',
        }
      : undefined;
  const dest: IssueDestination | undefined = selected ?? legacy;
  const state =
    kind?.enabled === false
      ? 'disabled'
      : kind?.enabled !== true
        ? 'unanswered'
        : !dest
          ? 'unselected'
          : 'selected';
  return {
    context,
    policy,
    dest,
    state,
    policyDigest: hashValue({
      root: context.root,
      scope: options.scope,
      workflow: options.workflow,
      destination: named,
      inputs: context.resolution.inputs,
      policy,
    }),
  };
}

function describe(host?: IssueReadHost) {
  try {
    const result = host?.describe() ?? [];
    if (!Array.isArray(result) || result.length > 32) return [];
    return result.filter((r) => {
      try {
        label(r.binding);
        label(r.version);
        return r.capability === 'issue.read' || r.capability === 'issue.list';
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }
}

export function executableHash(file: string) {
  const fd = fs.openSync(file, 'r');
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > 256 * 1024 * 1024 || !stat.size) throw new Error();
    const data = Buffer.alloc(65536),
      hash = createHash('sha256');
    let position = 0;
    while (position < stat.size) {
      const count = fs.readSync(fd, data, 0, Math.min(stat.size - position, data.length), position);
      if (!count) throw new Error();
      hash.update(data.subarray(0, count));
      position += count;
    }
    if (fs.fstatSync(fd).size !== position) throw new Error();
    return hash.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

export function qualify(
  root: string,
  destination: IssueDestination,
  capability: IssueRead,
  audience: string,
  host?: IssueReadHost,
) {
  const binding = destination.bindings?.[capability];
  if (!binding) throw new Refused('unbound operation');
  const found = describe(host).filter((r) => r.binding === binding && r.capability === capability);
  if (found.length !== 1)
    throw new Refused(found.length ? 'ambiguous capability' : 'selected host unavailable');
  const route: IssueRoute = structuredClone(found[0]);
  try {
    requireKeys(route, [
      'schemaVersion',
      'binding',
      'capability',
      'version',
      'executable',
      'sha256',
      'provider',
      'instance',
      'project',
      'repositoryId',
      'principal',
      'audience',
      'credentialScope',
      'guarantees',
    ]);
    requireKeys(route.guarantees, [
      'pagination',
      'stableIds',
      'bounded',
      'noRedirects',
      'isolated',
    ]);
    for (const id of [route.repositoryId, route.principal, route.credentialScope]) label(id);
    const proof = route.guarantees;
    if (
      route.schemaVersion !== 1 ||
      route.audience !== audience ||
      route.provider !== destination.provider ||
      route.instance !== destination.instance ||
      route.project !== destination.project ||
      proof.bounded !== true ||
      proof.noRedirects !== true ||
      proof.isolated !== true ||
      proof.stableIds !== true ||
      (capability === 'issue.list' && proof.pagination !== true)
    )
      throw Error();
    // Only the trusted mediator invokes this tool. The target never supplies an executable path.
    const file = fs.realpathSync.native(route.executable);
    const local = path.relative(fs.realpathSync.native(root), file);
    if (
      !path.isAbsolute(route.executable) ||
      file !== route.executable ||
      !(path.isAbsolute(local) || local.startsWith('..' + path.sep)) ||
      !fs.statSync(file).isFile() ||
      executableHash(file) !== route.sha256
    )
      throw Error();
  } catch {
    throw new Refused('unqualified tool identity, guarantees, scope or audience');
  }
  return route;
}

export function discoverIssueTools(options: IssueDiscovery, host?: IssueReadHost) {
  requireKeys(options, ['root', 'sourceRoot', 'scope', 'audience', 'destination', 'workflow']);
  const { context, dest, state, policyDigest, policy } = selection(options);
  const candidates = (state === 'disabled' ? [] : describe(host)).map(
    ({ binding, capability, version }) => ({
      binding,
      capability,
      version,
    }),
  );
  const operations = (['issue.list', 'issue.read'] as const).map((capability) => {
    const binding = dest?.bindings?.[capability];
    let qualification: string = state;
    if (dest && state === 'selected')
      try {
        qualify(context.root, dest, capability, options.audience, host);
        qualification = 'qualified';
      } catch (error) {
        qualification = error instanceof Refused ? error.message : 'unknown';
      }
    return { capability, binding, qualification, dispatch: false };
  });
  const kind = policy[options.workflow];
  const ids =
    kind?.destinations ??
    (kind?.project && kind.provider ? [kind.provider + ':' + kind.project] : []);
  const routes: Array<{ destination: string; operations: typeof operations }> = options.destination
    ? []
    : ids.map((destination) => ({
        destination,
        operations: discoverIssueTools({ ...options, destination }, host).operations,
      }));
  return {
    state,
    candidates,
    operations,
    routes,
    policyDigest,
    available: candidates.length > 0,
    manual: true,
    dispatch: false,
  };
}

export function authorizeRead(
  host: IssueReadHost,
  options: IssueSelection,
  dest: IssueDestination,
  route: IssueRoute,
  effect: IssueRead | 'local.import',
  digest: string,
) {
  const current = qualify(options.root, dest, route.capability, options.audience, host);
  if (hashValue(current) !== hashValue(route)) throw new Refused('read binding changed');
  let granted = false;
  try {
    granted = host.authorize({ effect, digest, route: structuredClone(route) }) === true;
  } catch {
    /* no fallback */
  }
  if (!granted) throw new Refused('trusted host denied requested effect');
  if (
    hashValue(qualify(options.root, dest, route.capability, options.audience, host)) !==
    hashValue(route)
  )
    throw new Refused('trusted tool authority changed before dispatch');
}
