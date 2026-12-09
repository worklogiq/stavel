import { parseMetadata } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { Refused, relativeName, validateDestinations } from '../filesystem/filesystem.service.js';
import type { AnswersDocument, FrameworkConfig, NamingConvention } from '../framework.types.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { fixedFilenames, renameDocument } from '../naming/naming.service.js';
import { splitDocumentStem } from '../naming/document-kinds.service.js';

export function remapAsset(
  name: string,
  frameworkPath: string | undefined,
  config?: FrameworkConfig,
): string {
  const internalRoot = relativeName(frameworkPath ?? 'docs/internal');
  const internalOnly =
    (config?.documentation?.audiences as string[] | undefined)?.length === 1 &&
    (config?.documentation?.audiences as string[])[0] === 'internal';
  if (name.startsWith('docs/public/')) {
    const publicRoot = internalOnly
      ? `${internalRoot}/guides`
      : (config?.documentation?.roots?.[1] ?? 'docs/public');
    return `${relativeName(publicRoot)}/${name.slice('docs/public/'.length)}`;
  }
  if (!name.startsWith('docs/internal/')) return name;
  const owners = config?.documentation?.ownershipRoots as Record<string, string> | undefined;
  const knownPrefixes: Record<string, string> = {
    architecture: 'architecture',
    philosophies: 'philosophies',
    process: 'process',
    developerGuides: 'dev',
    decisions: 'decisions',
    platform: 'platform',
    modules: 'modules',
    edge: 'edge',
  };
  for (const [role, prefix] of Object.entries(knownPrefixes))
    if (owners?.[role] && name.startsWith(`docs/internal/${prefix}/`))
      return `${relativeName(owners[role])}/${name.slice(`docs/internal/${prefix}/`.length)}`;
  return `${internalRoot}/${name.slice('docs/internal/'.length)}`;
}

export function setAudience(content: string, audience: string): string {
  return content.replace(
    /(<!--\s*mdcomposer:meta[\s\S]*?)(-->)/,
    (_block, body: string, closing: string) =>
      `${body.replace(/^(\s*audience:\s*).*$/m, `$1${audience}`)}${closing}`,
  );
}

export function generateMetadata(
  content: string,
  name: string,
  answers: AnswersDocument,
  allowedStates = ['draft', 'accepted', 'active', 'complete', 'deprecated'],
  owner = 'project-maintainer',
): string {
  if (name.includes('/templates/') || fixedFilenames.has(path.posix.basename(name))) return content;
  if (/<!--\s*mdcomposer:meta\b/.test(content) || /^---\r?\n/.test(content)) {
    const existing = parseMetadata(content);
    const original = String(existing.data.state ?? 'draft');
    const mapped =
      answers.lifecycleMappings?.[original] ??
      (original === 'superseded' ? 'deprecated' : original);
    if (!allowedStates.includes(mapped))
      throw new Refused(
        `legacy state ${original} needs an explicit supported lifecycle mapping: ${name}`,
      );
    if (mapped !== original) content = content.replace(/^(\s*state:\s*).*$/m, `$1${mapped}`);
    if (['accepted', 'active'].includes(mapped) && !existing.data.acceptance) {
      const record = answers.acceptanceRecords?.[name];
      if (!record?.trim())
        throw new Refused(
          `legacy ${mapped} metadata needs an actual acceptance record before conversion: ${name}`,
        );
      const line = `acceptance: ${JSON.stringify(record)}\n`;
      if (/<!--\s*mdcomposer:meta\b/.test(content))
        return content.replace(/(<!--\s*mdcomposer:meta[\s\S]*?)(-->)/, `$1${line}$2`);
      return content.replace(/^(---\r?\n[\s\S]*?)(\r?\n---)/, `$1\n${line.trimEnd()}$2`);
    }
    return content;
  }
  const statusLine = content.match(/^Status:\s*(.+)$/im)?.[1] ?? '';
  const declared = statusLine.match(/^([a-z][a-z0-9_-]*)\b/i)?.[1]?.toLowerCase();
  let state = answers.lifecycleMappings?.[declared ?? 'draft'] ?? declared ?? 'draft';
  if (state === 'superseded') state = 'deprecated';
  if (state === 'archived') {
    const mapped = answers.lifecycleMappings?.archived;
    if (!mapped || !['draft', 'accepted', 'active', 'complete', 'deprecated'].includes(mapped))
      throw new Refused(
        'archived lifecycle needs an explicit meaningful state mapping: ' +
          `${name}` +
          '; archive location does not imply completion',
      );
    state = mapped;
  }
  if (!allowedStates.includes(state))
    throw new Refused(
      `legacy state ${state} needs an explicit supported lifecycle mapping: ${name}`,
    );
  const title = content.match(/^#\s+(.+)$/m)?.[1] ?? path.posix.basename(name, '.md');
  const kind = splitDocumentStem(path.posix.basename(name, '.md')).kind || 'overview';
  const acceptanceRecord = answers.acceptanceRecords?.[name];
  if ((state === 'accepted' || state === 'active') && !acceptanceRecord?.trim())
    throw new Refused(
      'legacy ' +
        `${state}` +
        ' declaration needs an actual acceptance record before metadata ' +
        'conversion: ' +
        `${name}` +
        '; supply acceptanceRecords rather than inventing approval ' +
        'evidence',
    );
  const acceptance = acceptanceRecord ? `acceptance: ${JSON.stringify(acceptanceRecord)}\n` : '';
  return (
    '<!-- mdcomposer:meta\ntitle: ' +
    `${JSON.stringify(title)}` +
    '\nkind: ' +
    `${kind}` +
    '\nstate: ' +
    `${state}` +
    '\naudience: ' +
    `${name.startsWith('docs/public/') ? 'public' : 'internal'}` +
    '\nowner: ' +
    `${JSON.stringify(owner)}` +
    '\nupdated: ' +
    `${new Date().toISOString().slice(0, 10)}` +
    '\n' +
    `${acceptance}` +
    '-->\n\n' +
    `${content}`
  );
}

export function fillTemplate(text: string, values: Record<string, string>): string {
  const replace = (value: string): string =>
    value.replace(
      /\{\{([A-Z_]+)\}\}/g,
      (_match, key: string) => values[key] ?? 'not yet established',
    );
  return text
    .replace(
      /^(\s*[A-Za-z][A-Za-z0-9_-]*:\s*)(["'])(.*)\2\s*$/gm,
      (_line, prefix: string, quote: string, body: string) => {
        let decoded = body;
        if (quote === '"') {
          try {
            decoded = JSON.parse(`"${body}"`) as string;
          } catch {
            decoded = body;
          }
        }
        return `${prefix}${JSON.stringify(replace(decoded))}`;
      },
    )
    .replace(/\{\{([A-Z_]+)\}\}/g, (_match, key: string) => values[key] ?? 'not yet established');
}

export function contextDocument(
  name: string,
  track: string,
  answers: AnswersDocument,
  decisions: Record<string, unknown>,
  contextPath: string,
  mapping: Record<string, string>,
): string {
  const owner = String(decisions['project.owner'] ?? 'project-maintainer');
  const history = answers.history ?? [];
  const entries = history.length
    ? history
        .map((item) => {
          if (!item.sources?.length)
            throw new Refused(`historical observation needs source references: ${item.topic}`);
          const citations = item.sources.map((source) => {
            const label = source.replace(/([\\\[\]])/g, '\\$1');
            const link = `[${label}](<${source}>)`;
            return /^[a-z][a-z0-9+.-]*:/i.test(source)
              ? link
              : rewriteMarkdownLinks(link, 'repository-context-input.md', contextPath, mapping);
          });
          return (
            '### ' +
            `${item.topic}` +
            '\n\nEvidence status: ' +
            `${item.status ?? 'observed; acceptance unverified'}` +
            '.\n\n' +
            `${item.observation}` +
            '\n\nSources: ' +
            `${citations.join(', ')}` +
            '\n'
          );
        })
        .join('\n')
    : 'Historical constraints, rejected approaches, recurring issues, ' +
      'compatibility obligations, and unresolved discrepancies are not ' +
      'yet established. Consult repository history and current owners ' +
      'before relying on historical claims.\n';
  return (
    '# ' +
    `${name}` +
    ': repository context\n\n<!-- mdcomposer:meta\ntitle: ' +
    `${JSON.stringify(`${name} repository context`)}` +
    '\nkind: overview\nstate: draft\naudience: internal\nowner: ' +
    `${JSON.stringify(owner)}` +
    '\nupdated: ' +
    `${new Date().toISOString().slice(0, 10)}` +
    '\n-->\n\nAdoption route: ' +
    `${track}` +
    '. This record distinguishes observations from accepted ' +
    'policy.\n\n## Established choices\n\n```json\n' +
    `${JSON.stringify(decisions, null, 2)}` +
    '\n```\n\n## Historical context and open questions\n\n' +
    `${entries}`
  );
}

export function migrationMappings(
  files: string[],
  answers: AnswersDocument,
  naming: NamingConvention,
  kinds: string[],
  archiveRoot = 'docs/internal/_archive',
): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const [from, to] of Object.entries(answers.mappings ?? {})) {
    relativeName(from);
    relativeName(to);
    if (!files.includes(from)) throw new Refused(`migration source does not exist: ${from}`);
    if (
      fixedFilenames.has(path.posix.basename(from)) &&
      (path.posix.basename(from) !== path.posix.basename(to) ||
        (['AGENTS.md', 'SKILL.md', 'package.json'].includes(path.posix.basename(from)) &&
          from !== to))
    )
      throw new Refused(`host-required filename/location cannot be migrated: ${from}`);
    if (
      !/\.md$/i.test(from) &&
      !/(?:^|\/)(?:\.stavel\.json|package\.json|stavel\.config\.json)$/.test(from)
    )
      throw new Refused(
        'general migration cannot rename application source: ' +
          `${from}` +
          '; v1 covers documentation, instructions, configuration, and tool ' +
          'wiring',
      );
    mapping[from] = to;
  }
  for (const name of files) {
    if (!/\.md$/i.test(name) || fixedFilenames.has(path.posix.basename(name))) continue;
    if (!/^(?:docs\/|framework\/|examples\/)/.test(name) && !mapping[name]) continue;
    const proposed = mapping[name] ?? name;
    if (
      naming.shape === 'typed' &&
      !path.posix.basename(proposed, '.md').includes('.') &&
      !mapping[name]
    )
      throw new Refused(
        'document kind needs an explicit migration mapping: ' +
          `${name}` +
          '; discover its owner and role before generating a typed filename',
      );
    const archive = relativeName(archiveRoot);
    const typed = renameDocument(proposed, naming, kinds, proposed.startsWith(`${archive}/`));
    if (typed !== name) mapping[name] = typed;
  }
  validateDestinations(Object.values(mapping));
  return mapping;
}
