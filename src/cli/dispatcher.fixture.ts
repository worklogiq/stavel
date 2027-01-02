import path from 'node:path';

// Load the same dispatcher as the launcher. Its startup invocation only reads the version.
export function dispatcher(): typeof import('./stavel.cli.js').runCli {
  const argv = process.argv;
  try {
    process.argv = [...argv.slice(0, 2), '--version'];
    return require(path.resolve('dist/stavel.runtime.cjs')).runCli;
  } finally {
    process.argv = argv;
  }
}
