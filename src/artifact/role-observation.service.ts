import { headings } from '@worklogiq/mdcomposer';
import type { FrameworkConfig } from '../framework.types.js';
import type { OwnerBinding, RoleBinding, RoleObservation } from './capability.types.js';
import { Refused, digest, fileBytes } from '../filesystem/filesystem.service.js';
import { documentText, resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
export function placeholder(value: string) {
  return !value
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?$/m, '')
    .replace(/^#{1,6} .*$/gm, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/^\s*(?:todo|tbd|placeholder|coming soon|not yet documented)\b.*$/gim, '')
    .trim();
}

export function inspectRole(
  config: { root: string; config: FrameworkConfig },
  inputs: Record<string, string | null>,
  owner: OwnerBinding,
  binding?: RoleBinding,
  observe?: (section: string, metadata: ReturnType<typeof resolveDocumentMetadata>) => void,
): RoleObservation {
  if (!binding) return { location: 'missing', findings: ['unbound role'] };
  if (binding.authority)
    return { location: 'external', binding, findings: ['external evidence unverifiable offline'] };
  const [name, fragment] = binding.ref.split('#');
  const bytes = fileBytes(config.root, name);
  const hash = bytes ? digest(bytes) : null;
  if (Object.hasOwn(inputs, name) && inputs[name] !== hash)
    throw new Refused('role source changed during inspection ' + name);
  inputs[name] = hash;
  if (!bytes) return { location: 'missing', binding, findings: ['missing document'] };
  const text = documentText(bytes, name);
  const metadata = resolveDocumentMetadata(text, name, config.config.documentation);
  const findings = [...metadata.issues];
  if (metadata.acceptanceMissing) findings.push('acceptance source missing');
  let section = text;
  if (fragment) {
    const all = headings(text);
    const target = all.find((h) => h.slug === fragment);
    if (!target)
      return {
        location: 'missing',
        binding,
        sha256: hash!,
        findings: [...findings, 'missing section'],
      };
    // mdcomposer numbers repeated headings. An auto-suffix cannot disambiguate semantic ownership.
    const matches = all.filter((h) => headings(text.slice(h.start, h.end))[0]?.slug === fragment);
    if (matches.length !== 1) throw new Refused('ambiguous section anchor ' + binding.ref);
    const end = all.find((h) => h.start > target.start && h.depth <= target.depth)?.start;
    section = text.slice(target.end, end);
  }
  observe?.(section, metadata);
  if (placeholder(section)) findings.push('placeholder');
  return {
    location: binding.owner && binding.owner !== owner.id ? 'inherited' : 'present',
    binding,
    sha256: hash!,
    state: typeof metadata.data.state === 'string' ? metadata.data.state : undefined,
    findings,
  };
}
