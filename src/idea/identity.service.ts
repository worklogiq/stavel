import { Refused, digest, jsonText } from '../filesystem/filesystem.service.js';

export const fold = (value: string): string => value.normalize('NFC').toLowerCase();

export const fingerprint = (text: string, title: string, source: string): string =>
  digest(jsonText({ originalText: text, title, source }));

export function optionalText(value: unknown, label: string): string | undefined {
  if (value === undefined) return;
  if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
    throw new Refused(`${label} must be nonempty text`);
  return value;
}

export function slug(value: string): string {
  return (
    value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48)
      .replace(/-$/, '') || 'thought'
  );
}

export function inferredTitle(text: string): string {
  const first = text
    .split(/\r?\n/)
    .find((line) => line.trim())!
    .trim();
  const characters = [...first];
  return characters.length > 96 ? characters.slice(0, 93).join('') + '...' : first;
}
