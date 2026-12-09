import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeDocumentationImpact,
  parseChangesetAttestation,
} from './documentation-impact.rule.js';
import type { ImpactMapping } from './documentation-impact.types.js';
import type { RuleModule } from './policy.types.js';
import { diagnostic, inside, matchesAny, stringList } from './shared.service.js';

export const impactRule: RuleModule = {
  id: 'docs-impact',
  version: 1,
  applicability: 'Changed source files with configured documentation owners',
  check(context, options) {
    const mappings = (Array.isArray(options.mappings) ? options.mappings : []) as ImpactMapping[];
    if (!mappings.length)
      return [
        diagnostic(
          'docs-impact',
          '.',
          'Documentation-impact assessment is enabled but no mappings are configured. ' +
            'Select source/document owners or explicitly disable this rule.',
          { severity: options.severity ?? 'warning' },
        ),
      ];
    let changedFiles = context.changedFiles ?? stringList(options.files);
    if (!changedFiles.length && options.baseRef) {
      try {
        changedFiles = execFileSync('git', ['diff', '--name-only', String(options.baseRef), '--'], {
          cwd: context.root,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        })
          .trim()
          .split(/\r?\n/)
          .filter(Boolean);
      } catch {
        return [
          diagnostic(
            'docs-impact',
            '.',
            'Cannot inspect requested Git base; provide changed files or a valid baseRef.',
            { severity: 'error' },
          ),
        ];
      }
    }
    const attestations = changedFiles
      .filter(
        (file) =>
          file.endsWith('.md') &&
          matchesAny(file, stringList(options.attestationSources, ['.changeset/**', 'docs/**'])),
      )
      .flatMap((file) => {
        const target = path.resolve(context.root, file);
        return inside(context.root, target) &&
          fs.existsSync(target) &&
          !fs.lstatSync(target).isSymbolicLink() &&
          inside(fs.realpathSync(context.root), fs.realpathSync(target))
          ? [parseChangesetAttestation(file, fs.readFileSync(target, 'utf8'))]
          : [];
      });
    const impact = analyzeDocumentationImpact(changedFiles, {
      mappings,
      attestations,
      servedDocs: stringList(options.servedDocs),
      requireChangesetForServedDocs: options.requireChangesetForServedDocs === true,
      ignored: stringList(options.ignore),
    });
    return [
      ...impact.errors.map((message) =>
        diagnostic('docs-impact', '.', message, { severity: 'error' }),
      ),
      ...impact.warnings.map((message) =>
        diagnostic('docs-impact', '.', message, { severity: options.severity ?? 'warning' }),
      ),
    ];
  },
};
