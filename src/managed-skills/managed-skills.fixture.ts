import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ManagedSkillsOptions, ManagedSkillsPlan } from './managed-skills.types.js';
import { planManagedSkills } from './planning.service.js';
export const alignment = {
  confirmed: true,
  instruction: 'Install and maintain only the selected isolated fixture hosts.',
};
export function write(root: string, name: string, bytes: string): void {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}
export function fixture(t: {
  after(fn: () => void): void;
}): ManagedSkillsOptions & { sourceRoot: string; userHome: string } {
  const directory = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-managed-')),
  );
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const sourceRoot = path.join(directory, 'source');
  const userHome = path.join(directory, 'home');
  const files = {
    'config/assets.catalog.json': JSON.stringify({
      product: 'stavel',
      schemaVersion: 1,
      assets: [
        { source: 'docs/example.guide.md', target: 'docs/example.guide.md', role: 'documentation' },
        {
          source: 'runtime/git-hook.cjs',
          target: '.stavel/git-hook.cjs',
          role: 'git-hook-runtime',
        },
      ],
      skill: { source: 'skills/stavel' },
    }),
    'config/default.profile.json': JSON.stringify({ schemaVersion: 1, id: 'fixture', version: 3 }),
    'config/decisions.catalog.json': JSON.stringify({ schemaVersion: 1, questions: [] }),
    VERSION: '1.0.0\n',
    LICENSE: 'MIT fixture license\n',
    'docs/example.guide.md': '# Portable guide\n',
    'runtime/git-hook.cjs': 'hook fixture\n',
    'skills/stavel/SKILL.md': '---\nname: stavel\ndescription: Fixture skill\n---\n# Skill\n',
    'skills/stavel/agents/openai.yaml': 'display_name: Fixture\n',
    'dist/stavel.cli.cjs': '/* bundled matching CLI */\n',
    'dist/stavel.runtime.cjs': '// bundled runtime fixture\n',
    'dist/stavel.git-hook.cjs': '/* matching Git runtime */\n',
    'dist/mdcomposer.cli.cjs': '/* bundled Markdown CLI */\n',
    'dist/runtime.LEGAL.txt': 'Dependency license\n',
    'dist/THIRD-PARTY-NOTICES.txt': 'Dependency notices\n',
  };
  for (const [name, bytes] of Object.entries(files)) write(sourceRoot, name, bytes);
  return { sourceRoot, userHome, hosts: ['codex', 'claude-code'] };
}
export function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  const visit = (directory: string) => {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, item.name),
        name = path.relative(root, full).replace(/\\/g, '/');
      if (item.isDirectory()) {
        result[`${name}/`] = 'directory';
        visit(full);
      } else result[name] = fs.readFileSync(full).toString('base64');
    }
  };
  if (fs.existsSync(root)) visit(root);
  return result;
}
export function plan(
  options: ManagedSkillsOptions,
  operation: 'install' | 'update' | 'remove' = 'install',
  extras: { saveChoices?: boolean; allowDowngrade?: boolean } = {},
): ManagedSkillsPlan {
  return planManagedSkills({ ...options, operation, alignment, ...extras });
}
