import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { applyManagedSkills } from '../managed-skills/managed-skills.service.js';
import { planManagedSkills } from '../managed-skills/planning.service.js';

export let selectedInitHome: string | undefined;

export function initSkillArguments(): string[] {
  if (!selectedInitHome) {
    selectedInitHome = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-init-selected-home-')),
    );
    applyManagedSkills(
      planManagedSkills({
        sourceRoot: process.cwd(),
        userHome: selectedInitHome,
        hosts: ['codex'],
        operation: 'install',
        saveChoices: true,
        alignment: {
          confirmed: true,
          instruction:
            'user:fixture:prepare-isolated-matching-skill-before-repository-init-assertions',
        },
      }),
    );
  }
  return ['--user-home', selectedInitHome, '--agent', 'codex'];
}

test.after(() => {
  if (selectedInitHome) fs.rmSync(selectedInitHome, { recursive: true, force: true });
});
