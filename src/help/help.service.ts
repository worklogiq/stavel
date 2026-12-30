import { loadArtifactCatalog, queryArtifacts } from '../artifact/artifact-catalog.service.js';
import type { ArtifactCatalog } from '../artifact/artifact.types.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { commands, modes } from './help.defaults.js';
import type { EffectiveHelp, HelpOptions } from './help.types.js';

/** Read-only shared help. General help deliberately never resolves or reads target configuration. */
export function effectiveHelp(options: HelpOptions = {}): EffectiveHelp {
  const distribution = locateDistribution(options.sourceRoot);
  const result: EffectiveHelp = {
    product: 'stavel',
    schemaVersion: 1,
    version: distribution.version,
    contextual: options.contextual === true,
    commands: [],
    modes: [],
    artifacts: [],
    notes: [
      'Use --version, -v or --v alone. If a PowerShell shim is blocked, inspect command precedence ' +
        'and policy. Select a permitted absolute Node executable and complete CLI entry.',
      'CLI plan prepares adoption/migration operations. Agent PLAN ' + 'prepares delivery slices.',
      'Agent workflows are guidance; they are not CLI ' +
        'execute/design/strict subcommands or a universal host invocation ' +
        'syntax.',
      'General help reads package assets only. Contextual help reads ' +
        'repository policy without running configured commands.',
      'Generation never records acceptance, runs application code, ' +
        'creates tracker issues, commits or publishes by itself.',
      'AI-authored migrations/repairs may be nondeterministic; a ' +
        'deterministic applicator does not prove transformation ' +
        'correctness.',
      'Standalone IDEA/TASK/work: work archive --id ID --instruction SOURCE ' +
        '[--capability OWNER] [--companion PATH] [--replacement ID] ' +
        '[--preview|--apply]. For multiple companions use --input FILE. ' +
        'Archive preserves work status; save the preview for apply --plan FILE. ' +
        'Recover with migrate resume/rollback --journal FILE.',
      '--performed-by agent describes AI-authored semantic transformations, ' +
        'not who invoked a deterministic command. Ordinary work update uses ' +
        'deterministic provenance and retains its semantic-repair refusal.',
    ],
  };
  let catalog: ArtifactCatalog | undefined;
  try {
    catalog = loadArtifactCatalog(options.sourceRoot);
  } catch (error) {
    result.notes.push(`Artifact catalog unavailable: ${(error as Error).message}`);
  }
  let configuration: FrameworkConfig = distribution.config;
  result.conventions = {
    naming: configuration.documentation?.naming,
    testing: configuration.testing,
    stories: configuration.workflow?.stories,
    commits: configuration.workflow?.commits,
    review: configuration.workflow?.review,
    owners: configuration.documentation?.owners ?? [],
    provenance: {
      source: 'config/default.profile.json',
      layer: 'packaged-baseline',
      version: `${configuration.id ?? 'default'}@${configuration.version ?? 1}`,
    },
  };
  if (result.contextual) {
    const resolution = resolveRepositoryConfiguration({
      root: options.root ?? process.cwd(),
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
      scope: options.scope,
    });
    result.configuration = resolution;
    configuration = resolution.config;
    result.conventions = {
      naming: configuration.documentation?.naming,
      testing: configuration.testing,
      stories: configuration.workflow?.stories,
      commits: configuration.workflow?.commits,
      review: configuration.workflow?.review,
      owners: resolution.owners,
      provenance: {
        source: resolution.kind,
        layer: 'effective-repository',
        version: `${resolution.baseline.id}@${resolution.baseline.version}`,
      },
    };
  }
  for (const [name, summary, subcommands, example] of commands)
    result.commands.push({
      id: `command.${name}`,
      name,
      summary,
      interface: 'cli',
      availability: 'available',
      reason: 'Implemented by the installed Stavel CLI; input readiness is evaluated when invoked.',
      prerequisites:
        name === 'help'
          ? []
          : ['Complete Stavel package or skill export; command-specific input and authority.'],
      examples: [example],
      provenance: {
        source: `stavel:command.${name}`,
        version: distribution.version,
        layer: 'installed',
      },
      ...(subcommands.length ? { subcommands } : {}),
    });
  if (!catalog) {
    const artifactsCommand = result.commands.find((command) => command.id === 'command.artifacts')!;
    artifactsCommand.availability = 'unavailable';
    artifactsCommand.reason =
      'The installed portable artifact catalog/templates are missing or ' +
      'invalid; inspect the help notes and repair the package.';
  }
  const exportCommand = result.commands.find((command) => command.id === 'command.export-skill')!;
  const skillSource = distribution.catalog.skill?.source ?? 'skills/stavel';
  if (
    !fileBytes(distribution.root, `${skillSource}/SKILL.md`)?.toString('utf8').trim() ||
    !fileBytes(distribution.root, 'dist/stavel.cli.cjs') ||
    !fileBytes(distribution.root, 'dist/stavel.runtime.cjs') ||
    !fileBytes(distribution.root, 'dist/mdcomposer.cli.cjs')
  ) {
    exportCommand.availability = 'unavailable';
    exportCommand.reason =
      'Export requires the complete built source/npm package with ' +
      'canonical skill metadata and binaries; a relocated skill can run ' +
      'its tools but cannot re-export that source package.';
  }
  result.commands
    .find((command) => command.id === 'command.packet')!
    .examples.push(
      'stavel packet read --diagnose --input packet.manifest.json',
      'stavel packet close --input ' +
        'docs/internal/product/capabilities/example/execution/change/packe' +
        't.manifest.json',
    );
  const selectedModes = configuration.workflow?.modes;
  if (
    selectedModes !== undefined &&
    (!Array.isArray(selectedModes) ||
      selectedModes.some((mode) => typeof mode !== 'string' || !mode.trim()))
  )
    throw new Refused('workflow.modes must be an explicit array of mode names for contextual help');
  const normalized = (value: string): string => value.trim().toUpperCase().replace(/[-_]/g, ' ');
  for (const [id, name, summary, prerequisites] of modes) {
    const prompt = `docs/internal/process/prompts/${id}.prompt.md`;
    const portable = distribution.catalog.assets.some((asset) => asset.source === prompt);
    const present =
      portable && Boolean(fileBytes(distribution.root, prompt)?.toString('utf8').trim());
    const enabled =
      !selectedModes ||
      (selectedModes as string[]).some(
        (mode) => normalized(mode) === name || normalized(mode) === id.toUpperCase(),
      );
    result.modes.push({
      id: `mode.${id}`,
      name,
      summary,
      interface: 'agent',
      availability: present && enabled ? 'available' : 'unavailable',
      reason: !present
        ? 'The required portable prompt is missing or empty; repair the ' +
          'package/export before using this mode.'
        : !enabled
          ? 'Excluded by the explicitly selected repository mode vocabulary.'
          : 'Portable guidance is installed; an agent performs the workflow ' +
            'within actual task authority.',
      prerequisites,
      examples: [`Ask your agent to use Stavel ${name} for the selected task.`],
      prompt,
      provenance: {
        source: !enabled ? 'workflow.modes' : prompt,
        version: distribution.version,
        layer: !enabled ? 'repository' : 'installed',
      },
    });
  }
  for (const mode of (selectedModes ?? []) as string[])
    if (
      !modes.some(
        ([id, name]) => normalized(mode) === name || normalized(mode) === id.toUpperCase(),
      )
    )
      result.modes.push({
        id: `mode.custom.${mode}`,
        name: mode,
        summary: 'Repository-selected custom mode.',
        interface: 'agent',
        availability: 'unavailable',
        reason:
          'No installed portable prompt is registered for this custom mode; ' +
          'consult its accepted repository owner.',
        prerequisites: ['An explicit repository-owned mode contract and guidance.'],
        examples: [],
        provenance: {
          source: 'workflow.modes',
          version: distribution.version,
          layer: 'repository',
        },
      });
  const selection = catalog
    ? queryArtifacts({ catalog, definitions: result.configuration?.definitions })
    : { artifacts: [], omitted: [], unresolved: [] };
  if (selection.unresolved.length) result.notes.push(...selection.unresolved);
  for (const artifact of selection.artifacts)
    result.artifacts.push({
      id: artifact.id,
      name: artifact.title,
      summary: `${artifact.family}: ${artifact.kind}; applicable to ${artifact.surfaces.join(', ')}.`,
      interface: 'artifact',
      availability: 'available',
      reason:
        'Portable definition selected by effective configuration; actual ' +
        'facts, ownership and template inputs are checked before ' +
        'rendering.',
      prerequisites: artifact.requiredFacts.map((fact) => `Aligned fact: ${fact}`),
      examples: ['stavel artifacts plan --input artifact-input.json'],
      provenance: {
        source:
          result.configuration?.provenance[`workflow.definitions.artifacts.${artifact.id}`]
            ?.source ?? 'config/artifacts.catalog.json',
        version: String(artifact.version ?? catalog!.version),
        layer:
          result.configuration?.provenance[`workflow.definitions.artifacts.${artifact.id}`]
            ?.layer ?? 'baseline',
      },
    });
  for (const omitted of selection.omitted.filter((item) => item.id.startsWith('artifact.')))
    result.artifacts.push({
      id: omitted.id,
      name: catalog!.artifacts.find((artifact) => artifact.id === omitted.id)?.title ?? omitted.id,
      summary: 'Omitted artifact definition.',
      interface: 'artifact',
      availability: 'unavailable',
      reason: omitted.reason,
      prerequisites: [],
      examples: [],
      provenance: {
        source:
          result.configuration?.provenance[`workflow.definitions.artifacts.${omitted.id}`]
            ?.source ?? 'effective artifact selection',
        version: String(catalog!.version),
        layer: 'repository',
      },
    });
  if (!result.contextual)
    result.notes.push(
      'Displayed conventions are packaged baseline defaults, not ' +
        'resolved target settings. Repositories can override accepted ' +
        'conventions; use contextual help to explain actual choices.',
      'External stories remain valid inputs. PLAN produces delivery slices.',
    );
  else if (configuration.workflow?.stories)
    result.notes.push(
      'Native story generation is retired. Historical selection ' +
        configuration.workflow.stories.generation +
        (configuration.workflow.stories.generation === 'always'
          ? ' requires a reviewed policy amendment before planning.'
          : ' is retained for reference.'),
    );
  return result;
}
