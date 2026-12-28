import { Refused } from '../filesystem/filesystem.service.js';
import type { ArtifactCatalog, ArtifactDefinition, ArtifactSection } from './artifact.types.js';

export const coreRoles = ['product', 'requirements', 'design', 'test-plan'];
const triggers: Record<string, string[]> = {
  architecture: [
    'architecture-diagram',
    'architecture-diagrams',
    'multi-actor',
    'multiple-actors',
    'async',
    'asynchronous',
    'trust-boundary',
  ],
  backend: ['service-api', 'protected-endpoint', 'public-api', 'api', 'service', 'endpoint'],

  persistence: ['durable-writes', 'database', 'storage'],
  ui: ['browser-ui', 'user-interface', 'dashboard', 'client', 'interface'],
  accessibility: ['ui', 'cli', 'public-cli', 'nonvisual'],
  authorization: [
    'protected-data',
    'protected-endpoint',
    'protected-operation',
    'access-control',
    'permissions',
  ],
  security: [
    'authorization',
    'trust-boundary',
    'protected-data',
    'authentication',
    'security-sensitive',
  ],
  privacy: ['protected-data', 'personal-data', 'privacy-sensitive'],
  observability: ['long-lived', 'failure-sensitive', 'service', 'job'],
  operations: ['observability', 'migration'],
  help: ['user-visible', 'cli', 'public-cli', 'ui'],
  'public-docs': ['public', 'published', 'public-api', 'public-cli'],
  documentation: ['change'],
};
const renderers: Record<string, string> = {
  ui: 'interface',
  security: 'design',
  privacy: 'design',
  operations: 'design',
  persistence: 'backend',
};

export function canonicalRole(name: string) {
  if (name === 'architecture-diagram' || name === 'architecture-diagrams') return 'architecture';
  return name === 'interface' ? 'ui' : name;
}
export function roleOf(artifact: ArtifactDefinition): string {
  if (typeof artifact.role === 'string') return canonicalRole(artifact.role);
  const name = artifact.id.replace(/^artifact\./, '');
  return name === 'product-overview' ? 'product' : canonicalRole(name);
}

export function routeFor(role: string, artifacts: ArtifactDefinition[]) {
  return (
    artifacts.find((a) => roleOf(a) === role && a.id === 'artifact.' + role) ??
    artifacts.find((a) => roleOf(a) === role) ??
    artifacts.find((a) => a.id === 'artifact.' + renderers[role])
  );
}

export function strings(raw: unknown, field: string): string[] {
  if (raw === undefined) return [];
  if (
    !Array.isArray(raw) ||
    raw.some((value) => typeof value !== 'string' || !value.trim()) ||
    new Set(raw).size !== raw.length
  )
    throw new Refused('invalid ' + field);
  return raw;
}

// Render selection is deliberately absent from this closure. Team-specific rules extend
// the semantic roles even when their output was not requested or its renderer was omitted.
export function roleClosure(
  catalog: ArtifactCatalog,
  artifacts: ArtifactDefinition[],
  sections: ArtifactSection[],
  surfaces: string[],
  declared: string[] = [],
  engineering = true,
) {
  const roleReasons = new Map<string, Set<string>>();
  const requireRole = (role: string, reason: string) => {
    const reasons = roleReasons.get(role) ?? new Set<string>();
    roleReasons.set(role, reasons);
    reasons.add(reason);
  };
  if (engineering) for (const role of coreRoles) requireRole(role, 'core engineering role');
  for (const role of declared) requireRole(role, 'explicit applicability');
  const allArtifacts = new Map([...catalog.artifacts, ...artifacts].map((a) => [a.id, a]));
  const allSections = new Map([...catalog.sections, ...sections].map((s) => [s.id, s]));
  const sectionOwners = new Map<string, string[]>();
  for (const artifact of allArtifacts.values()) {
    for (const section of artifact.sections) {
      const roles = sectionOwners.get(section) ?? [];
      roles.push(roleOf(artifact));
      sectionOwners.set(section, roles);
    }
    if (artifact.required) requireRole(roleOf(artifact), 'required definition ' + artifact.id);
  }
  const nodes = [...allArtifacts.values(), ...allSections.values()];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const dependencyId = (name: string) => name.replace(/^(?:sections|artifacts)\./, '');
  const done = new Set<string>(),
    active = new Set<string>();
  const visit = (name: string) => {
    if (done.has(name)) return;
    if (active.has(name)) throw new Refused('cyclic artifact obligation ' + name);
    const node = byId.get(name);
    if (!node) throw new Refused('unknown artifact obligation ' + name);
    active.add(name);
    for (const id of allArtifacts.get(name)?.sections ?? []) visit(id);
    for (const raw of strings(node.dependencies, 'dependencies')) {
      if (!/^(?:checks|questions)\./.test(raw)) visit(dependencyId(raw));
    }
    active.delete(name);
    done.add(name);
  };
  for (const node of nodes) visit(node.id);
  const rolesFor = (id: string) =>
    allArtifacts.has(id) ? [roleOf(allArtifacts.get(id)!)] : (sectionOwners.get(id) ?? []);
  const specialists = new Set<string>(Object.keys(triggers));
  const requiredSections = new Set<string>();
  let count = -1;
  while (count !== roleReasons.size + requiredSections.size) {
    count = roleReasons.size + requiredSections.size;
    const matches = (signal: string) => surfaces.includes(signal) || roleReasons.has(signal);
    for (const [role, names] of Object.entries(triggers)) {
      for (const signal of [role, ...names])
        if (matches(signal) && !(signal === role && !surfaces.includes(role)))
          requireRole(role, 'trigger ' + signal);
    }
    for (const node of nodes) {
      const roles = rolesFor(node.id);
      const signals = strings(node.triggers, 'triggers');
      if (signals.length) for (const role of roles) specialists.add(role);
      if (signals.some(matches) || node.required) {
        if (!roles.length) throw new Refused('required section without a role ' + node.id);
        for (const role of roles) requireRole(role, 'definition ' + node.id);
        if (allSections.has(node.id)) requiredSections.add(node.id);
      }
      if (!roles.some((r) => roleReasons.has(r)) && !requiredSections.has(node.id)) continue;
      if (
        allSections.has(node.id) &&
        signals.length &&
        !signals.some(matches) &&
        !requiredSections.has(node.id)
      )
        continue;
      for (const raw of strings(node.dependencies, 'dependencies')) {
        if (/^(?:checks|questions)\./.test(raw)) continue;
        const next = dependencyId(raw);
        if (!rolesFor(next).length) throw new Refused('unowned dependency ' + next);
        if (allSections.has(next)) requiredSections.add(next);
        for (const role of rolesFor(next)) requireRole(role, 'dependency of ' + node.id);
      }
    }
  }
  return [...new Set([...roleReasons.keys(), ...specialists])].sort().map((role) => {
    const reasons = [...(roleReasons.get(role) ?? [])].sort();
    const route = routeFor(role, artifacts);
    const baseline = routeFor(role, [...allArtifacts.values()]);
    const all = [
      ...new Set([
        ...(baseline?.sections ?? []),
        ...(catalog.artifacts.find((a) => a.id === baseline?.id)?.sections ?? []),
      ]),
    ];
    const sections =
      baseline && roleOf(baseline) === role
        ? all.filter((id) => {
            const when = strings(allSections.get(id)?.triggers, 'triggers');
            return (
              requiredSections.has(id) ||
              !when.length ||
              when.some((s) => surfaces.includes(s) || roleReasons.has(s))
            );
          })
        : [];
    for (const section of requiredSections)
      if (rolesFor(section).includes(role) && !sections.includes(section)) sections.push(section);
    return { role, reasons, route, sections };
  });
}
