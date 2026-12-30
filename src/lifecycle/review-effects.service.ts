import { guardUncheckedClosure } from '../work/closure-guard.service.js';
import type { MigrationPlan } from '../framework.types.js';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import { parseMarkdownWork } from '../work/markdown-record.service.js';
import { ownerReference } from '../work/references.service.js';
import { parse, plain } from '../work/work.schema.js';
import type { PacketManifest } from './lifecycle.types.js';
import { readPacketGraph } from './packet-graph.service.js';
import { evaluateDesignReview, requireDesignReview } from './review-policy.service.js';
import { guardPacketConsent } from './packet-consent.service.js';
import { parseExecution } from './execution-validation.service.js';

type Effect = { from?: string; path: string; content?: string | Buffer | null; encoding?: string };
const manifestName = 'packet.manifest.json';

export function guardReviewPlan(plan: MigrationPlan) {
  guardUncheckedClosure(plan.root, plan.operations);
  const input = plan.successorSelection?.input;
  const retained = input?.dispositions.some((d) => d.outcome === 'retained')
    ? input.predecessor
    : undefined;
  guardReviewEffects(plan.root, plan.operations, Object.keys(plan.inputs), retained);
}

// Recording a TASK disposition cannot advance a packet. Work guards validate the
// event and the writer still binds all sources and checks the original record.
function coordinationOnly(old: unknown, next: unknown) {
  if (
    !plain(old) ||
    !plain(next) ||
    next.workType !== 'task' ||
    (next.status ?? next.coordinationStatus) !== 'completed'
  )
    return false;
  const same = (record: Record<string, unknown>) => {
    const {
      history: _history,
      phase: _phase,
      status: _status,
      coordinationStatus: _coord,
      ...rest
    } = record;
    return rest;
  };
  return isDeepStrictEqual(same(old), same(next));
}

// Rediscover subjects from the actual effects. Saved plans cannot opt out via a flag.
export function guardReviewEffects(
  root: string,
  effects: Effect[],
  inputs: string[] = [],
  retained?: string,
) {
  const projected = new Map<string, Buffer | null>();
  const manifests = new Set<string>(retained ? [retained] : []);
  for (const effect of effects) if (effect.from) projected.set(effect.from, null);
  const add = (name: string) =>
    manifests.add(path.posix.join(path.posix.dirname(name), manifestName));
  for (const effect of effects) {
    const { path: name, content } = effect;
    const bytes =
      typeof content === 'string'
        ? Buffer.from(content, effect.encoding === 'base64' ? 'base64' : 'utf8')
        : (content ?? null);
    projected.set(name, bytes);
    if (!bytes) continue;
    if (name.endsWith('.md') && bytes.includes('<!-- stavel:work v1 -->')) {
      const raw = fileBytes(root, name)?.toString('utf8') ?? '';
      const text = bytes.toString('utf8');
      const before = parseMarkdownWork(raw, name),
        after = parseMarkdownWork(text, name);
      if (
        before &&
        after &&
        coordinationOnly(before.value, after.value) &&
        raw.slice(0, before.start) === text.slice(0, after.start) &&
        raw.slice(before.end) === text.slice(after.end)
      )
        continue;
      if (after?.value.packetFile) manifests.add(after.value.packetFile);
    }
    if (
      path.posix.basename(name) === manifestName ||
      /\/execution\/[^/]+\/[^/]+$/i.test(name) ||
      bytes.includes('<!-- stavel:execution')
    )
      add(name);
    if (!name.endsWith('.json') || !bytes.includes('"items"') || !bytes.includes('"capabilityId"'))
      continue;
    const record = parse(bytes, name);
    if (!Array.isArray(record.items)) continue;
    const original = fileBytes(root, name);
    const before = original ? parse(original, name).items : [];
    for (const item of record.items) {
      if (!plain(item) || typeof item.tracker !== 'string') continue;
      if (
        Array.isArray(before) &&
        before.some((old) => isDeepStrictEqual(old, item) || coordinationOnly(old, item))
      )
        continue;
      add(ownerReference(root, name, item.tracker));
    }
  }
  for (const name of inputs) {
    if (
      path.posix.basename(name) === manifestName &&
      effects.some((e) => path.posix.dirname(e.path) === path.posix.dirname(name))
    )
      manifests.add(name);
  }
  for (const name of manifests) {
    const bytes = projected.has(name) ? projected.get(name) : fileBytes(root, name);
    if (!bytes) continue;
    const m = parse(bytes, name) as unknown as PacketManifest;
    if (!m.review || !m.designs) throw new Refused('invalid review subject: ' + name);
    if (
      m.archive &&
      projected.has(name) &&
      projected.get(m.archive.sourceHome + '/' + manifestName) === null
    )
      continue;
    if (m.schemaVersion === 2 && m.plan) {
      const plan = projected.has(m.plan) ? projected.get(m.plan) : fileBytes(root, m.plan);
      if (!plan) throw new Refused('missing canonical review plan');
      m.slices = readPacketGraph(plan.toString('utf8'), m.plan);
    }
    requireDesignReview(evaluateDesignReview(root, m, projected));
    if (
      !m.archive &&
      m.slices.some((s) => {
        const bytes = projected.get(s.path);
        return (
          bytes &&
          ['in-progress', 'complete'].includes(
            parseExecution(bytes.toString('utf8'), m.id, s.id).status,
          )
        );
      })
    )
      guardPacketConsent(root, name, m, projected);
  }
}
