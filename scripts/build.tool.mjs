import { build } from 'esbuild';
import { mkdirSync, existsSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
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
const typescriptRoot = path.dirname(require.resolve('typescript/package.json'));
const typescriptLicense = requiredNotice(path.join(typescriptRoot, 'LICENSE.txt'));
const typescriptNotices = requiredNotice(path.join(typescriptRoot, 'ThirdPartyNoticeText.txt'));
const notices =
  'Stavel bundles third-party software. Original licenses follow.\n\n' +
  markdownNotices +
  '\n\nTypeScript (Microsoft Corporation), Apache License 2.0\n\n' +
  typescriptLicense +
  '\n\nTypeScript third-party notices\n\n' +
  typescriptNotices;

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
  outfile: 'dist/stavel.cli.cjs',
  bundle: true,
  minify: true,
  keepNames: true,
  legalComments: 'eof',
  platform: 'node',
  target: 'node20.19',
  format: 'cjs',
  sourcemap: true,
  plugins: [markdownDependency],
  define: { 'import.meta.url': 'undefined' },
});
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
copyFileSync(path.join(markdownDist, 'mdcomposer.cli.cjs'), 'dist/mdcomposer.cli.cjs');
writeFileSync('dist/THIRD-PARTY-NOTICES.txt', notices, 'utf8');
