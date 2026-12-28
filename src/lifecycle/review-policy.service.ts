import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { ownerReference } from '../work/references.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { parseMarkdownWork } from '../work/markdown-record.service.js';
import { capability, parse } from '../work/work.schema.js';
import { meaningful, plain, sha256, parseExecution } from './execution-validation.service.js';
import type { PacketManifest } from './lifecycle.types.js';

type Preview = Map<string, Buffer | null>;
type Decision = {
  rule: 'design-review';
  disposition: 'selection' | 'review' | 'exception' | 'blocked';
  provenance: string;
  grant?: string;
  receipt?: PacketManifest['review']['receipt'];
  exception?: { reason: string; safeguards: string; residualRisk: string };
  subject?: string;
  blockers: string[];
  nextAction: string;
};
const required = 'required-for-substantial';
const insist = (ok: unknown, reason: string) => {
  if (!ok) throw new Refused(reason);
};

function local(root: string, scope: string, preview: Preview) {
  const homes = ['stavel.config.json', '.stavel-config/stavel.config.json'];
  if (homes.some((name) => preview.has(name)))
    throw new Refused('separate review policy changes from packet effects');
  if (
    !fileBytes(root, 'stavel.config.json') &&
    !fileBytes(root, '.stavel-config/stavel.config.json')
  )
    return {};
  const distribution = locateDistribution();
  const resolution = resolveRepositoryConfiguration({
    root,
    scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  // Archive can rebase provenance in the decisions topic. It cannot change policy or values.
  const topic = resolution.layout?.topics.decisions;
  for (const name of Object.keys(resolution.inputs)) {
    if (!preview.has(name)) continue;
    if (topic && name === '.stavel-config/' + topic) {
      const stable = (bytes: Buffer) => {
        const data = parse(bytes, name);
        if (!Array.isArray(data.decisions)) throw new Refused('invalid decisions topic');
        return {
          ...data,
          decisions: data.decisions.map(
            ({ source: _source, referenceHistory: _history, ...value }) => value,
          ),
        };
      };
      if (isDeepStrictEqual(stable(fileBytes(root, name)!), stable(get(root, name, preview))))
        continue;
    }
    throw new Refused('separate review policy changes from packet effects');
  }
  return resolution.config.workflow?.review ?? {};
}

// Trust comes from the invoking runner, never from packet input or an adopter profile.
export function protectedReviewAuthority(root: string, preview: Preview = new Map()) {
  const name = process.env.STAVEL_REVIEW_AUTHORITY;
  if (name === undefined) return;
  if (!path.isAbsolute(name))
    throw new Refused('review authority requires an absolute external file');
  const folder = targetRoot(path.dirname(name));
  const relative = path.relative(root, path.join(folder, path.basename(name)));
  insist(
    relative.startsWith('..' + path.sep) || path.isAbsolute(relative),
    'candidate cannot supply review authority',
  );
  const file = contained(folder, path.basename(name));
  insist(
    fs.existsSync(file) && fs.statSync(file).nlink === 1,
    'unavailable or linked review authority',
  );
  const bytes = fileBytes(folder, path.basename(name));
  if (!bytes) throw new Refused('protected review authority unavailable');
  const authority = parse(bytes, 'protected review authority');
  const text = new TextDecoder('utf8', { fatal: true }).decode(bytes);
  const keys = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
  insist(keys(text) === keys(JSON.stringify(authority)), 'ambiguous protected review authority');
  const { policy, grants } = authority;
  if (
    !plain(policy) ||
    policy.version !== 1 ||
    policy.repository !== root ||
    !plain(policy.controls) ||
    !Object.keys(policy.controls).length ||
    !Array.isArray(policy.grantors) ||
    !policy.grantors.every(meaningful) ||
    !Array.isArray(grants) ||
    typeof policy.allowTaskException !== 'boolean' ||
    ![required, 'recommended-for-substantial', 'none'].includes(String(policy.design)) ||
    typeof policy.design !== 'string'
  )
    throw new Refused('unsupported protected review policy or repository');
  for (const [file, hash] of Object.entries(policy.controls)) {
    insist(
      sha256(hash) &&
        fileHash(root, file) === hash &&
        (!preview.has(file) ||
          (digest(preview.get(file) ?? '') === hash && preview.get(file) !== null)),
      'protected review control changed: ' + file,
    );
  }
  return { policy, grants, grantors: policy.grantors, digest: digest(jsonText(policy)) };
}

function get(root: string, name: string, preview: Preview) {
  const bytes = preview.has(name) ? preview.get(name) : fileBytes(root, name);
  if (!bytes) throw new Refused('missing design review input: ' + name);
  return bytes;
}

// Bind the actual rendered scope, excluding only evolving execution results.
export function designReviewSubject(root: string, m: PacketManifest, preview: Preview = new Map()) {
  const hash = (name: string) => digest(get(root, name, preview));
  return digest(
    jsonText({
      repository: targetRoot(root),
      owner: m.ownerPath,
      packet: m.id,
      designs: m.designs,
      plan: m.plan ? { path: m.plan, sha256: hash(m.plan) } : null,
      prerequisites: m.prerequisiteEvidence,
      slices: m.slices.map(({ id, path, dependencies }) => {
        const text = get(root, path, preview).toString('utf8');
        const blocks = [...text.matchAll(/<!-- stavel:execution\s*\n([\s\S]*?)\n-->/g)];
        if (blocks.length !== 1) throw new Refused('unknown execution scope: ' + path);
        const state = parseExecution(text, m.id, id);
        const checks = state.checks.map((c) => ({
          id: c.id,
          required: c.required,
          description: c.description,
        }));
        return { id, path, dependencies, checks, body: digest(text.replace(blocks[0]![0], '')) };
      }),
    }),
  );
}

function task(root: string, grant: Record<string, unknown>, preview: Preview, m: PacketManifest) {
  if (!meaningful(grant.task) || !meaningful(grant.owner) || !meaningful(grant.statusFile))
    throw new Refused('grant requires a verified TASK owner');
  const name = grant.statusFile;
  const bytes = get(root, name, preview);
  const source = name.endsWith('.md')
    ? parseMarkdownWork(bytes.toString('utf8'), name)?.value
    : parse(bytes, name);
  if (!source) throw new Refused('missing TASK record');
  const items = name.endsWith('.md')
    ? undefined
    : capability(source, name, grant.owner, { target: root }).items;
  const matches = Array.isArray(items)
    ? items.filter((i) => plain(i) && i.id === grant.task)
    : [source];
  const item = matches[0];
  insist(
    matches.length === 1 &&
      item?.workType === 'task' &&
      meaningful(item.mode) &&
      !['IDEA', 'DEFECT'].includes(item.mode) &&
      item.id === grant.task &&
      (Array.isArray(items) ? source.capabilityId : item.ownerId) === grant.owner &&
      (!item.packetFile ||
        item.packetFile === path.posix.join(path.posix.dirname(m.macro), 'packet.manifest.json')) &&
      (!item.tracker ||
        (typeof item.tracker === 'string' &&
          ownerReference(root, name, item.tracker) === m.macro)) &&
      (!m.selection ||
        (m.selection.itemId === item.id &&
          m.selection.capabilityId === grant.owner &&
          m.selection.statusFile === name)),
    'grant does not identify a verified TASK in this owner',
  );
}

export function instant(value: unknown) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString() !== value.replace(/(?<!\.\d{3})Z$/, '.000Z')
  )
    throw new Refused('invalid review validity interval');
  return Date.parse(value);
}

export function evaluateDesignReview(
  rootValue: string,
  m: PacketManifest,
  preview: Preview = new Map(),
  requested?: unknown,
  preparing = false,
): Decision {
  const result: Decision = {
    rule: 'design-review',
    disposition: 'blocked',
    provenance: 'repository',
    blockers: [],
    nextAction:
      'Supply actual reviewed design evidence or ask the protected policy owner to requalify.',
  };
  try {
    const root = targetRoot(rootValue);
    const trusted = protectedReviewAuthority(root, preview);
    if (trusted) result.provenance = 'protected:' + trusted.digest;
    const effective = local(root, m.ownerPath, preview);
    if (!plain(effective) || (requested !== undefined && !plain(requested)))
      throw new Refused('invalid review policy');
    const configured = plain(requested) ? requested : effective;
    const strict = [effective.design, configured.design, trusted?.policy.design].includes(required);
    const review = m.review;
    if (!['accepted-design', 'task-exception', 'design-selection'].includes(review.kind))
      throw new Refused('unknown review kind');
    if (review.receipt && !trusted) throw new Refused('protected review authority unavailable');
    if (trusted?.policy.design === required && effective.design !== required)
      throw new Refused('protected review policy relaxation requires separate approval');
    if (review.kind === 'design-selection' && !strict && !review.receipt)
      result.disposition = 'selection';
    else if (review.kind === 'accepted-design' && !trusted) result.disposition = 'review';
    else {
      if (review.kind === 'task-exception')
        insist(
          effective.allowTaskException === true &&
            configured.allowTaskException === true &&
            trusted?.policy.allowTaskException === true,
          'task exception requires explicit permission and protected authority',
        );
      if (!trusted)
        throw new Refused(
          'repository policy requires actual design review or an explicit task exception for this scope',
        );
      const subject = (result.subject = designReviewSubject(root, m, preview));
      const refusal = 'no unique protected decision for subject ' + subject;
      const matches = trusted.grants.filter(
        (g) =>
          plain(g) && g.subject === subject && g.kind === review.kind && g.source === review.source,
      );
      if (matches.length !== 1) throw new Refused(refusal);
      const grant = matches[0];
      const now = Date.now();
      insist(
        meaningful(grant.id) &&
          trusted.grants.filter((g) => g?.id === grant.id).length === 1 &&
          grant.rule === result.rule &&
          grant.stage === 'DESIGN' &&
          grant.policy === trusted.digest &&
          grant.revoked === false &&
          meaningful(grant.requester) &&
          grant.requester === process.env.STAVEL_REVIEW_REQUESTER &&
          trusted.grantors.includes(grant.grantor) &&
          instant(grant.from) <= now &&
          now < instant(grant.until),
        'stale, revoked or unauthorized protected review decision',
      );
      insist(sha256(review.sha256) && grant.sha256 === review.sha256, 'unverified decision source');
      const receipt = { grant: grant.id, subject, sha256: digest(jsonText(grant)) };
      if ((!preparing || review.receipt) && !isDeepStrictEqual(review.receipt, receipt))
        throw new Refused('protected grant changed or unbound. Requalify the recorded decision');
      result.receipt = receipt;
      if (review.kind === 'task-exception') {
        task(root, grant, new Map(), m);
        if (preview.has(grant.statusFile)) task(root, grant, preview, m);
        insist(
          meaningful(grant.reason) &&
            meaningful(grant.safeguards) &&
            meaningful(grant.residualRisk) &&
            digest(get(root, review.source, preview)) === grant.sha256,
          'task exception requires a retrievable scoped decision, reason, safeguards and residual risk',
        );
        result.exception = {
          reason: grant.reason,
          safeguards: grant.safeguards,
          residualRisk: grant.residualRisk,
        };
        result.disposition = 'exception';
      } else if (review.kind === 'design-selection') {
        insist(
          grant.impact === 'small' &&
            m.slices.length === 1 &&
            m.designs.length === 1 &&
            !m.slices[0]!.dependencies.length,
          'repository policy requires actual design review for substantial or uncertain scope',
        );
        result.disposition = 'selection';
      } else result.disposition = 'review';
      result.grant = grant.id;
    }
    result.nextAction = 'Verify plan confirmation and execution authority separately.';
  } catch (error) {
    result.blockers.push((error as Error).message);
  }
  return result;
}

export function sealDesignReview(
  root: string,
  manifest: PacketManifest,
  contents: Map<string, string>,
  requested?: unknown,
) {
  const proposed = new Map([...contents].map(([file, text]) => [file, Buffer.from(text)]));
  const decision = evaluateDesignReview(root, manifest, proposed, requested, true);
  requireDesignReview(decision);
  if (decision.receipt) manifest.review.receipt = decision.receipt;
}

export function requireDesignReview(decision: Decision) {
  if (decision.disposition === 'blocked')
    throw new Refused(decision.blockers.join(', ') + '. ' + decision.nextAction);
}
