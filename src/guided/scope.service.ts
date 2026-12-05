import fs from 'node:fs';
import path from 'node:path';
import { contained, targetRoot } from '../filesystem/filesystem.service.js';
import type { DiscoverScopeOptions, ScopeResult } from './guided.types.js';

export function discoverScope(options: DiscoverScopeOptions = {}): ScopeResult {
  if (options.target) {
    const root = targetRoot(options.target);
    return {
      state: 'selected',
      root,
      candidates: [{ path: root, evidence: ['explicit --target'] }],
    };
  }
  const cwd = targetRoot(options.cwd ?? process.cwd());
  const candidates: ScopeResult['candidates'] = [];
  let cursor = cwd;
  while (true) {
    const evidence: string[] = [];
    for (const name of [
      '.stavel.json',
      'stavel.config.json',
      '.stavel-config/stavel.config.json',
      'package.json',
      'pnpm-workspace.yaml',
      'pyproject.toml',
      'Cargo.toml',
      'go.mod',
      'pom.xml',
      'build.gradle',
      'build.gradle.kts',
      '.git',
    ])
      if (fs.existsSync(contained(cursor, name))) evidence.push(name);
    if (evidence.length) candidates.push({ path: cursor, evidence });
    if (evidence.includes('.git') || path.dirname(cursor) === cursor) break;
    cursor = path.dirname(cursor);
  }
  if (candidates.length > 1) return { state: 'ambiguous', candidates };
  const root = candidates[0]?.path ?? cwd;
  return {
    state: 'selected',
    root,
    candidates: candidates.length
      ? candidates
      : [{ path: root, evidence: ['current directory; no competing boundary found'] }],
  };
}
