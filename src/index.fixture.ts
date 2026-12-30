import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { jsonText } from './filesystem/filesystem.service.js';
import type { AnswersDocument, MigrationPlan } from './framework.types.js';
import { createPlan } from './planning/planning.service.js';

export const projectRoot = process.cwd();
export function write(root: string, name: string, contents: string | Uint8Array): void {
  const absolute = path.join(root, name);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, contents);
}
export function snapshot(root: string): Record<string, string> {
  const output: Record<string, string> = {};
  if (!fs.existsSync(root)) return output;
  const visit = (directory: string, relative: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === '.stavel') continue;
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(path.join(directory, entry.name), name);
      else if (entry.isFile())
        output[name] = fs.readFileSync(path.join(directory, entry.name)).toString('base64');
    }
  };
  visit(root, '');
  return output;
}
export const metadata = (title: string, kind: string, text = ''): string =>
  `# ${title}\n\n<!-- mdcomposer:meta\ntitle: ${JSON.stringify(title)}\nkind: ${kind}\n` +
  `state: draft\naudience: internal\nowner: test-maintainer\nupdated: 2026-11-25\n-->\n\n${text}`;
export function fixture(): {
  directory: string;
  root: string;
  sourceRoot: string;
  answers: AnswersDocument;
} {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-node-'));
  const root = path.join(directory, 'project');
  const sourceRoot = path.join(directory, 'distribution');
  const entries = {
    index: 'docs/internal/index.md',
    constitution: 'docs/internal/process/development-constitution.policy.md',
    profile: 'docs/internal/dev/project-profile.overview.md',
  };
  const sources: Record<string, string> = {
    [entries.index]:
      '# Development framework\n\n[Constitution](./process/development-constitution.policy.md)\n' +
      '[Profile template](./templates/project-profile.template.md)\n',
    [entries.constitution]: metadata(
      'Development constitution',
      'policy',
      '[Index](../index.md)\n\n## Preserve intent\n\nKeep required mechanisms.\n',
    ),
    'docs/internal/dev/adoption.guide.md': metadata('Adoption', 'guide', '[Index](../index.md)\n'),
    'docs/internal/templates/agents.template.md': metadata(
      '{{PROJECT_NAME}} instructions',
      'template',
      '[Index]({{INDEX_PATH}})\n[Constitution]({{CONSTITUTION_PATH}})\n[Profile]({{PROFILE_PATH}})\n',
    ),
    'docs/internal/templates/project-profile.template.md': metadata(
      '{{PROJECT_NAME}} profile',
      'template',
      'Route: {{TRACK}}\n\nAcceptance: pending maintainer review.\n\n[Index]({{INDEX_PATH}})\n' +
        '[Constitution]({{CONSTITUTION_PATH}})\n\n## Local choices\n\n{{DECISIONS_JSON}}\n',
    ),
  };
  for (const [name, text] of Object.entries(sources)) write(sourceRoot, name, text);
  write(
    sourceRoot,
    'config/assets.catalog.json',
    jsonText({
      product: 'stavel',
      schemaVersion: 1,
      assets: Object.keys(sources).map((name) => ({
        source: name,
        target: name,
        role: name.includes('/templates/') ? 'template' : 'framework',
      })),
      entrypoints: entries,
      agentsTemplate: 'docs/internal/templates/agents.template.md',
      profileTemplate: 'docs/internal/templates/project-profile.template.md',
      skill: { source: 'skills/stavel' },
    }),
  );
  write(
    sourceRoot,
    'config/default.profile.json',
    jsonText({
      schemaVersion: 1,
      id: 'default',
      version: 1,
      documentation: {
        roots: ['docs/internal'],
        naming: { shape: 'typed', identifierCase: 'kebab' },
        kinds: ['policy', 'guide', 'overview', 'template', 'design', 'recon'],
        metadata: { requiredFields: ['title', 'kind', 'state', 'audience', 'owner', 'updated'] },
        states: ['draft', 'accepted', 'active', 'complete', 'deprecated'],
      },
      rules: {
        'docs-impact': false,
        'source-naming': false,
        'doc-naming': true,
        'doc-metadata': true,
        'doc-states': true,
        'doc-audience': true,
        'doc-archive': true,
        encoding: true,
      },
    }),
  );
  write(
    sourceRoot,
    'config/decisions.catalog.json',
    jsonText({
      schemaVersion: 1,
      questions: [
        { id: 'project.name', group: 'project', prompt: 'Name?', required: true, type: 'text' },
        { id: 'project.intent', group: 'project', prompt: 'Intent?', required: true, type: 'text' },
        {
          id: 'documentation.naming.style',
          group: 'documentation',
          prompt: 'Naming?',
          required: true,
          options: ['typed', 'camelCase', 'snake_case', 'kebab-case', 'PascalCase'],
          default: 'typed',
        },
        {
          id: 'documentation.naming.identifierCase',
          group: 'documentation',
          prompt: 'Case?',
          required: true,
          options: ['camel', 'snake', 'kebab', 'pascal', 'any'],
          default: 'kebab',
          applicability: { answer: 'documentation.naming.style', equals: 'typed' },
        },
      ],
    }),
  );
  write(sourceRoot, 'VERSION', '0.1.0\n');
  write(sourceRoot, 'LICENSE', 'MIT License\nCopyright example\n');
  write(
    sourceRoot,
    'skills/stavel/SKILL.md',
    '---\nname: stavel\ndescription: Test skill\n---\n\n# Stavel\n\n' +
      '[Framework](assets/framework/docs/internal/index.md)\n',
  );
  const executable = path.join(projectRoot, 'dist/stavel.cli.cjs');
  if (fs.existsSync(executable))
    write(sourceRoot, 'dist/stavel.cli.cjs', fs.readFileSync(executable));
  for (const name of fs.readdirSync(path.join(projectRoot, 'dist')))
    if (
      name === 'mdcomposer.cli.cjs' ||
      name === 'stavel.runtime.cjs' ||
      name.endsWith('.LEGAL.txt') ||
      name === 'THIRD-PARTY-NOTICES.txt'
    )
      write(sourceRoot, `dist/${name}`, fs.readFileSync(path.join(projectRoot, 'dist', name)));
  const answers: AnswersDocument = {
    answers: {
      'project.name': 'Example',
      'project.intent': 'A small verifiable fixture',
      'documentation.naming.style': 'typed',
      'documentation.naming.identifierCase': 'kebab',
    },
    alignment: {
      confirmed: true,
      instruction: 'User requested adoption with these reviewed defaults.',
    },
    useDefaults: true,
  };
  return { directory, root, sourceRoot, answers };
}
export const planFor = (
  f: ReturnType<typeof fixture>,
  overrides: Partial<Parameters<typeof createPlan>[0]> = {},
): MigrationPlan =>
  createPlan({
    root: f.root,
    sourceRoot: f.sourceRoot,
    name: 'Example',
    track: 'existing',
    answers: f.answers,
    ...overrides,
  });
