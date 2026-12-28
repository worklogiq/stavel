import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const markdownDependency = {
  name: 'markdown-commonjs',
  setup(builder) {
    builder.onResolve({ filter: /^@worklogiq\/mdcomposer$/ }, () => ({
      path: require.resolve('@worklogiq/mdcomposer'),
    }));
  },
};

// Resolve and read all required legal inputs before creating or changing output.
const markdownDist = path.dirname(require.resolve('@worklogiq/mdcomposer'));
const requiredNotice = (file) => {
  if (!existsSync(file)) throw new Error(`Required bundled notice input is missing: ${file}`);
  const text = readFileSync(file, 'utf8');
  if (!text.trim()) throw new Error(`Required bundled notice input is empty: ${file}`);
  return text;
};
const markdownNotices = requiredNotice(path.join(markdownDist, 'THIRD-PARTY-NOTICES.txt'));
const markdownLicense = requiredNotice(path.join(markdownDist, '..', 'LICENSE'));
const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));
const typescriptLicense = requiredNotice(path.join(typescriptRoot, 'LICENSE.txt'));
const typescriptNotices = requiredNotice(path.join(typescriptRoot, 'ThirdPartyNoticeText.txt'));
const notices =
  'Stavel bundles third-party software. Original licenses follow.\n\n' +
  '@worklogiq/mdcomposer\n\n' +
  markdownLicense +
  '\n\n' +
  markdownNotices +
  '\n\nTypeScript (Microsoft Corporation), Apache License 2.0\n\n' +
  typescriptLicense +
  '\n\nTypeScript third-party notices\n\n' +
  typescriptNotices;

const markdownHelper = readFileSync(path.join(markdownDist, 'mdcomposer.cli.cjs'));
const helperDigest = createHash('sha256').update(markdownHelper).digest('hex');
mkdirSync('dist', { recursive: true });
const entries = [
  ['src/index.ts', 'dist/index'],
  ['src/rules/policy.service.ts', 'dist/rules'],
];
for (const [entry, output] of entries) {
  if (!existsSync(entry)) throw new Error(`Build entry is missing: ${entry}`);
  for (const format of ['esm', 'cjs']) {
    await build({
      entryPoints: [entry],
      outfile: `${output}.${format === 'esm' ? 'js' : 'cjs'}`,
      bundle: true,
      platform: 'node',
      target: 'node20.19',
      format,
      sourcemap: true,
      plugins: [markdownDependency],
      define: format === 'cjs' ? { 'import.meta.url': 'undefined' } : undefined,
      banner:
        format === 'esm'
          ? {
              js: "import { createRequire as __createRequire } from 'node:module'; import { fileURLToPath as __fileURLToPath } from 'node:url'; import { dirname as __pathDirname } from 'node:path'; const __filename = __fileURLToPath(import.meta.url); const __dirname = __pathDirname(__filename); const require = __createRequire(__filename);",
            }
          : undefined,
    });
  }
}
// Managed install journals snapshot this runtime for each selected host. Keep generated
// bytes compact while preserving diagnostic function names, licenses and source maps.
await build({
  entryPoints: ['src/cli/stavel.cli.ts'],
  outfile: 'dist/stavel.runtime.cjs',
  bundle: true,
  minify: true,
  keepNames: true,
  legalComments: 'eof',
  platform: 'node',
  target: 'node20.19',
  format: 'cjs',
  sourcemap: true,
  plugins: [markdownDependency],
  define: {
    'import.meta.url': 'undefined',
    STAVEL_MDCOMPOSER_SHA256: JSON.stringify(helperDigest),
  },
});
const engine = JSON.parse(readFileSync('package.json', 'utf8')).engines.node;
if (!/^>=\d+\.\d+\.\d+$/.test(engine)) throw new Error('Expected a numeric Node engine floor');
writeFileSync(
  'dist/stavel.cli.cjs',
  readFileSync('scripts/entry.cli.cjs', 'utf8')
    .replace('__STAVEL_ENGINE__', engine)
    .replace('__STAVEL_HELPER__', helperDigest)
    .replace(
      '__STAVEL_RUNTIME__',
      createHash('sha256').update(readFileSync('dist/stavel.runtime.cjs')).digest('hex'),
    ),
  { mode: 0o755 },
);
await build({
  entryPoints: ['src/cli/git-hook.cli.ts'],
  outfile: 'dist/stavel.git-hook.cjs',
  bundle: true,
  minify: true,
  platform: 'node',
  target: 'node20.19',
  format: 'cjs',
  plugins: [markdownDependency],
  define: { 'import.meta.url': 'undefined' },
});
// Source moves must retire their old declarations from the generated package too.
const declarationRoot = path.resolve('dist/types');
if (path.dirname(declarationRoot) !== path.resolve('dist')) {
  throw new Error('Declaration cleanup must remain inside the distribution directory.');
}
rmSync(declarationRoot, { recursive: true, force: true });
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json'], {
  stdio: 'inherit',
});
writeFileSync('dist/mdcomposer.cli.cjs', markdownHelper);
writeFileSync('dist/THIRD-PARTY-NOTICES.txt', notices, 'utf8');
