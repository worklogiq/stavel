import type { ManagedSkillHost } from './managed-skills.types.js';

export const hosts: ManagedSkillHost[] = ['codex', 'claude-code'];

export const choicesPath = '.stavel/skills.config.json';

export const defaults: Record<ManagedSkillHost, string> = {
  codex: '.agents/skills/stavel',
  'claude-code': '.claude/skills/stavel',
};
