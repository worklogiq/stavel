import test from 'node:test';

test('portable configuration source bytes retain LF across package and managed-skill copies', () => {
  for (const name of [
    'config/assets.catalog.json',
    'config/default.profile.json',
    'config/decisions.catalog.json',
  ]) {
    const bytes = fs.readFileSync(name);
    assert(
      !bytes.includes(Buffer.from('\r\n')),
      `${name} must use the repository LF policy before packaging`,
    );
    assert(
      !bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])),
      `${name} must be UTF-8 without a BOM`,
    );
  }
});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  applyChanges,
  inspectImportRegions,
  planCompose,
  validateMetadata,
} from '@worklogiq/mdcomposer';

test('pinned composer preserves authored bytes and binds mapped links, sources and regions', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-composer-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, body: string) => fs.writeFileSync(path.join(root, name), body);
  const hash = (text: string) => createHash('sha256').update(text).digest('hex');
  const prefix = '\uFEFF# User 🚀\r\n\r\n';
  const directive = '<!-- @include(src.md) -->';
  const suffix = '\r\n\r\n[Authored](a%20b.md#anchor)\r\n';
  const original = prefix + directive + suffix;
  const source = '# Source\r\n\r\n[Destination](a%20b.md#anchor)\r\n';
  const target = '# Anchor\n';
  write('doc.md', original);
  write('src.md', source);
  write('a b.md', target);
  write('mapped.md', target);
  const plan = () =>
    planCompose({
      root,
      inputs: ['doc.md'],
      targetMap: { 'a b.md': 'mapped.md' },
      operations: ['include'],
    });
  const result = plan();
  assert.equal(result.format, 1);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.sources['src.md'], hash(source));
  assert.equal(result.sources['mapped.md'], hash(target));
  assert.equal(result.changes.length, 1);
  const body = result.changes[0]!.content;
  const region = inspectImportRegions(body).regions[0]!;
  assert.deepEqual(region.directive, {
    start: prefix.length,
    end: prefix.length + directive.length,
    target: 'src.md',
  });
  assert.equal(body.slice(0, region.start), prefix + directive + '\r\n');
  assert.equal(body.slice(region.end), suffix);
  assert.equal(hash(body.slice(region.start, region.end)), region.sha256);
  assert.ok(body.includes('[Destination](./mapped.md#anchor)'));
  assert.doesNotMatch(body, /(?<!\r)\n/);
  assert.ok(validateMetadata(original, ['owner']).some((d) => d.severity === 'error'));
  write('mapped.md', '# Different\n');
  assert.throws(() => applyChanges(result));
  assert.ok(plan().diagnostics.some((d) => d.severity === 'error'));
  write('mapped.md', target);
  write('src.md', '<!-- mdcomposer:meta\naudience: internal\n-->\n' + source);
  assert.throws(() => applyChanges(result));
  assert.equal(fs.readFileSync(path.join(root, 'doc.md'), 'utf8'), original);
  write('doc.md', '<!-- mdcomposer:meta\naudience: public\n-->\n\n' + directive + '\n');
  assert.ok(
    plan().diagnostics.some((d) => d.severity === 'error' && /public|audience/i.test(d.message)),
  );
  write('src.md', source);
  write('doc.md', original);
  applyChanges(result);
  assert.equal(fs.readFileSync(path.join(root, 'doc.md'), 'utf8'), body);
  assert.deepEqual(plan().changes, []);
});

test('build refuses missing or empty bundled notice inputs before changing distribution output', () => {
  const actualBuild = fs.readFileSync('scripts/build.tool.mjs');
  const requireSource = createRequire(path.resolve('package.json'));
  const esbuildRoot = path.dirname(requireSource.resolve('esbuild/package.json'));
  const noticeFiles = [
    'node_modules/@worklogiq/mdcomposer/LICENSE',
    'node_modules/@worklogiq/mdcomposer/dist/THIRD-PARTY-NOTICES.txt',
    'node_modules/typescript/LICENSE.txt',
    'node_modules/typescript/ThirdPartyNoticeText.txt',
  ];
  for (const missing of noticeFiles)
    for (const condition of ['missing', 'empty'])
      for (const priorOutput of [false, true]) {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-build-notices-'));
        const write = (name: string, text: string | Buffer): void => {
          fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
          fs.writeFileSync(path.join(root, name), text);
        };
        try {
          write('package.json', '{"type":"module"}\n');
          write('scripts/build.tool.mjs', actualBuild);
          fs.mkdirSync(path.join(root, 'node_modules'));
          fs.symlinkSync(
            esbuildRoot,
            path.join(root, 'node_modules/esbuild'),
            process.platform === 'win32' ? 'junction' : 'dir',
          );
          write('node_modules/@worklogiq/mdcomposer/package.json', '{"main":"dist/index.cjs"}\n');
          write('node_modules/@worklogiq/mdcomposer/dist/index.cjs', 'module.exports = {};\n');
          write('node_modules/typescript/package.json', '{"name":"typescript"}\n');
          for (const name of noticeFiles) write(name, 'Fixture notice text\n');
          if (condition === 'missing') fs.unlinkSync(path.join(root, missing));
          else write(missing, ' \r\n\t');
          if (priorOutput) write('dist/retained/user-owned.txt', Buffer.from([0, 255, 17, 10]));
          const snapshot = (): unknown => {
            if (!fs.existsSync(path.join(root, 'dist'))) return null;
            const collect = (directory: string): unknown[] =>
              fs
                .readdirSync(directory, { withFileTypes: true })
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((entry) => {
                  const file = path.join(directory, entry.name),
                    stat = fs.statSync(file);
                  return {
                    name: path.relative(root, file),
                    mtime: stat.mtimeMs,
                    content: entry.isDirectory()
                      ? collect(file)
                      : fs.readFileSync(file).toString('hex'),
                  };
                });
            return {
              mtime: fs.statSync(path.join(root, 'dist')).mtimeMs,
              entries: collect(path.join(root, 'dist')),
            };
          };
          const before = snapshot();
          const result = spawnSync(process.execPath, ['scripts/build.tool.mjs'], {
            cwd: root,
            encoding: 'utf8',
            timeout: 30000,
          });
          const context = `${missing}, ${condition}, priorOutput=${priorOutput}\n${result.stdout}\n${result.stderr}`;
          assert.notEqual(result.status, 0, context);
          assert.match(
            result.stderr,
            /Required bundled notice input is (?:missing|empty):/,
            context,
          );
          assert.match(
            result.stderr,
            new RegExp(path.basename(missing).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
            context,
          );
          assert.deepEqual(snapshot(), before, context);
        } finally {
          fs.rmSync(root, { recursive: true, force: true });
        }
      }
});

test('both public library formats execute optional source rules from bundled artifacts', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-package-'));
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src', 'GoodName.service.ts'), 'export const item = 1;\n');
  const config = {
    documentation: { roots: [] },
    source: {
      roots: ['src'],
      naming: { identifierCase: 'kebab' },
      scopes: { src: { naming: { identifierCase: 'pascal' } } },
    },
    rules: { 'source-naming': true },
  };
  const requireArtifact = createRequire(path.resolve('package.json'));
  for (const entry of ['index', 'rules']) {
    const esm = await import(pathToFileURL(path.resolve(`dist/${entry}.js`)).href);
    const cjs = requireArtifact(path.resolve(`dist/${entry}.cjs`));
    for (const library of [esm, cjs]) {
      assert.equal((await library.checkPolicy({ root, config })).ok, true);
      fs.writeFileSync(path.join(root, 'src', 'bad_name.service.ts'), 'export const item = 1;\n');
      assert.equal((await library.checkPolicy({ root, config })).ok, false);
      fs.unlinkSync(path.join(root, 'src', 'bad_name.service.ts'));
    }
  }
});

test('packed package installs offline and exports its complete portable asset catalog', () => {
  const sourceDeclarations = fs
    .readdirSync('src', { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() && entry.name.endsWith('.ts') && !/\.(?:test|fixture)\.ts$/.test(entry.name),
    )
    .map((entry) =>
      path.relative('src', path.join(entry.parentPath, entry.name)).replace(/\.ts$/, '.d.ts'),
    )
    .sort();
  const actualDeclarations = fs
    .readdirSync('dist/types', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.d.ts'))
    .map((entry) => path.relative('dist/types', path.join(entry.parentPath, entry.name)))
    .sort();
  assert.deepEqual(
    actualDeclarations,
    sourceDeclarations,
    'The declaration tree must follow current production owners without stale moved modules.',
  );
  const npmCli = process.env.npm_execpath;
  assert.ok(npmCli, 'Run the package checks through npm test.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-offline-package-'));
  const run = (args: string[]): string => {
    const child = spawnSync(process.execPath, [npmCli, ...args], {
      encoding: 'utf8',
      cwd: process.cwd(),
      timeout: 120000,
    });
    assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
    return child.stdout;
  };
  const packed = JSON.parse(
    run(['pack', '--ignore-scripts', '--json', '--pack-destination', directory]),
  )[0];
  assert.equal(packed.name, '@worklogiq/stavel');
  const catalog = JSON.parse(fs.readFileSync('config/assets.catalog.json', 'utf8'));
  const catalogSources = new Set<string>(
    catalog.assets.map((asset: { source: string }) => asset.source),
  );
  const packedPaths = new Set<string>(packed.files.map((file: { path: string }) => file.path));
  for (const entry of ['README.md', 'docs/README.md', 'docs/public/index.md', 'examples/README.md'])
    assert.ok(packedPaths.has(entry), 'Missing consumer entry: ' + entry);
  for (const local of ['src/README.md', 'scripts/README.md', 'tools/README.md'])
    assert.ok(!packedPaths.has(local), 'Checkout-only guide in package: ' + local);
  for (const source of catalogSources)
    assert(packedPaths.has(source), `The package must retain portable asset: ${source}`);
  assert.deepEqual(
    [...packedPaths].filter(
      (name) => name.startsWith('docs/internal/') && !catalogSources.has(name),
    ),
    [],
    'Internal work, private consumer checkpoints and local recovery reports must stay outside npm.',
  );
  const packageVersion = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
  assert.equal(packed.version, packageVersion);
  assert.equal(fs.readFileSync('VERSION', 'utf8').trim(), packageVersion);
  assert.equal(
    JSON.parse(fs.readFileSync('config/assets.catalog.json', 'utf8')).version,
    packageVersion,
  );
  assert.equal(
    packed.files.some((file: { path: string }) =>
      /\.(?:test|fixture)(?:\.d)?\.[cm]?[jt]s$/.test(file.path),
    ),
    false,
    'Colocated tests, shared fixtures and their declarations must not enter the package.',
  );
  assert.equal(
    packed.files.some(
      (file: { path: string }) =>
        file.path === 'dist/constitutional-dev.cli.cjs' ||
        file.path.startsWith('skills/constitutional-dev/'),
    ),
    false,
  );
  const consumer = path.join(directory, 'consumer');
  run([
    'install',
    '--prefix',
    consumer,
    '--offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    path.join(directory, packed.filename),
  ]);
  const cli = path.join(consumer, 'node_modules/@worklogiq/stavel/dist/stavel.cli.cjs');
  const output = path.join(directory, 'standalone-skill');
  const child = spawnSync(process.execPath, [cli, 'export-skill', '--output', output], {
    cwd: consumer,
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
  assert.equal(
    fs.existsSync(path.join(output, 'assets/framework/examples/greenfield.example.md')),
    true,
  );
  assert.equal(fs.existsSync(path.join(output, 'scripts/stavel.cli.cjs')), true);
  assert.deepEqual(
    fs.readFileSync(path.join(output, 'scripts/stavel.runtime.cjs')),
    fs.readFileSync(path.join(path.dirname(cli), 'stavel.runtime.cjs')),
  );
  assert.equal(fs.existsSync(path.join(output, 'scripts/mdcomposer.cli.cjs')), true);
  assert.equal(fs.existsSync(path.join(output, 'scripts/THIRD-PARTY-NOTICES.txt')), true);
  for (const dir of [path.dirname(cli), path.join(output, 'scripts')]) {
    assert.deepEqual(
      fs.readFileSync(path.join(dir, 'mdcomposer.cli.cjs')),
      fs.readFileSync('node_modules/@worklogiq/mdcomposer/dist/mdcomposer.cli.cjs'),
    );
    const notices = fs.readFileSync(path.join(dir, 'THIRD-PARTY-NOTICES.txt'), 'utf8');
    for (const file of ['LICENSE', 'dist/THIRD-PARTY-NOTICES.txt'])
      assert.ok(
        notices.includes(fs.readFileSync('node_modules/@worklogiq/mdcomposer/' + file, 'utf8')),
      );
  }
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(output, 'assets/manifest.json'), 'utf8')).product,
    'stavel',
  );
  const requireConsumer = createRequire(path.join(consumer, 'package.json'));
  assert.deepEqual(requireConsumer('@worklogiq/stavel/package.json').bin, {
    stavel: 'dist/stavel.cli.cjs',
  });
  const library = requireConsumer('@worklogiq/stavel');
  const selected = library.distributionIdentity();
  assert.equal(selected.kind, 'package');
  assert.equal(selected.fingerprint, library.distributionIdentity(process.cwd()).fingerprint);
  assert.equal(selected.fingerprint, library.distributionIdentity(output).fingerprint);
  for (const entry of [cli, path.join(output, 'scripts/stavel.cli.cjs')]) {
    for (const flag of ['--version', '-v', '--v']) {
      const version = spawnSync(process.execPath, [entry, flag], {
        cwd: directory,
        encoding: 'utf8',
      });
      assert.equal(version.status, 0, version.stderr);
      assert.equal(version.stdout, selected.version + '\n');
    }
    const docs = spawnSync(process.execPath, [entry, 'docs', '--help'], {
      cwd: directory,
      encoding: 'utf8',
    });
    assert.equal(docs.status, 0, docs.stderr);
    assert.ok(docs.stdout.trim());
  }
  assert.equal(typeof library.createPlan, 'function');
  assert.equal(typeof library.checkPolicy, 'function');
});
