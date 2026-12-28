import { placeholder } from '../artifact/role-observation.service.js';
import { Refused, jsonText, relativeName } from '../filesystem/filesystem.service.js';
import {
  requireAuthority,
  type resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import { plain } from '../work/work.schema.js';
import {
  headingContent,
  type referenceCollector,
  resolveLegacyTarget,
  uniqueHeading,
} from './legacy-references.service.js';
import type {
  LegacyBinding,
  LegacyInterpretation,
  LegacyReference,
  LegacyWork,
} from './legacy-inventory.types.js';

export const interpretationScope = (scope?: string) =>
  scope === undefined || scope === 'repository' ? '.' : scope;

type Metadata = ReturnType<typeof resolveDocumentMetadata>;
type Context = {
  scan: ReturnType<typeof referenceCollector>;
  texts: Map<string, string>;
  metadata: Map<string, Metadata>;
  inputs: Record<string, string | null>;
  work: LegacyWork[];
  byRecord: Map<string, string[]>;
  scope?: string;
  tentative?: { carrier: string; binding: LegacyBinding };
};
type Claim = { review: LegacyInterpretation; row: Record<string, string>; file: string };

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Refused(message);
}

function fields(value: unknown, keys: string): asserts value is Record<string, unknown> {
  check(
    plain(value) &&
      Object.keys(value).length === keys.split(' ').length &&
      keys.split(' ').every((k) => Object.hasOwn(value, k)),
    'invalid interpretation fields',
  );
}
function nonempty(x: unknown): x is string {
  return typeof x === 'string' && x.trim() !== '' && x.trim() === x && !/[\r\n\0]/.test(x);
}

function section(text: string, anchor: string) {
  const body = headingContent(text, anchor)?.trim();
  const block = body && /^```json\r?\n([\s\S]+)\r?\n```$/.exec(body);
  check(block, 'require a unique decision heading containing only one JSON block');
  // Count separators outside strings. JSON.parse otherwise keeps the last copy of a duplicate key.
  let count = block[1].replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length - 1;
  const data: unknown = JSON.parse(block[1], (_, v) => {
    if (plain(v)) count -= Object.keys(v).length;
    return v;
  });
  check(!count, 'duplicate interpretation key');
  fields(data, 'schemaVersion scope carrier authority references owners');
  return data;
}

function decision(ctx: Context, carrier: LegacyWork, binding: unknown) {
  fields(binding, 'ref sha256 authority');
  check(
    nonempty(binding.ref) &&
      nonempty(binding.authority) &&
      !placeholder(binding.authority) &&
      !/^(?:unknown|false|true|none|n\/a|pending|accepted)$/i.test(binding.authority),
    'require attributable interpretation authority',
  );
  const [file, anchor, ...extra] = binding.ref.split('#');
  const info = ctx.metadata.get(file);
  check(
    info &&
      nonempty(anchor) &&
      !extra.length &&
      relativeName(file) === file &&
      file !== carrier.record &&
      file !== carrier.sourceFile &&
      !ctx.byRecord.has(file) &&
      info.data.kind === 'decision' &&
      info.data.state === 'accepted' &&
      nonempty(info.data.owner) &&
      binding.sha256 === ctx.inputs[file],
    'missing, stale, unaccepted or circular interpretation decision',
  );
  requireAuthority(info);
  const data = section(ctx.texts.get(file)!, anchor);
  check(
    data.schemaVersion === 1 &&
      data.scope === interpretationScope(ctx.scope) &&
      data.carrier === carrier.id &&
      data.authority === binding.authority &&
      Array.isArray(data.references) &&
      Array.isArray(data.owners) &&
      data.references.length + data.owners.length > 0,
    'interpretation version, scope, authority, carrier or entries invalid',
  );
  function rows(values: unknown[], keys: string) {
    return values.map((value) => {
      fields(value, keys);
      check(Object.values(value).every(nonempty), 'invalid interpretation entry');
      return value as Record<string, string>;
    });
  }
  return {
    file,
    references: rows(data.references, 'id from schema field workId raw base target sha256'),
    owners: rows(data.owners, 'source sha256 owner workId capabilityId'),
  };
}

function readClaims(ctx: Context, reviews: LegacyInterpretation[]) {
  const references: Claim[] = [],
    owners: Claim[] = [];
  for (const carrier of ctx.work) {
    const tentative = ctx.tentative?.carrier === carrier.id;
    const { item } = carrier;
    const history = (item.history ?? []).filter(
      (e) => plain(e) && plain(e.changes) && Object.hasOwn(e.changes, 'legacyInterpretation'),
    );
    if (!tentative && !Object.hasOwn(item, 'legacyInterpretation') && !history.length) continue;
    const review: LegacyInterpretation = { carrier: carrier.id, applied: 0, findings: [] };
    reviews.push(review);
    try {
      const last = history.at(-1);
      const binding = tentative ? ctx.tentative!.binding : item.legacyInterpretation;
      check(
        ctx.work.filter((w) => w.id.toLowerCase() === carrier.id.toLowerCase()).length === 1,
        'ambiguous interpretation carrier',
      );
      check(
        tentative ||
          (plain(last) &&
            last.operation === 'update' &&
            (item.workType !== 'task' ||
              (plain(binding) &&
                last.source === binding.authority &&
                plain(last.prior) &&
                last.prior.status === 'active')) &&
            plain(last.changes) &&
            Object.keys(last.changes).length === 1 &&
            jsonText(last.changes.legacyInterpretation) === jsonText(binding)),
        'interpretation binding missing or inconsistent with work history',
      );
      // A superseded decision is historical proof, never a second active interpretation.
      for (const event of tentative ? history : history.slice(0, -1)) {
        check(plain(event) && plain(event.changes), 'missing prior interpretation event');
        const prior = event.changes.legacyInterpretation;
        fields(prior, 'ref sha256 authority');
        check(
          nonempty(prior.ref) &&
            nonempty(prior.sha256) &&
            ctx.inputs[prior.ref.split('#')[0]] === prior.sha256,
          'missing or changed superseded interpretation decision',
        );
      }
      const data = decision(ctx, carrier, binding);
      for (const row of data.references) references.push({ review, row, file: data.file });
      for (const row of data.owners) owners.push({ review, row, file: data.file });
    } catch (e) {
      review.findings.push((e as Error).message);
    }
  }
  return { references, owners };
}

function approvedReference(ctx: Context, { file, row }: Claim) {
  const { scan, metadata, texts, inputs, work } = ctx;
  const edges = scan.edges.filter((e) => e.id === row.id);
  const edge = edges[0];
  check(
    edges.length === 1 &&
      scan.ambiguous.has(edge) &&
      edge.from === row.from &&
      edge.schema === row.schema &&
      edge.field === row.field &&
      edge.workId === row.workId &&
      edge.raw === row.raw &&
      work.filter((w) => w.id.toLowerCase() === edge.workId!.toLowerCase()).length === 1,
    'stale or ambiguous interpretation occurrence',
  );
  const { base, raw } = row;
  check(
    (base === 'repository' || base === 'document') &&
      !/[?\\]/.test(raw) &&
      !/^(?:\/|[a-z]+:)/i.test(raw) &&
      !/%(?:2f|5c|2e|00)/i.test(raw),
    'invalid interpreted reference base or path',
  );
  const { target, anchor } = resolveLegacyTarget(edge.from, raw, base);
  const info = metadata.get(target);
  check(
    target === row.target &&
      target !== file &&
      target !== edge.from &&
      inputs[target] === row.sha256 &&
      info &&
      ['story', 'requirements', 'req'].includes(String(info.data.kind)) &&
      (!anchor || uniqueHeading(texts.get(target)!, anchor)),
    'stale or invalid interpretation target or anchor',
  );
  requireAuthority(info);
  return { ...edge, base, target, anchor, interpreted: true } as LegacyReference;
}

export function prepareInterpretations(ctx: Context) {
  const reviews: LegacyInterpretation[] = [];
  const { references, owners } = readClaims(ctx, reviews);
  const { scan } = ctx;
  const pending = new Map<string, { entry: Claim; edge: LegacyReference }[]>();
  for (const entry of references) {
    try {
      check(
        references.filter((c) => c.row.id === entry.row.id).length === 1,
        'duplicate reference interpretation',
      );
      const edge = approvedReference(ctx, entry);
      const rows = pending.get(edge.target!) ?? [];
      rows.push({ entry, edge });
      pending.set(edge.target!, rows);
    } catch (e) {
      entry.review.findings.push((e as Error).message);
    }
  }
  for (const [source, rows] of pending) {
    const incoming = scan.edges.filter((e) => e.target === source).concat(rows.map((r) => r.edge));
    const problems: string[] = [];
    const ids = legacyIdentities(
      source,
      incoming,
      scan.edges.filter((e) => e.from === source),
      ctx.metadata.get(source)?.data,
      ctx.byRecord,
      ctx.work,
      problems,
    );
    for (const { entry, edge } of rows) {
      if (ids.length !== 1 || problems.length) {
        entry.review.findings.push('ambiguous interpreted source identity ' + source);
        continue;
      }
      scan.selected.add(source);
      Object.assign(
        scan.edges.find((e) => e.id === edge.id)!,
        edge,
      );
      scan.rejected.delete(edge.id);
      entry.review.applied++;
    }
  }
  function reconcileOwner(source: string, owner: string, matches: LegacyWork[]) {
    const claims = owners.filter((c) => c.row.source === source);
    if (claims.length !== 1 || matches.length !== 1) return;
    const { row, file, review } = claims[0];
    const item = matches[0];
    if (
      row.owner !== owner ||
      row.sha256 !== ctx.inputs[source] ||
      file === source ||
      row.workId !== item.id ||
      row.capabilityId !== item.owner
    )
      return;
    owners.splice(owners.indexOf(claims[0]), 1);
    review.applied++;
    return item.owner;
  }
  function finish(findings: string[]) {
    for (const { row, review } of owners)
      review.findings.push('stale, duplicate or conflicting owner interpretation ' + row.source);
    for (const { carrier, findings: issues } of reviews)
      for (const reason of issues) findings.push(carrier + ': ' + reason);
    return reviews.length ? { interpretations: reviews } : {};
  }
  return { reconcileOwner, finish };
}

export function legacyIdentities(
  source: string,
  references: LegacyReference[],
  outgoing: LegacyReference[],
  data: Metadata['data'] | undefined,
  byRecord: Map<string, string[]>,
  work: LegacyWork[],
  problems: string[],
) {
  const matches = [
    ...references.map((e) => e.workId),
    ...references.flatMap((e) => byRecord.get(e.from) ?? []),
    ...outgoing.flatMap((e) => byRecord.get(e.target ?? '') ?? []),
    ...(byRecord.get(source) ?? []),
    typeof data?.workId === 'string' ? data.workId : undefined,
  ];
  if (typeof data?.requestId === 'string') {
    const linked = work.filter(
      (w) =>
        w.item.requestId === data.requestId ||
        (plain(w.item.capture) && w.item.capture.requestId === data.requestId),
    );
    if (linked.length !== 1) problems.push('ambiguous or unmatched request identity');
    matches.push(...linked.map((w) => w.id));
  }
  return [...new Set(matches.filter((id): id is string => !!id))].sort();
}
