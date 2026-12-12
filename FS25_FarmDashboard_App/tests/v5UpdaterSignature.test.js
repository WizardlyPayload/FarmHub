// FS25 FarmDashboard | tests/v5UpdaterSignature.test.js
// V5 installers are not code-signed. If the build names a publisher, electron-updater
// discards every downloaded update that is not signed by it, so auto-update never installs
// (found in the 5.4.0 release test: 5.3.0 downloaded 5.4.0 and then deleted it).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.join(__dirname, '..', '..');
const v5Builder = fs.readFileSync(path.join(__dirname, '..', 'electron-builder.rf.yml'), 'utf8');
const guardScript = path.join(repoRoot, 'tools', 'app', 'assert-rf-update-channel.mjs');

function usesRealSigning(yml) {
    return /azureSignOptions\s*:|certificateFile\s*:|certificateSubjectName\s*:|certificateSha1\s*:/.test(yml);
}

function fakeOutput({ appUpdateYml, installer = true }) {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-sigguard-'));
    fs.mkdirSync(path.join(out, 'win-unpacked', 'resources'), { recursive: true });
    fs.writeFileSync(path.join(out, 'win-unpacked', 'resources', 'app-update.yml'), appUpdateYml, 'utf8');
    if (installer) {
        // Not a real PE file, so Windows reports it as unsigned.
        fs.writeFileSync(path.join(out, 'FS25-Farm-Dashboard-V5-Setup-9.9.0.exe'), 'not signed', 'utf8');
        fs.writeFileSync(path.join(out, 'latest-rf.yml'), 'version: 9.9.0\n', 'utf8');
    }
    return out;
}

function runGuard(outDir) {
    return spawnSync(process.execPath, [guardScript, outDir], { encoding: 'utf8' });
}

const baseUpdateYml = 'owner: WizardlyPayload\nrepo: FarmHub\nprovider: github\nreleaseType: release\nchannel: latest-rf\nupdaterCacheDirName: fs25-farm-dashboard-rf-updater\n';

describe('V5 auto-update install path', () => {
    const nsh = fs.readFileSync(path.join(__dirname, '..', 'build', 'installer.nsh'), 'utf8');
    const updaterJs = fs.readFileSync(path.join(__dirname, '..', 'app-updater.js'), 'utf8');

    test('upgrade uninstall keeps the updater cache the new setup runs from', () => {
        const keep = nsh.slice(nsh.indexOf('FarmDash_UnKeepScript:'), nsh.indexOf('FarmDash_UnKeepLegacy:'));
        expect(keep).toMatch(/\$\{If\} \$\{isUpdated\}\s+nsExec::ExecToLog `[^`]*-Mode Keep[^`]*-KeepUpdaterCache`/);
        expect(keep).toMatch(/\$\{Else\}\s+nsExec::ExecToLog `(?:(?!-KeepUpdaterCache)[^`])*-Mode Keep(?:(?!-KeepUpdaterCache)[^`])*`/);
        const check = nsh.slice(nsh.indexOf('FarmDash_UnKeepDone:'), nsh.indexOf('FarmDash_UnKeepCacheRemains:'));
        expect(check.indexOf('${isUpdated}')).toBeGreaterThan(-1);
        expect(check.indexOf('${isUpdated}')).toBeLessThan(check.indexOf('fs25-farm-dashboard-rf-updater'));
        const legacy = nsh.slice(nsh.indexOf('FarmDash_UnKeepLegacyRf:'), nsh.indexOf('FarmDash_UnKeepLegacyClassic:'));
        expect(legacy).toMatch(/\$\{IfNot\} \$\{isUpdated\}\s+RMDir \/r "\$LOCALAPPDATA\\fs25-farm-dashboard-rf-updater"/);
    });

    test('the rejected cached-update relay is not in the installer', () => {
        expect(nsh).not.toMatch(/updater-handoff|FarmDashV5RelayCachedUpdate/);
        expect(fs.existsSync(path.join(__dirname, '..', 'build', 'updater-handoff.ps1'))).toBe(false);
    });

    test('Restart and install runs the update silently and relaunches', () => {
        expect(updaterJs).toMatch(/autoUpdater\.quitAndInstall\(true, true\)/);
        expect(updaterJs).not.toMatch(/autoUpdater\.quitAndInstall\(false/);
    });
});

describe('V5 auto-update signature settings', () => {
    test('the V5 build does not name a publisher unless it is really signed', () => {
        if (usesRealSigning(v5Builder)) return;
        expect(v5Builder).not.toMatch(/^\s*publisherName\s*:/m);
    });

    test('build guard rejects an unsigned installer whose app-update.yml names a publisher', () => {
        const out = fakeOutput({ appUpdateYml: `${baseUpdateYml}publisherName:\n  - JoshWalki / WizardlyPayload\n` });
        const result = runGuard(out);
        expect(result.status).toBe(1);
        expect(result.stderr).toMatch(/publisherName but this build is not validly signed/);
    });

    test('build guard accepts an unsigned installer with no publisher in app-update.yml', () => {
        const out = fakeOutput({ appUpdateYml: baseUpdateYml });
        const result = runGuard(out);
        expect(result.status).toBe(0);
        expect(result.stderr).toMatch(/updater signature settings match the build/);
    });
});
