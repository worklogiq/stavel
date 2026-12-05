import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { FrameworkConfig } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { verifyGitGuardActivation } from './activation-preflight.service.js';
import { planGitGuardInstallation } from './installation.service.js';

const executable = (process.env.PATH ?? '')
  .split(path.delimiter)
  .map((directory) => path.join(directory, process.platform === 'win32' ? 'git.exe' : 'git'))
  .find((filename) => fs.existsSync(filename))!;

export const bundlePath =
  process.env.STAVEL_TEST_GUARD_BUNDLE ?? path.resolve('dist/stavel.git-hook.cjs');

const isolation = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-git-env-'));

process.env.GIT_CONFIG_GLOBAL = path.join(isolation, 'empty-global');

process.env.GIT_CONFIG_NOSYSTEM = '1';

export const alignment = {
  confirmed: true,
  instruction: 'user:fixture:explicit-guard-assets-and-local-activation',
};

export const configuration = (hooksPath = '.stavel-hooks'): FrameworkConfig => ({
  schemaVersion: 1,
  workflow: {
    gitProtection: { enabled: true, protectedBranches: ['main', 'release/stable'], hooksPath },
  },
});

export function g(
  root: string,
  args: string[],
  options: { allowFailure?: boolean; env?: NodeJS.ProcessEnv } = {},
) {
  const result = spawnSync(executable, ['-C', root, ...args], {
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
    timeout: 30000,
    env: options.env ?? process.env,
  });
  if (!options.allowFailure)
    assert.equal(
      result.status,
      0,
      `${args.join(' ')}\n${result.stderr}\n${result.error?.message ?? ''}`,
    );
  return result;
}

export function write(root: string, name: string, value: string | Buffer | object): void {
  const filename = path.join(root, name);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(
    filename,
    typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2),
  );
}

export function fixture(t: { after(callback: () => void): void }, git = true) {
  const directory = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-git-guard-')),
    ),
    root = path.join(directory, 'repo');
  fs.mkdirSync(root);
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  if (git) {
    g(root, ['init', '--initial-branch=main']);
    g(root, ['config', 'user.name', 'Guard fixture']);
    g(root, ['config', 'user.email', 'guard@example.invalid']);
    write(root, 'seed.txt', 'seed');
    g(root, ['add', 'seed.txt']);
    g(root, ['commit', '-m', 'fixture seed before guard installation']);
  }
  write(root, 'stavel.config.json', configuration());
  return { root, directory };
}

export function install(root: string) {
  const plan = planGitGuardInstallation({ root, bundlePath, alignment });
  applyPlan(plan.assets);
  assert.equal(verifyGitGuardActivation(plan.activation!), true);
  return plan;
}

export function snapshot(root: string): Record<string, string> {
  const output: Record<string, string> = {};
  const walk = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name),
        name = path.relative(root, filename).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        output[`${name}/`] = '';
        walk(filename);
      } else output[name] = fs.readFileSync(filename).toString('base64');
    }
  };
  walk(root);
  return output;
}
