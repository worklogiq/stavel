import path from 'node:path';
import { headings } from '@worklogiq/mdcomposer';
import {
  digest,
  jsonText,
  Refused,
  relativeName,
  posix,
} from '../filesystem/filesystem.service.js';
import { plain } from '../work/work.schema.js';
import type { LegacyIssue, LegacyReference } from './legacy-inventory.types.js';

type Origin = Pick<LegacyReference, 'from' | 'schema' | 'field' | 'workId' | 'retained'>;
export const storyName = (name: string) => /(?:^|[./_-])story(?:\.template)?\.md$/i.test(name);
export function headingContent(text: string, anchor: string) {
  const all = headings(text);
  const matches = all.filter((h) => headings(text.slice(h.start, h.end))[0]?.slug === anchor);
  const h = matches[0];
  if (matches.length !== 1 || h.slug !== anchor) return;
  return text.slice(h.end, all.find((n) => n.start > h.start && n.depth <= h.depth)?.start);
}
export const uniqueHeading = (text: string, anchor: string) =>
  headingContent(text, anchor) !== undefined;

export function resolveLegacyTarget(from: string, raw: string, base: LegacyReference['base']) {
  if (!raw || /[\0\r\n]/.test(raw) || raw.startsWith('//'))
    throw new Refused('invalid legacy locator');
  if (base === 'external') {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Refused('invalid external locator');
    return { target: url.href };
  }
  const [link, fragment, ...extra] = raw.split('#');
  if (extra.length || fragment === '') throw new Refused('invalid anchor');
  const anchor = fragment ? decodeURIComponent(fragment) : undefined;
  const file = posix(decodeURIComponent(link.split('?')[0]));
  if (base !== 'document' && file.startsWith('/')) throw new Refused('absolute legacy path');
  if (!file && base !== 'document') throw new Refused('missing source path');
  const root = base === 'repository' || file.startsWith('/');
  const target = !file
    ? from
    : relativeName(
        root ? file.replace(/^\//, '') : path.posix.join(path.posix.dirname(from), file),
      );
  return { target, anchor };
}

export function referenceCollector(roots: string[], findings: string[], deferAmbiguous = false) {
  const edges: LegacyReference[] = [];
  const issues = new Map<string, LegacyIssue>();
  // An offline locator cannot establish an alias or migration by itself.
  const keysByLocator = new Map<string, string>();
  const locatorsByKey = new Map<string, string>();
  const selected = new Set<string>();
  const ambiguous = new Set<LegacyReference>();
  const rejected = new Map<string, string>();
  const claims: Array<{ from: string; path: string; sha256: string }> = [];
  function issue(origin: Origin, value: unknown, explicit = false) {
    const record = plain(value) ? value : { url: value };
    const raw = record.url;
    const fail = () =>
      findings.push(
        origin.from + ' ' + origin.field + ': unresolved or conflicting issue identity',
      );
    if (typeof raw !== 'string') {
      if (explicit) fail();
      return;
    }
    const match =
      /^https:\/\/github\.com\/([a-z0-9_.-]+\/[a-z0-9_.-]+)\/issues\/([1-9]\d*)\/?(?:#[a-z0-9_.-]+)?$/i.exec(
        raw,
      );
    if (!match && !explicit) return;
    if (
      (!match &&
        (String(record.provider).toLowerCase() === 'github' || /github\.com/i.test(raw))) ||
      /[?\\\s]/.test(raw) ||
      (record.relationship !== undefined &&
        (typeof record.relationship !== 'string' || !record.relationship.trim()))
    )
      return fail();
    if (match && match[1].split('/').some((segment) => segment === '.' || segment === '..'))
      return fail();
    const provider = match ? 'github' : record.provider;
    const project = match ? match[1].toLowerCase() : record.project;
    const id = match ? match[2] : Number.isSafeInteger(record.id) ? String(record.id) : record.id;
    const objectType = Object.hasOwn(record, 'objectType')
      ? record.objectType
      : Object.hasOwn(record, 'type')
        ? record.type
        : 'issue';
    if (
      typeof provider !== 'string' ||
      !provider.trim() ||
      typeof project !== 'string' ||
      !project.trim() ||
      typeof id !== 'string' ||
      !id.trim() ||
      typeof objectType !== 'string' ||
      !objectType.trim() ||
      (record.type !== undefined && record.type !== objectType) ||
      (match && objectType !== 'issue') ||
      [provider, project, objectType, id].some((part) => part !== part.trim()) ||
      (record.provider !== undefined && record.provider !== provider) ||
      (match &&
        record.project !== undefined &&
        (typeof record.project !== 'string' || record.project.toLowerCase() !== project)) ||
      (record.id !== undefined &&
        typeof record.id !== 'string' &&
        !Number.isSafeInteger(record.id)) ||
      (record.id !== undefined &&
        String(record.id) !== id &&
        !(match && String(record.id).toLowerCase() === project + '#' + id))
    ) {
      fail();
      return;
    }
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return fail();
    }
    const instance = url.origin;
    if (
      !/^https:\/\/[^/]+\//i.test(raw) ||
      url.username ||
      url.password ||
      /%|\/\.{1,2}(?:\/|$)/.test(raw) ||
      (record.instance !== undefined &&
        (typeof record.instance !== 'string' ||
          ![instance, url.host].includes(record.instance.toLowerCase().replace(/\/$/, ''))))
    )
      return fail();
    const key = [provider, instance, project, objectType, id].map(encodeURIComponent).join(':');
    const locator = match ? instance + '/' + project + '/issues/' + id : instance + url.pathname;
    if (
      (keysByLocator.has(locator) && keysByLocator.get(locator) !== key) ||
      (locatorsByKey.has(key) && locatorsByKey.get(key) !== locator)
    )
      return fail();
    keysByLocator.set(locator, key);
    locatorsByKey.set(key, locator);
    const item: LegacyIssue = issues.get(key) ?? {
      key,
      provider,
      instance,
      project,
      objectType,
      id,
      locations: [],
    };
    item.locations.push({
      from: origin.from,
      field: origin.field,
      workId: origin.workId,
      raw,
      provenance: explicit ? 'declared' : 'candidate',
      originalId: record.id === undefined ? undefined : String(record.id),
      relationship: typeof record.relationship === 'string' ? record.relationship : undefined,
    });
    issues.set(key, item);
  }

  function add(
    origin: Origin,
    raw: string,
    base: LegacyReference['base'],
    select = false,
    missing = false,
  ) {
    if (/^https?:\/\//i.test(raw)) base = 'external';
    const edge: LegacyReference = {
      ...origin,
      base,
      raw,
      id: digest(jsonText({ origin, base, raw })),
    };
    edges.push(edge);
    if (base === 'external') issue(origin, raw);
    try {
      if (base === 'unknown') {
        if (missing) ambiguous.add(edge);
        edge.candidates = [];
        for (const option of ['document', 'repository'] as const) {
          try {
            edge.candidates.push(resolveLegacyTarget(origin.from, raw, option).target);
          } catch {
            /* Invalid candidates are never chosen. */
          }
        }
        edge.candidates = [...new Set(edge.candidates)];
        throw new Refused('unknown reference base');
      }
      Object.assign(edge, resolveLegacyTarget(origin.from, raw, base));
      if (select || storyName(edge.target!)) selected.add(edge.target!);
    } catch {
      const message =
        origin.from +
        ' ' +
        origin.field +
        ': ' +
        (base === 'unknown' ? 'unknown reference base' : 'unsafe or invalid reference');
      rejected.set(edge.id, message);
      if (
        (!deferAmbiguous || !ambiguous.has(edge)) &&
        (select || storyName(raw.split('#')[0]) || base === 'unknown')
      )
        findings.push(message);
    }
  }
  function inspect(value: unknown, origin: Origin, defaultBase: LegacyReference['base']) {
    if (Array.isArray(value)) {
      value.forEach((v, i) =>
        inspect(v, { ...origin, field: origin.field + '[' + i + ']' }, defaultBase),
      );
      return;
    }
    if (!plain(value)) return;
    function claim(name: unknown, hash: unknown) {
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof hash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(hash)
      )
        findings.push(origin.from + ' ' + origin.field + ': malformed qualification proof');
      else claims.push({ from: origin.from, path: name, sha256: hash });
    }
    if (
      value.kind === 'file' ||
      (/(?:proof|qualification|artifact|candidate|evidence)/i.test(origin.field) &&
        (Object.hasOwn(value, 'path') || Object.hasOwn(value, 'sha256')))
    )
      claim(value.path ?? value.source, value.sha256);
    if (Object.hasOwn(value, 'sourceHashes')) {
      if (!plain(value.sourceHashes))
        findings.push(origin.from + ' ' + origin.field + ': malformed source hashes');
      else
        for (const [name, hash] of Object.entries(value.sourceHashes)) {
          // Physical archive events seal pre-move bytes. The work reader verifies the retained record.
          const archived =
            origin.retained &&
            value.operation === 'archive' &&
            value.performedBy === 'stavel work archive' &&
            value.schemaVersion === 1 &&
            plain(value.mapping) &&
            typeof value.mapping[name] === 'string';
          if (!archived || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))
            claim(name, hash);
        }
    }
    for (const [key, v] of Object.entries(value)) {
      const field = origin.field ? origin.field + '.' + key : key;
      const here = {
        ...origin,
        field,
        retained:
          origin.retained || ['history', 'tombstones', 'aliases', 'referenceHistory'].includes(key),
      };
      if (['externalIssues', 'associations', 'tombstones'].includes(key)) {
        if (!Array.isArray(v)) findings.push(origin.from + ' ' + field + ': expected issue list');
        else v.forEach((entry, i) => issue({ ...here, field: field + '[' + i + ']' }, entry, true));
      }
      if (
        ['story', 'storyRef', 'storyPath', 'externalStory', 'legacyStory', 'stories'].includes(key)
      ) {
        if (v == null || v === '') continue;
        const pointers = Array.isArray(v) ? v : [v];
        for (const [index, pointer] of pointers.entries()) {
          if (
            plain(pointer) &&
            ['ref', 'path', 'url'].filter((key) => Object.hasOwn(pointer, key)).length !== 1
          ) {
            findings.push(origin.from + ' ' + field + ': ambiguous story locator');
            continue;
          }
          const raw = plain(pointer) ? (pointer.ref ?? pointer.path ?? pointer.url) : pointer;
          const selectedOrigin = Array.isArray(v)
            ? { ...here, field: field + '[' + index + ']' }
            : here;
          if (typeof raw !== 'string') {
            findings.push(origin.from + ' ' + field + ': unresolved story locator');
            continue;
          }
          const explicit = plain(pointer) ? pointer.base : value.storyBase;
          const base =
            explicit ??
            (key === 'storyPath'
              ? 'repository'
              : key === 'externalStory'
                ? 'external'
                : key === 'legacyStory' || key === 'storyRef'
                  ? 'unknown'
                  : defaultBase === 'status' && roots.some((root) => raw.startsWith(root + '/'))
                    ? 'unknown'
                    : defaultBase);
          add(
            selectedOrigin,
            raw,
            base === 'status' || base === 'document' || base === 'repository' || base === 'external'
              ? base
              : 'unknown',
            true,
            explicit === undefined,
          );
        }
      } else if (plain(v) || Array.isArray(v)) inspect(v, here, defaultBase);
    }
  }
  return { edges, issues, selected, ambiguous, rejected, add, inspect, issue, claims };
}
