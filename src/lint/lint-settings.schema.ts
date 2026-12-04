import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { LintSettings } from './lint-settings.types.js';

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`${label} must be an object`);
  return value as Record<string, unknown>;
}

function fields(value: Record<string, unknown>, allowed: string[], label: string): void {
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) throw new Refused(`unsupported ${label} fields: ${unknown.join(', ')}`);
}

function strings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !item.trim()))
    throw new Refused(`${label} must be an array of nonempty strings`);
  return value;
}

export function validateLintSettings(value: unknown): LintSettings {
  const settings = object(value, 'lint settings');
  fields(
    settings,
    ['schemaVersion', 'source', 'naming', 'rules', 'ignore', 'ratchet'],
    'lint settings',
  );
  if (settings.schemaVersion !== 1) throw new Refused('lint settings require schemaVersion 1');
  if (settings.source !== undefined) {
    const source = object(settings.source, 'lint source');
    fields(source, ['roots', 'extensions', 'scopes'], 'lint source');
    if (source.roots !== undefined)
      for (const root of strings(source.roots, 'lint source.roots'))
        if (root !== '.') relativeName(root);
    if (
      source.extensions !== undefined &&
      strings(source.extensions, 'lint source.extensions').some(
        (extension) => !/^\.?[a-zA-Z0-9]+$/.test(extension),
      )
    )
      throw new Refused('lint extensions must be file suffixes');
    if (source.scopes !== undefined) {
      for (const [scope, raw] of Object.entries(object(source.scopes, 'lint source.scopes'))) {
        if (scope !== '.') relativeName(scope);
        const selected = object(raw, `lint source scope ${scope}`);
        fields(selected, ['language', 'naming', 'roles', 'rules'], `lint source scope ${scope}`);
        if (selected.roles !== undefined)
          strings(selected.roles, `lint source scope ${scope}.roles`);
        if (selected.naming !== undefined)
          object(selected.naming, `lint source scope ${scope}.naming`);
        if (selected.rules !== undefined) validateRules(selected.rules);
      }
    }
  }
  if (settings.naming !== undefined) {
    const naming = object(settings.naming, 'lint naming');
    fields(naming, ['style', 'identifierCase', 'suffixes', 'allowedNames'], 'lint naming');
    if (
      naming.style !== undefined &&
      !['combo-kebab', 'typed', 'plain'].includes(String(naming.style))
    )
      throw new Refused('lint naming.style must be combo-kebab, typed or plain');
    if (
      naming.identifierCase !== undefined &&
      !['camel', 'snake', 'kebab', 'pascal', 'any'].includes(String(naming.identifierCase))
    )
      throw new Refused('unsupported lint naming.identifierCase');
    if (
      (naming.style ?? 'combo-kebab') === 'combo-kebab' &&
      naming.identifierCase !== undefined &&
      naming.identifierCase !== 'kebab'
    )
      throw new Refused(
        'combo-kebab requires kebab identifierCase; select typed/plain for ' +
          'another source convention',
      );
    if (
      naming.suffixes !== undefined &&
      strings(naming.suffixes, 'lint naming.suffixes').some(
        (suffix) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(suffix),
      )
    )
      throw new Refused('lint naming suffixes must be lowercase kebab segments');
    if (naming.allowedNames !== undefined) strings(naming.allowedNames, 'lint naming.allowedNames');
  }
  if (settings.rules !== undefined) validateRules(settings.rules);
  if (settings.ignore !== undefined) strings(settings.ignore, 'lint ignore');
  if (settings.ratchet !== undefined) {
    const ratchet = object(settings.ratchet, 'lint ratchet');
    fields(ratchet, ['enabled', 'baseline'], 'lint ratchet');
    if (typeof ratchet.enabled !== 'boolean')
      throw new Refused('lint ratchet.enabled must be boolean');
    if (ratchet.baseline !== undefined) object(ratchet.baseline, 'lint ratchet.baseline');
  }
  return structuredClone(settings) as unknown as LintSettings;
}

function validateRules(value: unknown): void {
  for (const [id, raw] of Object.entries(object(value, 'lint rules'))) {
    if (typeof raw === 'boolean') continue;
    const rule = object(raw, `lint rule ${id}`);
    if (rule.enabled !== undefined && typeof rule.enabled !== 'boolean')
      throw new Refused(`lint rule ${id}.enabled must be boolean`);
    if (rule.severity !== undefined && !['error', 'warning'].includes(String(rule.severity)))
      throw new Refused(`lint rule ${id}.severity must be error or warning`);
    for (const field of ['roots', 'exclude', 'allowlist', 'extensions'])
      if (rule[field] !== undefined) strings(rule[field], `lint rule ${id}.${field}`);
  }
}
