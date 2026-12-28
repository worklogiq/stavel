import { canonicalRole } from './role-closure.service.js';
import type { ConfigurationOwner } from '../configuration/configuration.types.js';
import type { FrameworkConfig } from '../framework.types.js';
import {
  Refused,
  contained,
  fileBytes,
  relativeName,
  digest,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { CapabilityDeclaration, OwnerBinding, RoleBinding } from './capability.types.js';

function id(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[A-Za-z][A-Za-z0-9]*(?:[._-][A-Za-z0-9]+)*$/.test(value) ||
    ['__proto__', 'constructor', 'prototype'].includes(value)
  )
    throw new Refused('invalid capability identifier');
  return value;
}

function fields(value: unknown, allowed: string[], label: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused('expected object for ' + label);
  for (const key of Object.keys(value))
    if (!allowed.includes(key)) throw new Refused('unsupported ' + label + ' field ' + key);
}

function list(values: unknown, label: string): string[] {
  if (values === undefined) return [];
  if (
    !Array.isArray(values) ||
    values.some((v) => typeof v !== 'string' || !v.trim()) ||
    new Set(values).size !== values.length
  )
    throw new Refused('expected distinct strings for ' + label);
  return values;
}

function manifest(
  root: string,
  path: string,
  inputs: Record<string, string | null>,
): CapabilityDeclaration {
  const bytes = fileBytes(root, path);
  if (!bytes) throw new Refused('missing capability manifest ' + path);
  const hash = digest(bytes);
  if (Object.hasOwn(inputs, path) && inputs[path] !== hash)
    throw new Refused('changed capability manifest ' + path);
  inputs[path] = hash;
  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    let count = 0;
    const declaration = JSON.parse(raw, (_key, value) => {
      if (value && typeof value === 'object' && !Array.isArray(value))
        count += Object.keys(value).length;
      return value;
    });
    if (raw.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length !== count + 1)
      throw new Error('duplicate key');
    return declaration;
  } catch {
    throw new Refused('invalid or duplicate capability manifest JSON ' + path);
  }
}

function text(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim())
    throw new Refused('invalid ' + label);
  return value;
}

function dictionary(value: unknown, label: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused('invalid ' + label);
  for (const key of Object.keys(value)) id(key);
}

function within(root: string, path: string) {
  return root === path || path.startsWith(root + '/');
}

function destinations(root: string, owners: ConfigurationOwner[], config: FrameworkConfig) {
  const paths = new Map<string, string>();
  const roots = [...(config.documentation?.roots ?? []), ...owners.map((o) => o.path)];
  return (path: string, document = false) => {
    if (relativeName(path) !== path || /[. ](?:\/|$)|[\x00-\x1f]/.test(path))
      throw new Refused('noncanonical owner path ' + path);
    if (document && !roots.some((base) => within(base, path)))
      throw new Refused('reference outside approved documentation roots ' + path);
    contained(root, path);
    let prefix = '';
    for (const part of path.split('/')) {
      prefix = prefix ? prefix + '/' + part : part;
      const key = prefix.normalize('NFC').toLowerCase();
      const other = paths.get(key);
      if (other && other !== prefix)
        throw new Refused('owner path collision ' + prefix + ' and ' + other);
      paths.set(key, prefix);
    }
  };
}

function rolesFor(
  owner: ConfigurationOwner,
  declaration: CapabilityDeclaration | undefined,
  check: ReturnType<typeof destinations>,
) {
  const roles: Record<string, RoleBinding> = Object.create(null);
  if (declaration?.roles !== undefined) dictionary(declaration.roles, 'roles');
  for (const [key, binding] of Object.entries(declaration?.roles ?? {})) {
    const role = canonicalRole(key);
    if (roles[role]) throw new Refused('duplicate role alias ' + role);
    fields(binding, ['ref', 'owner', 'authority', 'revision'], 'role binding');
    text(binding.ref, role);
    if (binding.owner !== undefined) id(binding.owner);
    if (binding.authority !== undefined || binding.revision !== undefined) {
      text(binding.authority, 'external authority');
      if (
        !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(text(binding.revision, 'external revision')) ||
        !/^[a-z][\w+.-]*:[^\s?@]+$/i.test(binding.ref)
      )
        throw new Refused('invalid pinned external reference ' + role);
    } else {
      const [name, fragment, ...rest] = binding.ref.split('#');
      if (rest.length || fragment === '' || /[?%]/.test(binding.ref))
        throw new Refused('invalid role locator ' + binding.ref);
      check(name, true);
    }
    roles[role] = binding;
  }
  for (const [key, name] of Object.entries(owner.canonical ?? {})) {
    const role =
      key === 'artifact.product-overview'
        ? 'product'
        : canonicalRole(key.replace(/^artifact\./, ''));
    check(name, !!declaration);
    if (roles[role] && roles[role].ref.split('#')[0] !== name)
      throw new Refused('competing canonical bindings ' + role);
    roles[role] ??= { ref: name };
  }
  return roles;
}

function validateGraph(bindings: OwnerBinding[], owners: ConfigurationOwner[]) {
  const byId = new Map(bindings.map((item) => [item.id, item]));
  const mapped = new Map(owners.map((item) => [item.id, item]));
  const ancestors = (item: OwnerBinding) => {
    const result: OwnerBinding[] = [];
    while (item.parent) {
      const parent = byId.get(item.parent);
      if (!parent || result.includes(parent))
        throw new Refused('missing or cyclic owner parent ' + item.parent);
      item = parent;
      result.push(item);
    }
    return result;
  };
  const products = owners.filter((o) => o.role === 'product');
  const claims = new Map<string, string>();
  for (const item of bindings) {
    const parents = ancestors(item);
    const product = parents.find((o) => o.role === 'product');
    const alternate = mapped.get(item.id)?.alternateRoots;
    if (alternate !== undefined && item.role !== 'capability')
      throw new Refused('alternate roots require a capability owner');
    for (const root of alternate ?? []) {
      if (
        !product ||
        !root.startsWith(product.path + '/') ||
        products.some((p) => p.id !== product.id && within(p.path, root))
      )
        throw new Refused('alternate root outside logical product ' + root);
    }
    if (item.role === 'feature' && (item.parent || item.declaration)) {
      const cap = parents[0];
      if (cap?.role !== 'capability')
        throw new Refused('feature requires a capability parent ' + item.id);
      const sharedHome = bindings.some((other) => other.id !== item.id && other.path === item.path);
      // Compact declared features sharing a directory need an explicit distinct local binding.
      if (
        item.declaration &&
        sharedHome &&
        !Object.values(item.roles).some(
          (binding) =>
            (!binding.owner || binding.owner === item.id) &&
            !binding.authority &&
            binding.ref.startsWith(item.path + '/'),
        )
      )
        throw new Refused('feature home collision without distinct bindings ' + item.id);
      if (!within(cap.path, item.path)) {
        const homes = mapped.get(cap.id)?.alternateRoots ?? [];
        if (
          !product ||
          !homes.some((h) => within(h, item.path)) ||
          products.some((p) => p.id !== product.id && within(p.path, item.path)) ||
          bindings.some(
            (o) =>
              o.id !== item.id &&
              (within(item.path, o.path) || (o.role === 'capability' && within(o.path, item.path))),
          )
        )
          throw new Refused(
            'feature outside mapped capability or alternate home collision ' + item.path,
          );
      }
    }
    for (const [role, binding] of Object.entries(item.roles)) {
      const provider = binding.owner ?? item.id;
      const authority = byId.get(provider);
      if (!authority) throw new Refused('unregistered role owner ' + provider);
      if (provider !== item.id) {
        if (!parents.includes(authority) && authority.role !== 'contract-topic')
          throw new Refused('invalid inheritance ' + item.id + ' from ' + provider);
        const upstream = authority.roles[role];
        if (role === 'product' && !parents.includes(authority))
          throw new Refused('product inheritance must name an ancestor ' + provider);
        if (
          upstream &&
          ((upstream.owner && upstream.owner !== authority.id) ||
            (upstream.ref !== binding.ref && !binding.ref.startsWith(upstream.ref + '#')) ||
            upstream.revision !== binding.revision ||
            upstream.authority !== binding.authority)
        )
          throw new Refused('conflicting or cyclic role authority ' + role);
      }
      const previous = claims.get(binding.ref);
      if (previous && previous !== provider)
        throw new Refused('ambiguous section authority ' + binding.ref);
      claims.set(binding.ref, provider);
    }
  }
}

export function validateCapabilityOwners(
  root: string,
  owners: ConfigurationOwner[],
  config: FrameworkConfig,
  inputs: Record<string, string | null> = {},
): OwnerBinding[] {
  const result: OwnerBinding[] = [];
  const ids = new Set<string>();
  const reserve = (name: string) => {
    const key = id(name).toLowerCase();
    if (ids.has(key)) throw new Refused('owner ID or alias collision ' + name);
    ids.add(key);
  };
  const check = destinations(root, owners, config);
  for (const owner of owners) {
    reserve(owner.id);
    check(owner.path);
    if (owner.manifest !== undefined) check(owner.manifest, true);
    for (const path of list(owner.alternateRoots, 'alternateRoots')) check(path, true);
  }
  for (const owner of owners) {
    if (owner.declaration !== undefined && owner.manifest !== undefined)
      throw new Refused('competing declaration authorities ' + owner.id);
    let declaration =
      owner.manifest !== undefined ? manifest(root, owner.manifest, inputs) : owner.declaration;
    if (declaration !== undefined) {
      fields(
        declaration,
        [
          'id',
          'schemaVersion',
          'parent',
          'maturity',
          'activation',
          'aliases',
          'owns',
          'surfaces',
          'features',
          'roles',
          'applicability',
          'workRefs',
          'deliveries',
        ],
        'declaration',
      );
      if (
        declaration.schemaVersion !== 1 ||
        declaration.id !== owner.id ||
        declaration.parent !== owner.parent ||
        !['active', 'proposal'].includes(declaration.maturity)
      )
        throw new Refused(
          'unsupported declaration version, identity, parent or maturity ' + owner.id,
        );
      for (const alias of list(declaration.aliases, 'aliases')) reserve(alias);
      if (declaration.activation !== undefined) text(declaration.activation, 'activation decision');
      for (const key of ['workRefs', 'deliveries'] as const) list(declaration[key], key);
      for (const surface of list(declaration.surfaces, 'surfaces')) id(surface);
      for (const name of list(declaration.owns, 'owns')) check(name);
      if (declaration.applicability !== undefined) {
        dictionary(declaration.applicability, 'applicability');
        const applicability: NonNullable<CapabilityDeclaration['applicability']> =
          Object.create(null);
        for (const [key, choice] of Object.entries(declaration.applicability)) {
          const role = canonicalRole(key);
          if (applicability[role]) throw new Refused('duplicate applicability alias ' + role);
          applicability[role] = choice;
        }
        declaration = { ...declaration, applicability };
      }
      for (const choice of Object.values(declaration.applicability ?? {})) {
        fields(choice, ['state', 'reason', 'source'], 'applicability');
        if (!['triggered', 'inapplicable'].includes(choice.state))
          throw new Refused('invalid applicability state');
        text(choice.source, 'source');
        text(choice.reason, 'reason');
      }
      if (
        declaration.features !== undefined &&
        (!Array.isArray(declaration.features) || owner.role !== 'capability')
      )
        throw new Refused('feature list requires a capability');
      for (const feature of declaration.features ?? []) {
        fields(feature, ['id', 'home', 'parent', 'surfaces', 'owns', 'roles'], 'feature');
        reserve(feature.id);
        check(feature.home, true);
        if (feature.parent !== owner.id)
          throw new Refused('ambiguous feature parent ' + feature.id);
        for (const surface of list(feature.surfaces, 'feature surfaces')) id(surface);
        for (const name of list(feature.owns, 'feature owns')) check(name);
        const child: CapabilityDeclaration = {
          schemaVersion: 1,
          maturity: declaration.maturity,
          activation: declaration.activation,
          id: feature.id,
          parent: owner.id,
          roles: feature.roles,
          owns: feature.owns,
          surfaces: feature.surfaces,
        };
        const mapped: ConfigurationOwner = {
          id: feature.id,
          role: 'feature',
          path: feature.home,
          parent: owner.id,
        };
        result.push({
          ...mapped,
          source: owner.manifest ?? 'documentation.owners',
          revision: digest(jsonText(child)),
          declaration: child,
          roles: rolesFor(mapped, child, check),
        });
      }
    }
    result.push({
      id: owner.id,
      role: owner.role,
      path: owner.path,
      parent: owner.parent,
      source: owner.manifest ?? 'documentation.owners',
      revision: owner.manifest ? inputs[owner.manifest]! : digest(jsonText(owner)),
      declaration,
      roles: rolesFor(owner, declaration, check),
    });
  }
  validateGraph(result, owners);
  return result.sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
