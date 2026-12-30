import embedded from '../../config/changes.catalog.json' with { type: 'json' };
import type { Distribution } from '../framework.types.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import { compare, hash, includes, releaseBytes, releaseJson } from './release-data.service.js';
import {
  clauses,
  matches,
  publisher,
  releaseFile,
  type ReleaseEntry,
} from './release-catalog.service.js';

interface HintOptions {
  distribution: Distribution;
  resolution: ResolvedRepositoryConfiguration;
  flags: Set<string>;
  scope?: string;
  interactive?: boolean;
  env?: NodeJS.ProcessEnv;
  session?: { seen: Set<string>; quiet?: boolean; settled?: Set<string> };
}

// Called only after successful human status. No discovery, history traversal,
// probing or fallback reads. Suppression never suppresses an owner check.
export function releaseHint(root: string, options: HintOptions): string | undefined {
  try {
    const {
      distribution,
      resolution,
      scope,
      flags,
      session,
      interactive = process.stdout.isTTY && process.stderr.isTTY,
      env = process.env,
    } = options;
    if (
      !interactive ||
      session?.quiet ||
      env.CI ||
      env.CODEX_THREAD_ID ||
      env.CLAUDECODE ||
      env.STAVEL_AGENT ||
      ['off', 'false', '0', 'quiet'].includes(env.STAVEL_RELEASE_HINTS ?? '') ||
      [...flags].some((f) =>
        ['quiet', 'json', 'non-interactive', 'preview', 'dry-run', 'help', 'version'].includes(f),
      ) ||
      (scope && scope !== 'repository') ||
      resolution.root !== root ||
      resolution.reviewRef ||
      resolution.config.workflow?.releaseHints === false ||
      resolution.config.workflow?.context?.use === 'checks-only' ||
      distribution.version !== embedded.target ||
      embedded.source !== publisher ||
      !distribution.catalog.assets.some((a) => a.source === releaseFile)
    )
      return;
    const bytes = releaseBytes(root, '.stavel.json', 65536);
    if (!bytes) return;
    const m = releaseJson<{
      product: string;
      format: number;
      framework_version: string;
      files: Record<string, string>;
      entrypoint: string;
      alignment?: { confirmed: boolean; instruction: string };
    }>(bytes);
    if (
      m.product !== 'stavel' ||
      ![2, 3].includes(m.format) ||
      m.alignment?.confirmed !== true ||
      typeof m.alignment.instruction !== 'string' ||
      !m.alignment.instruction.trim() ||
      !['AGENTS.md', 'stavel-agents.policy.md'].includes(m.entrypoint) ||
      !includes(embedded.supportedFrom, m.framework_version) ||
      compare(m.framework_version, embedded.target) >= 0
    )
      return;
    const entry = releaseBytes(root, m.entrypoint, 65536 - bytes.length);
    if (!entry?.length || !m.files || typeof m.files !== 'object' || Array.isArray(m.files)) return;
    const facts = {
      scope: 'repository',
      setup: m.format === 2 ? ('legacy' as const) : ('existing' as const),
      use: 'engineering' as const,
      philosophies: !!resolution.config.philosophies,
      packs: !!resolution.config.philosophies?.packs.length,
    };
    const ids = (embedded.changes as ReleaseEntry[])
      .filter(
        (e) =>
          compare(e.introduced, m.framework_version) > 0 &&
          includes(e.targetRange, embedded.target) &&
          (!e.fromRange || includes(e.fromRange, m.framework_version)) &&
          clauses(e).some((c) => matches(c, facts) === 'yes') &&
          !session?.settled?.has(e.id + ':' + e.revision),
      )
      .map((e) => [e.id, e.revision]);
    if (!ids.length) return;
    const key = hash([root, publisher, embedded.target, ids]);
    if (session?.seen.has(key)) return;
    session?.seen.add(key);
    return 'Stavel release changes may apply. Run stavel changes.\n';
  } catch {
    return;
  }
}
