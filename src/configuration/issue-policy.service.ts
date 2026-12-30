import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { IssuePolicy } from './issue-policy.types.js';

const kinds = ['task', 'idea', 'defect'];
const deny = (why: string): never => {
  throw new Refused('workflow.issueTracking ' + why);
};
function keys(v: unknown, allowed?: string[]): asserts v is Record<string, unknown> {
  if (
    !v ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Object.prototype ||
    (allowed && Object.keys(v).some((k) => !allowed.includes(k)))
  )
    deny('unsupported policy fields');
}
function name(value: unknown, label: string): asserts value is string {
  if (
    typeof value !== 'string' ||
    !/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(value) ||
    ['constructor', 'prototype'].includes(value.toLowerCase())
  )
    deny('invalid ' + label + ' identifier');
}
function project(value: unknown, provider: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 200 ||
    !value.split('/').every((p) => /^[a-z0-9_][a-z0-9_.-]*$/i.test(p)) ||
    (provider === 'github' && value.split('/').length !== 2)
  )
    deny('invalid project');
}

/** Repository data chooses symbolic operations. Executable identity and credentials live only in the mediator. */
export function validateIssuePolicy(value: unknown): asserts value is IssuePolicy {
  keys(value, [...kinds, 'destinations']);
  const destinations = value.destinations === undefined ? {} : value.destinations;
  keys(destinations);
  const seen = new Set<string>();
  for (const [id, dest] of Object.entries(destinations)) {
    name(id, 'destination');
    if (seen.has(id.toLowerCase())) deny('duplicate destination');
    seen.add(id.toLowerCase());
    keys(dest, ['instance', 'provider', 'project', 'bindings', 'marker']);
    name(dest.provider, 'provider');
    project(dest.project, dest.provider);
    if (
      typeof dest.instance !== 'string' ||
      dest.instance.length > 253 ||
      !dest.instance
        .split('.')
        .every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
    )
      deny('invalid instance');
    if (dest.bindings !== undefined) {
      keys(dest.bindings, ['issue.read', 'issue.list', 'issue.create', 'issue.verify']);
      for (const route of Object.values(dest.bindings)) name(route, 'binding');
    }
    if (dest.marker !== undefined) {
      const marker = dest.marker;
      keys(marker, ['storage', 'format', 'field']);
      if (
        marker.format !== 'stavel-v1' ||
        (marker.storage !== 'body-comment' && marker.storage !== 'field')
      )
        deny('unsupported marker');
      if (marker.storage === 'field') name(marker.field, 'marker field');
      else if (marker.field !== undefined) deny('unexpected marker field');
    }
  }
  for (const kind of kinds) {
    const p = value[kind];
    if (p === undefined) continue;
    keys(p, ['enabled', 'provider', 'project', 'template', 'destinations']);
    if (p.enabled !== undefined && typeof p.enabled !== 'boolean')
      deny('enabled requires a boolean');
    if (p.template !== undefined) {
      if (
        typeof p.template !== 'string' ||
        !p.template.endsWith('.md') ||
        relativeName(p.template) !== p.template
      )
        deny('invalid issue template');
    }
    if (p.provider !== undefined) name(p.provider, 'provider');
    if (p.project !== undefined) project(p.project, p.provider);
    if (p.destinations !== undefined) {
      if (
        !Array.isArray(p.destinations) ||
        !p.destinations.length ||
        new Set(p.destinations).size !== p.destinations.length
      )
        throw new Refused('expected nonempty distinct issue destinations');
      for (const id of p.destinations) {
        name(id, 'destination');
        if (!Object.hasOwn(destinations, id)) deny('unknown class destination');
        const d = destinations[id] as Record<string, unknown>;
        if (
          (p.provider !== undefined && p.provider !== d.provider) ||
          (p.project !== undefined && p.project !== d.project)
        )
          deny('legacy and named destination conflict');
      }
    }
  }
}
