#!/usr/bin/env node
// stavel-runtime-v1
const runtimeSha256 = '__STAVEL_RUNTIME__';
// mdcomposer-sha256 __STAVEL_HELPER__

// Keep this file parseable on legacy project runtimes. Build substitutes
// the package engine constraint and digest of the separate modern bundle.
const required = '__STAVEL_ENGINE__';
const minimum = required.slice(2).split('.').map(Number);
const actual = process.versions.node;
const detected = actual.split('.').map(Number);
const difference = minimum.findIndex((n, i) => detected[i] !== n);

function refuse(code, message) {
  if (process.argv.slice(2).includes('--json')) {
    process.stdout.write(JSON.stringify({ error: { code, message, actual, required } }) + '\n');
  } else {
    process.stderr.write(message + '\n');
  }
  process.exitCode = 1;
}

function matchesRuntime() {
  const fs = require('fs');
  const file = require('path').join(__dirname, 'stavel.runtime.cjs');
  try {
    return (
      fs.lstatSync(file).isFile() &&
      require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex') ===
        runtimeSha256
    );
  } catch {
    return false;
  }
}

if (difference !== -1 && !(detected[difference] > minimum[difference])) {
  refuse(
    'unsupported-runtime',
    'Stavel needs Node ' +
      required +
      '. Detected ' +
      actual +
      '. Select a supported tool runtime and run its Node executable with the installed CLI entry.',
  );
} else if (!matchesRuntime()) {
  refuse(
    'invalid-runtime',
    'Missing or mismatched Stavel runtime. Rebuild or reinstall the complete bundle.',
  );
} else {
  try {
    require('./stavel.runtime.cjs');
  } catch (error) {
    if (
      error.code !== 'ERR_INVALID_PACKAGE_CONFIG' &&
      !(error instanceof SyntaxError && /^Error parsing .*package\.json:/.test(error.message))
    )
      throw error;
    // Preserve the CLI's existing package ownership refusal channel.
    process.stderr.write(
      'Refused: Invalid package config. Restore the complete Stavel installation.\n',
    );
    process.exitCode = 1;
  }
}
