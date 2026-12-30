import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { InspectRepositoryOptions, RepositoryInspection } from './inspection.types.js';

import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  repositoryFiles,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { Inspection } from '../framework.types.js';
import { inspectTestLayout } from '../testing/testing.service.js';

import type { DiscoveryCandidate } from '../artifact/capability.types.js';
import { discoverCapabilities, capabilityCandidate } from './capability-discovery.service.js';
import { loadManifest } from './manifest.service.js';
import { discoverDefaultBranch } from './default-branch.service.js';

export function inspectRepository(options: InspectRepositoryOptions): RepositoryInspection {
  const root = targetRoot(options.root);
  const manifest = loadManifest(root);
  const distribution = locateDistribution(options.sourceRoot);
  const configuration = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: options.scope,
  });
  options.onProgress?.({ phase: 'inventory', files: 0 });
  const names = repositoryFiles(root);
  options.onProgress?.({ phase: 'inventory', files: names.length });
  const candidates: DiscoveryCandidate[] = [];
  const files = names.map((name, index) => {
    if (index % 100 === 0) options.onProgress?.({ phase: 'hashing', files: index, path: name });
    const bytes = fileBytes(root, name);
    if (bytes === null)
      throw new Refused(
        `scan input disappeared before reading: ${name}; retry inspection against a stable working tree`,
      );
    const file = { path: name, hash: digest(bytes), size: bytes.length };
    const candidate = capabilityCandidate(file, bytes, configuration.config.documentation);
    if (candidate) candidates.push(candidate);
    return file;
  });
  options.onProgress?.({ phase: 'hashing', files: files.length });
  const languages = new Set<string>();
  const languageExtensions: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.py': 'python',
    '.java': 'java',
    '.go': 'go',
    '.rs': 'rust',
    '.cs': 'csharp',
  };
  for (const name of names) {
    const language = languageExtensions[path.extname(name)];
    if (language) languages.add(language);
  }
  const packageFile = fileBytes(root, 'package.json');
  let packageScripts: Record<string, string> = {};
  const packageNotes: string[] = [];
  if (packageFile) {
    try {
      packageScripts =
        (JSON.parse(packageFile.toString('utf8')) as { scripts?: Record<string, string> })
          .scripts ?? {};
    } catch (error) {
      packageNotes.push(
        `package.json: could not inspect package metadata: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  const instructionFiles = names.filter((name) =>
    /(?:^|\/)(?:AGENTS|CLAUDE|GEMINI)\.md$/.test(name),
  );
  const documentRoots = [
    ...new Set([
      ...(configuration.config.documentation?.roots ?? []),
      'docs/internal',
      'docs/public',
      'docs/development',
      'framework',
      'docs',
    ]),
  ].filter((name) => fs.existsSync(contained(root, name)));
  const historySources = names.filter(
    (name) =>
      /(?:decisions|_archive|archive|recon|history|changelog|CHANGELOG)/.test(name) &&
      /\.(?:md|json)$/.test(name),
  );
  const gitHistory: NonNullable<Inspection['gitHistory']> = {
    entries: [],
    limit: 20,
    note: 'Git history unavailable or this target is not a repository. No Git mutations are performed.',
  };
  if (fs.existsSync(root)) {
    try {
      const gitRoot = execFileSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], {
        encoding: 'utf8',
        timeout: 5000,
        maxBuffer: 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (targetRoot(gitRoot) === root) {
        gitHistory.head = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {
          encoding: 'utf8',
          timeout: 5000,
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        const log = execFileSync(
          'git',
          [
            '-C',
            root,
            'log',
            '-n',
            '20',
            '--format=%H%x09%aI%x09%s',
            '--',
            'docs',
            'AGENTS.md',
            'README.md',
            'CLAUDE.md',
            'framework',
          ],
          {
            encoding: 'utf8',
            timeout: 5000,
            maxBuffer: 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
          },
        );
        gitHistory.entries = log
          .trim()
          .split(/\r?\n/)
          .filter(Boolean)
          .map((line) => {
            const [revision, date, ...subject] = line.split('\t');
            return { revision, date, subject: subject.join('\t') };
          });
        gitHistory.note =
          'At most 20 recent instruction/document changes. Commit subjects are historical observations, ' +
          'not accepted requirements; inspect relevant source records before relying on them.';
      }
    } catch {
      /* Missing Git, an unborn branch, or inaccessible history is reported as unavailable evidence. */
    }
  }
  const testLayout = inspectTestLayout(names);
  return {
    schemaVersion: 1,
    root,
    exists: fs.existsSync(root),
    files,
    instructionFiles,
    documentRoots,
    languages: [...languages].sort(),
    packageScripts,
    defaultBranch: discoverDefaultBranch(root),
    manifest,
    historySources,
    gitHistory,
    testLayout,
    configuration,
    capabilities: discoverCapabilities(configuration, files, candidates, options.scope),
    notes: [
      'Observed code and history are evidence, not acceptance. ' +
        'No target code, Git mutations, or network operations were executed.',
      `Test placement evidence: ${testLayout.layout}; ${testLayout.colocated.length} colocated, ` +
        `${testLayout.separate.length} separate, ${testLayout.unclassified.length} unclassified. ` +
        'Reuse accepted policy; observations do not accept a layout or move tests.',
      ...packageNotes,
    ],
  };
}
