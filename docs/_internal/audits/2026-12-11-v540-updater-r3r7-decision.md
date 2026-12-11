# 5.4.0 updater R3/R7 release decision (private sidecar)

## Decision

Treat 5.3.0 to 5.4.0 as a **manual installer upgrade**. Do not claim that the
released 5.3.0 client automatically installs 5.4.0. Do not adopt or publish
the experimental R7 relay as the fix. This is a release-owner decision input,
not a 5.4 release approval; the other release checklist gates remain separate.

Publish player instructions for one direct 5.4.0 installer run over the
existing per-user installation. The bounded Ally R4R1 test proved that route
with the R5 installer, including one Installed-apps row, executable/API/About
5.4.0 and unchanged `config.json`; it did not exercise auto-update or a game.
Keep the 5.4.0 `latest-rf.yml` update feed from being offered as a working
5.3-to-5.4 automatic path. If 5.4.0 is rebuilt as a manual-only product,
disable its automatic check/download/restart prompt and verify the final
installer afresh; the currently tested R5 installer has that updater enabled.

## Evidence and mechanism

- R3 used the exact R5 5.4.0 installer SHA-256
  `DC9702993955E81F7AD751E1BFBDD34C4AA645109EB884013B9A4B45020C38E3`.
  The downloaded cache EXE matched it. With a disposable local feed and
  `publisherName` removed from the *test copy* of the installed 5.3.0
  `app-update.yml`, Electron showed `Update ready`. After `Restart and
  install`, NSIS launched the cached EXE as a visible wizard, twice reached
  `cannot be closed`, then `Failed to uninstall old application files ...: 1`.
  The Windows row and EXE remained 5.3.0. Tina reported full hash restoration
  and `ALLY RELEASED`. The R3 evidence folder has the failed-installer
  screenshot and before/after state; it has no decisive old-uninstaller
  cleanup trace, so the precise failing file is not proven.
- The unmodified installed 5.3.0 `app-update.yml` contains
  `publisherName: JoshWalki / WizardlyPayload`. In the preceding bounded A3
  run, the unsigned 5.4.0 download was removed while that field was present;
  after it was removed in a disposable copy, the download reached the ready
  dialog. Both installers were reported unsigned. Changing 5.4.0 source or
  feed metadata cannot replace this setting inside already installed 5.3.0.
- The installed 5.3.0 uninstaller removes
  `%LOCALAPPDATA%\fs25-farm-dashboard-rf-updater` during Keep cleanup.
  `uninstall-user-data.ps1` in current source still calls `Remove-Tree` on all
  V5 Local roots, including that cache. R4R1's successful direct upgrade
  captured `FarmDashUserDataUninstall.log` showing that cache removed. In R3,
  the running setup EXE was *inside* the cache. These facts strongly explain
  the old-uninstaller exit 1, but without R3's detailed cleanup trace it
  remains a supported mechanism rather than a proven individual file lock.
- The R5 installer lacks a handoff before old-version uninstall. R7 adds
  `FarmDashV5RelayCachedUpdate` in NSIS `preInit` and copies a cached EXE to a
  random `%TEMP%` directory; `ValidateRelay` checks the path shape and reparse
  points, then NSIS relaunches it by path. The copy action checks SHA-256 at
  copy time, but validation does not bind the bytes at execution time. A
  same-user writable relay can change between those steps. The existing
  `updaterHandoff.test.ps1` checks copy equality and path/argument rules, not
  this interval. R7 has no native accepted update result and is not an
  acceptable release artifact on this evidence.

## What 5.4.0 can and cannot change

5.4.0 can remove `publisherName` from its **own** unsigned future updater
configuration, change its own update UX, and eventually introduce a secure
handoff for 5.4-to-later updates. None of that makes an unmodified, already
installed 5.3.0 client download and install 5.4.0. R7's unsigned, same-user
path relay needs a design that keeps executable identity stable through launch
and a fresh native installer/uninstall test before it can be reconsidered.

## Release and verification gates

1. Document 5.4.0 as a one-time manual installer upgrade. Make no
   `Restart and install` or seamless-update claim for 5.3.0 users.
2. Decide whether to rebuild 5.4.0 with its automatic updater disabled for a
   manual-only release. If rebuilt, replace all R5 artifact hashes, retest the
   direct upgrade, About/API, one Windows row and preserved data, and verify
   the absence of an automatic restart prompt. R4R1 cannot be transferred to
   new bytes without that bounded retest.
3. If a future signed or otherwise securely handed-off automatic path is
   proposed, test it from the **released** prior client with its unmodified
   `app-update.yml`, through a real native install and restoration readback.
4. Keep game/export, demo, network and other release checklist items under
   their own gates. R3 and R4R1 settle only the updater/manual installer scope.

## Local checks in this isolated fork

- `powershell.exe -NoProfile -ExecutionPolicy Bypass -File
  FS25_FarmDashboard_App/tests/updaterHandoff.test.ps1`: passed. This is a
  structural/path test and does not close the R7 race.
- `npm test -- --runInBand tests/v5UpdaterSignature.test.js`: could not run in
  this isolated checkout because `jest` is not installed (`'jest' is not
  recognized`). No dependency installation or shared checkout modification
  was made.
- No installed app, public feed, Ally or Graham PC UI was changed.
