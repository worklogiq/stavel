import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { extractMarkdownLinks, planCompose } from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import path from 'node:path';
import { docFiles } from './document-context.service.js';
import type { PolicyDiagnostic, RuleModule } from './policy.types.js';
import { diagnostic, inside, posix, stringList } from './shared.service.js';

export const defaultStates = ['draft', 'accepted', 'active', 'complete', 'deprecated'];

export const statesRule: RuleModule = {
  id: 'doc-states',
  version: 1,
  applicability: 'Documents declaring lifecycle state',
  check(context, options) {
    const states = context.config.documentation?.states ?? defaultStates;
    return docFiles(context, options).flatMap((file) => {
      const { data } = resolveDocumentMetadata(
        fs.readFileSync(file, 'utf8'),
        posix(path.relative(context.root, file)),
        context.config.documentation,
      );
      if (data.state === undefined || (typeof data.state === 'string' && data.state.includes('{{')))
        return [];
      if (typeof data.state !== 'string')
        return [
          diagnostic(
            'doc-states',
            path.relative(context.root, file),
            'Document state must be a scalar string.',
            options,
          ),
        ];
      return states.includes(data.state)
        ? []
        : [
            diagnostic(
              'doc-states',
              path.relative(context.root, file),
              `Unknown document state: ${data.state}. Archive is a location, not an approval state.`,
              options,
            ),
          ];
    });
  },
};

export const audienceRule: RuleModule = {
  id: 'doc-audience',
  version: 1,
  applicability: 'Declared audiences and public Markdown references',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    const audienceFor = (file: string): string => {
      const audience =
        resolveDocumentMetadata(
          fs.readFileSync(file, 'utf8'),
          posix(path.relative(context.root, file)),
          context.config.documentation,
        ).data.audience ?? 'internal';
      return typeof audience === 'string' ? audience : 'invalid non-scalar audience';
    };
    for (const file of docFiles(context, options)) {
      const content = fs.readFileSync(file, 'utf8');
      const audience = audienceFor(file);
      if (!(context.config.documentation?.audiences ?? ['public', 'internal']).includes(audience))
        result.push(
          diagnostic(
            'doc-audience',
            path.relative(context.root, file),
            `Unknown audience: ${audience}`,
            options,
          ),
        );
      if (audience !== 'public') continue;
      for (const link of extractMarkdownLinks(content)) {
        if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(link.destination)) continue;
        const local = link.destination.split(/[?#]/)[0];
        let target: string;
        try {
          target = path.resolve(
            local.startsWith('/') ? context.root : path.dirname(file),
            decodeURIComponent(local.startsWith('/') ? `.${local}` : local),
          );
        } catch {
          continue;
        }
        if (
          inside(context.root, target) &&
          fs.existsSync(target) &&
          !fs.lstatSync(target).isSymbolicLink() &&
          inside(fs.realpathSync(context.root), fs.realpathSync(target)) &&
          fs.statSync(target).isFile() &&
          target.endsWith('.md') &&
          audienceFor(target) !== 'public'
        ) {
          result.push(
            diagnostic(
              'doc-audience',
              path.relative(context.root, file),
              'Public document links to internal document: ' +
                posix(path.relative(context.root, target)),
              options,
              link.line,
            ),
          );
        }
      }
    }
    const composition = planCompose({
      root: context.root,
      inputs: docFiles(context, options).map((file) => posix(path.relative(context.root, file))),
      operations: ['include', 'embed'],
      config: {
        roots: context.config.documentation?.roots,
        publication: context.config.documentation?.publication,
      },
    });
    result.push(
      ...composition.diagnostics
        .filter((item) => /composition|audience|publication|import|embed|include/.test(item.ruleId))
        .map((item) => ({ ...item, severity: options.severity ?? item.severity })),
    );
    return result;
  },
};

export const archiveRule: RuleModule = {
  id: 'doc-archive',
  version: 1,
  applicability: 'Historical references and execution artifact placement',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    const archive = context.config.documentation?.archive;
    const archiveRoot = path.resolve(context.root, archive?.root ?? 'docs/internal/_archive');
    const allowed = stringList((archive as Record<string, unknown> | undefined)?.allowedStates, [
      'complete',
      'deprecated',
    ]);
    const label = archive?.historicalHeading ?? 'Historical context (archived)';
    for (const file of docFiles(context, options)) {
      const content = fs.readFileSync(file, 'utf8');
      const relative = posix(path.relative(context.root, file));
      const metadata = resolveDocumentMetadata(
        content,
        relative,
        context.config.documentation,
      ).data;
      const state = metadata.state;
      if (inside(archiveRoot, file)) {
        if (state && !allowed.includes(String(state)))
          result.push(
            diagnostic(
              'doc-archive',
              relative,
              `Archived record must retain a supported historical state (${allowed.join(', ')}).`,
              options,
            ),
          );
        const audience = String(metadata.audience ?? 'internal');
        if (!(archive?.allowedAudiences ?? ['internal']).includes(audience))
          result.push(
            diagnostic(
              'doc-archive',
              relative,
              'Archived records must retain the configured historical audience.',
              options,
            ),
          );
        continue;
      }
      const lines = content.split(/\r?\n/);
      const marker = lines.findIndex(
        (line) => /^#{1,6}\s/.test(line) && line.replace(/^#{1,6}\s+/, '').trim() === label,
      );
      for (const link of extractMarkdownLinks(content)) {
        if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(link.destination)) continue;
        const target = path.resolve(path.dirname(file), link.destination.split(/[?#]/)[0]);
        if (!inside(archiveRoot, target)) continue;
        const between = marker >= 0 ? lines.slice(marker + 1, link.line - 1) : [];
        if (marker < 0 || marker >= link.line || between.some((line) => /^#{1,2}\s/.test(line)))
          result.push(
            diagnostic(
              'doc-archive',
              relative,
              `Historical links must appear under "${label}".`,
              options,
              link.line,
            ),
          );
      }
      const executionKinds = stringList(options.executionKinds, [
        'execution-plan',
        'execution-slices',
        'execution-prompt',
        'execution-slice',
        'macro-execution',
        'project-phase-status',
        'recon',
        'cutover',
        'issues',
      ]);
      // Metadata owns semantics. A suffix is only a legacy identity when kind is absent.
      const kind =
        typeof metadata.kind === 'string'
          ? metadata.kind
          : path.basename(file, '.md').split('.').slice(1).join('.');
      const execution = executionKinds.includes(kind);
      if (execution && state === 'complete')
        result.push(
          diagnostic(
            'doc-archive',
            relative,
            'Completed delivery artifacts belong in the configured archive.',
            options,
          ),
        );
      if (
        execution &&
        archive?.activeRoots?.length &&
        !archive.activeRoots.some((root) => inside(path.resolve(context.root, root), file))
      )
        result.push(
          diagnostic(
            'doc-archive',
            relative,
            'Active delivery artifact must live beside an owning area.',
            options,
          ),
        );
    }
    return result;
  },
};
