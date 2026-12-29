import { build } from 'esbuild';
import { readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';

const require = createRequire(import.meta.url);
const markdownDependency = {
  name: 'markdown-commonjs',
  setup(builder) {
    builder.onResolve({ filter: /^@worklogiq\/mdcomposer$/ }, () => ({
      path: require.resolve('@worklogiq/mdcomposer'),
    }));
  },
};

const ignored = new Set([
  '.git',
  '.stavel',
  'node_modules',
  'dist',
  '.generated',
  '.verification',
  '.cache',
  '.venv',
  'coverage',
]);
const walk = (directory) =>
  readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .flatMap((entry) => {
      if (entry.isSymbolicLink() || ignored.has(entry.name)) return [];
      const name = join(directory, entry.name);
      return entry.isDirectory()
        ? walk(name)
        : entry.isFile() && name.endsWith('.test.ts')
          ? [name]
          : [];
    });
const sources = walk('.');
if (sources.length === 0) throw new Error('No Node tests were found.');
mkdirSync('.generated/tests', { recursive: true });
const outputs = [];
const isolatedOutputs = [];
for (const [index, source] of sources.entries()) {
  const outfile = `.generated/tests/${index}-${source.split(/[\\/]/).at(-1).replace(/\.ts$/, '.cjs')}`;
  await build({
    entryPoints: [source],
    outfile,
    bundle: true,
    platform: 'node',
    target: 'node20.19',
    format: 'cjs',
    plugins: [markdownDependency],
    define: { 'import.meta.url': 'undefined' },
  });
  // These end-to-end init and update cases share the checkout's large distribution with
  // other Git/packaging fixtures. Run their file without competing test files;
  // its individual assertions and subprocess deadlines stay unchanged.
  if (
    ['src/cli/stavel.cli.test.ts', 'src/managed-skills/update.cli.test.ts'].includes(
      source.replaceAll('\\', '/'),
    )
  )
    isolatedOutputs.push(outfile);
  else outputs.push(outfile);
}
// Real Git/Node fixtures and their journals share machine resources across files.
const fileConcurrency = Math.max(1, Math.min(4, availableParallelism() - 1));
let exitCode = 0;
for (const [files, concurrency] of [
  [outputs, fileConcurrency],
  [isolatedOutputs, 1],
]) {
  if (!files.length) continue;
  const result = spawnSync(
    process.execPath,
    ['--test', `--test-concurrency=${concurrency}`, ...files],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) exitCode ||= result.status ?? 1;
}
process.exitCode = exitCode;
