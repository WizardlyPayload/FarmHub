#!/usr/bin/env node
// Runs NEW APP/tests/*.test.{mts,mjs} with node:test.
// TypeScript tests are bundled with esbuild first, because the UI source uses
// extensionless imports (Vite-style) that Node's own loader cannot resolve.
// Bundles are written beside the original test so paths relative to
// import.meta.url still resolve, and are removed afterwards.
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testsDir = path.join(appDir, 'tests');
const tests = fs
  .readdirSync(testsDir)
  .filter((name) => /\.test\.m[tj]s$/.test(name))
  .sort();
if (tests.length === 0) {
  console.error('[ui-tests] no tests/*.test.mts or *.test.mjs files found');
  process.exit(1);
}

const bundles = [];
const runList = [];
try {
  for (const name of tests) {
    const source = path.join(testsDir, name);
    if (name.endsWith('.mjs')) {
      runList.push(source);
      continue;
    }
    const outfile = path.join(testsDir, `.${name.replace(/\.mts$/, '')}.bundle.mjs`);
    await build({
      entryPoints: [source],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      packages: 'external',
      logLevel: 'warning',
      absWorkingDir: appDir,
    });
    bundles.push(outfile);
    runList.push(outfile);
  }
  const result = spawnSync(process.execPath, ['--experimental-strip-types', '--test', ...runList], {
    stdio: 'inherit',
    cwd: appDir,
  });
  process.exitCode = result.status == null ? 1 : result.status;
} finally {
  for (const file of bundles) {
    fs.rmSync(file, { force: true });
    // esbuild also writes a sibling .css when a component imports a stylesheet.
    fs.rmSync(file.replace(/\.mjs$/, '.css'), { force: true });
  }
}
