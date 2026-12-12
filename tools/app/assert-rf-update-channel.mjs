#!/usr/bin/env node
/**
 * Guard: V5 product-line builds must never leave a classic latest.yml
 * that would auto-update V4 clients into V5.
 *
 * Usage: node tools/app/assert-rf-update-channel.mjs <outputDir>
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const outDir = process.argv[2];
if (!outDir) {
  console.error('[FarmDash V5] assert-rf-update-channel: missing output directory');
  process.exit(2);
}

const classic = path.join(outDir, 'latest.yml');
const rf = path.join(outDir, 'latest-rf.yml');
const legacyChannelName = path.join(outDir, 'rf.yml');

if (fs.existsSync(classic)) {
  const classicText = fs.readFileSync(classic, 'utf8');
  if (/Farm-Dashboard-(?:V5|RF)-Setup/i.test(classicText)) {
    console.error('');
    console.error('[FarmDash V5] HARD RULE VIOLATION: V4 latest.yml points at a V5 installer:');
    console.error(`  ${classic}`);
    console.error('  V5 must publish latest-rf.yml only. Refusing to continue.');
    console.error('  See docs/COMPATIBILITY.md');
    console.error('');
    process.exit(1);
  }
}

// Stale/wrong channel name from older configs — must not ship alongside latest-rf.yml.
if (fs.existsSync(legacyChannelName)) {
  console.error('');
  console.error('[FarmDash V5] HARD RULE VIOLATION: stray rf.yml in V5 build output:');
  console.error(`  ${legacyChannelName}`);
  console.error('  Only latest-rf.yml is allowed (publish.channel: latest-rf). Remove rf.yml.');
  console.error('');
  process.exit(1);
}

const hasInstaller = fs.readdirSync(outDir).some((name) =>
  /^FS25-Farm-Dashboard-(?:V5|RF)-Setup-.*\.exe$/i.test(name),
);

if (hasInstaller && !fs.existsSync(rf)) {
  console.error('');
  console.error('[FarmDash V5] HARD RULE VIOLATION: V5 Setup.exe present but latest-rf.yml missing:');
  console.error(`  Expected: ${rf}`);
  console.error('  V4 latest.yml must remain untouched; V5 dist must emit latest-rf.yml.');
  console.error('');
  process.exit(1);
}

if (!fs.existsSync(rf)) {
  console.warn('[FarmDash V5] Note: latest-rf.yml not found yet (ok for --dir pack without installer).');
  console.warn(`  Expected at: ${rf}`);
}

// The packaged app's own updater settings. If they name a publisher, electron-updater
// throws away every downloaded update that is not Authenticode-signed by that publisher,
// so an unsigned build with publisherName can never auto-update (5.1.x-5.3.0 shipped
// like that). Fail unless every installer here really is validly signed.
const appUpdateYml = path.join(outDir, 'win-unpacked', 'resources', 'app-update.yml');
if (fs.existsSync(appUpdateYml)) {
  const updateConfig = fs.readFileSync(appUpdateYml, 'utf8');
  if (/^\s*publisherName\s*:/m.test(updateConfig)) {
    const installers = fs
      .readdirSync(outDir)
      .filter((name) => /^FS25-Farm-Dashboard-(?:V5|RF)-Setup-.*\.exe$/i.test(name))
      .map((name) => path.join(outDir, name));
    const targets = installers.length > 0 ? installers : [path.join(outDir, 'win-unpacked', 'FS25 Farm Dashboard V5.exe')];
    const unsigned = targets.filter((file) => authenticodeStatus(file) !== 'Valid');
    if (unsigned.length > 0) {
      console.error('');
      console.error('[FarmDash V5] HARD RULE VIOLATION: app-update.yml sets publisherName but this build is not validly signed:');
      for (const file of unsigned) console.error(`  ${file}`);
      console.error('  electron-updater would discard every future update. Remove win.signtoolOptions.publisherName');
      console.error('  from electron-builder.rf.yml, or sign the build (tools/app/WINDOWS_CODE_SIGNING.md).');
      console.error('');
      process.exit(1);
    }
  }
} else {
  console.warn(`[FarmDash V5] Note: ${appUpdateYml} not found; publisherName/signing check skipped.`);
}

console.error('[FarmDash V5] Update-channel guard OK (latest-rf.yml only; no V4 latest.yml; updater signature settings match the build).');

function authenticodeStatus(file) {
  if (!fs.existsSync(file)) return 'Missing';
  const result = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', '(Get-AuthenticodeSignature -LiteralPath $env:FD_SIGN_CHECK).Status.ToString()'],
    { encoding: 'utf8', env: { ...process.env, FD_SIGN_CHECK: file } },
  );
  return result.status === 0 ? String(result.stdout || '').trim() : 'Unknown';
}
