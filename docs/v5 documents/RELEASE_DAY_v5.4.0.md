# Farm Dashboard V5 5.4.0 — release test record

**Status (10 December 2026): candidate, not published.** App 5.4.0 with the unchanged mod 5.3.0.0, rebuilt with the auto-update fix. Tested against the checklist in [RELEASE_TEST_CHECKLIST.md](RELEASE_TEST_CHECKLIST.md). In-game export, multiplayer and auto-update install-on-restart items are still open (see the end).

## Exact candidate

Source commit `76f1d93b` on `claude/app-ws-security-release` ([PR #20](https://github.com/WizardlyPayload/FarmHub/pull/20)). Built with `npm run build:app:v5`; the build's own checks passed (fresh UI proof, private-package guard, V5 update-channel guard). Flat drop: `C:\Users\Graham\Documents\FarmDash Release\`.

| File | Size | SHA-256 |
| --- | ---: | --- |
| `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe` | 384,521,412 | `88EC54541847F60952F5C30293B3637D7ADA95D499EE7B02FDC78D3B76FD237B` |
| `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe.blockmap` | — | `FAAB0E4A66988133D58E5A8A8828F10BF4A00BDF958A5F5CE60EA45947DDF9FA` |
| `latest-rf-5.4.0.yml` (publish as `latest-rf.yml`) | — | `7D96400B62E195B2CED6C6F6DE1AE6C6E8CD5412BB083CDBE6DA0D19D62BF83C` |
| `FS25_FarmDashboard.zip` (mod 5.3.0.0, unchanged) | 716,749 | `3C5D47E0C66421AC5785D3B02D46D8EBCCBC95C600665FFADEE7496D1D50E62B` |

Three earlier 5.4.0 builds are kept beside it as `superseded-*.r1` / `.r2` / `.r3` and must not be published. `.r3` (installer `E827650F…A11F1`, built from `311851c5`) is the build the screen tests and Tina's install tests ran on. Unpacked, the new build's 90 files are byte-identical to `.r3` except `resources/app-update.yml`, which no longer sets `publisherName`; so every result below that ran on `.r3` applies to this build. App `package.json` 5.4.0, bundled `ws` 8.23.1, `fs25Paths.js` has the Mod Assistant fix, program file FileVersion 5.4.0.

## What changed from 5.3.0

1. `ws` 8.21.0 → 8.23.1 (GHSA-37g9-w4hg-h9qr).
2. **Bug found by this checklist:** Pastures crashed ("Something went wrong") on saves with Realistic Farming Dairy Core when a barn had no milking animals, because the mod sends an empty breed list as `{}`. Fixed in `DairyCorePanel.tsx`; regression test fails on the old code.
3. **Bug found by this checklist:** the app never followed FSG Mod Assistant's mods folder. FS25 writes `<modsDirectoryOverride active="true" directory="…"/>`; the app only matched layouts FS25 does not write. Fixed in `fs25Paths.js`, honouring `active="false"`; regression test fails on the old code. Checked against Graham's real `gameSettings.xml` (read only).
4. **Bug found by this checklist (Tina, A3):** auto-update never installed. Every V5 build since September set `win.signtoolOptions.publisherName`, which electron-builder copies into `resources/app-update.yml`, but the installers are not code-signed; electron-updater then deletes every downloaded update (`ERR_UPDATER_INVALID_SIGNATURE`). Fixed in `electron-builder.rf.yml`; `assert-rf-update-channel.mjs` now fails the build if `app-update.yml` names a publisher and the installer is not validly signed; `tests/v5UpdaterSignature.test.js` fails on the old config. **Installed 5.3.x and older keep the old setting, so they cannot auto-update to 5.4.0; players must install 5.4.0 by hand once.** Proof on this PC (unpacked 5.4.0, own profile, own updater cache, local dummy feed, force-stopped so nothing installed): with the old setting the download was rejected as "not signed by the application owner" and deleted; with the new setting it was kept and `update-downloaded` fired. The legacy V4 config (`package.json` build) has the same setting and was left alone (V4 is legacy only).

## Results

**1. Automated — pass for the checks named here.** App Jest 2,923 tests (three suites timed out under full-suite load and passed when rerun alone), MJS 160, NEW APP screen tests 45, NEW APP type check, Lua syntax 233/233, `npm audit --omit=dev` 0 vulnerabilities. On 10 December, `npm run verify` passed Electron pack-file and all 26 locale checks; `npm run verify:public-version` confirmed app 5.4.0 / mod 5.3.0.0. A separate audit built a temporary lockfile from all 125 package manifests actually inside the extracted 5.4.0 `app.asar` (SHA-256 `C0D2BE6D696E11D83746050F4BAD03E8402851DB2B13E73A8503542F83818CBC`), then `npm audit --omit=dev --json` returned zero vulnerabilities at all severities. This checks the packaged versions, including seven entries whose installed versions/paths differ from the source lockfile; it does not replace a file-integrity audit of every dependency. CI now also runs the screen tests and type check; runs on `dba59666`, `e4d2716d`, `3dd45704` and `71fb326c` passed.

**3. Screen paths on seven held exports — pass for those paths.** The installed-equivalent app (unpacked from the 5.4.0 installer) ran on port 8790 with its own profile, against copies of seven exports: the four demo saves, copies of savegame13 (Moss Valley) and savegame7 (Saddle Creek), and the dedicated Witcombe mirror. Every sidebar page present in those exports was opened: **111 page loads, 0 errors, 0 crash screens, 0 NaN/undefined text** (Montana PF 23, Montana RF 24, Riverbend PF 8, Riverbend Base 8, Moss Valley 9, Saddle Creek 22, Witcombe 17). This did not exercise every catalogued optional-mod page or the Catuaí/Kinlaig demo exports named in the checklist.

- Pastures low health: Saddle Creek, 288 animals, Avg Health click opened the list of all 164 low-health animals at once and the page stayed responsive. Witcombe correctly showed none.
- Fields: every filter (counts add up: 6 = 4 harvest-ready + 2 needs work on Montana PF) and every sort, including Soil urgency on the Soil Fertilizer save, no errors.
- Fleet map: all 16 overlays (crops, growth, ownership, weeds, plowing, rolling, mulched, stones, watered, soil organic matter, pH, nitrogen, urgency, crop moisture, work needed) drew field outlines with a legend; vehicle filters, zoom, fit and the map checkboxes ran with no errors.
- Settings: all six tabs open with no errors; 27 languages offered.

**2. Install lifecycle — Tina on the Ally, on `.r3` (`FARMHUB-ALLY-20261208-APP540-RELEASE`, PARTIAL).**

- A1 fresh install — PASS except Settings → About in the app window (not seen): one Installed-apps row, Start menu entry, FileVersion 5.4.0, API `appVersion` 5.4.0.
- A2 upgrade 5.3.0 → 5.4.0 — PASS: `config.json` byte-identical before/after, 16 sources kept. Linked-server sub-step BLOCKED (none on the Ally).
- A3 auto-update — found the bug above. With the publisher check removed the 5.4.0 download stayed and the "Update ready — restart now?" dialog appeared; restart-and-install was not clicked, so still open.
- A4 keep-data uninstall and reinstall — PASS.
- A5 full uninstall — PASS (mods, saves, modSettings, gameSettings unchanged); full wipe run via the installer's own helper, the interactive prompt not driven.
- A6 V4 side by side — dropped (V4 legacy only).
- B–F game items BLOCKED (Ally RAM; FS25 auto-updated to 1.26.0.0 and a bare base-map load hit the memory gate). G1/G2 BLOCKED (no dedicated server, FTP or second client). G3 LAN PARTIAL: LAN off by default; same-machine requests are not proof for a real tablet.
- Ally restored to its as-found 5.1.18 file-for-file, 0 mismatches; ALLY RELEASED.

**4. PC game startup — bounded partial, 10 December.** With FS25 1.26.0.0 in an isolated temporary profile, the exact mod 5.3.0.0 ZIP was the only optional mod selected alongside base-game DLC. A disposable Riverbend Springs New Farmer career reached the playable farm; the log recorded FarmDash mod load, export-authority initialization and `CURRENT_MISSION_START`, with no Lua or FarmDash stack error observed. The desktop app was not connected, so the mod remained at `waiting for dashboard identity`; there was no committed JSON export or app/game data comparison. The game was exited without saving and its process closed. Private log: `Z:\Graham\agent-comms\farmhub-app-540-release-20261208\evidence\pc-20261210\riverbend-minimal-world-log.txt`, SHA-256 `153285E82172EFBEED2A60AA3C31FDC142AF33255A9B3AF249088675050813A8`. This is a single-mod world-load result, not a normal-mod-set or full in-game acceptance. A separate disposable Moss Valley attempt with 275 selected mods stalled at 40% load and was stopped; it provides no heavy-save pass and no established cause.

## Open — must be done before release

- **Auto-update install-on-restart:** not yet seen end to end on the fixed build (needs a disposable install of the new 5.4.0 and a local feed; clicking Restart must install and relaunch).
- **Settings → About in the app window** showing 5.4.0.
- (V4 side by side dropped: Graham, 8 Dec 2026 — V4 is legacy only.)
- **In game (section 4), Dairy Core, Mod Assistant pictures, FPS (Tina B–F) and multiplayer/FTP/LAN tablet (G):** a single-mod PC world-load check passed, but committed export/app comparisons and these broader items remain open. The Ally game checks were blocked by RAM. The mod is the unchanged 5.3.0.0 file. Sarah's 10 December read-only network preflight reached the GPortal FTP route but found the remote mod at 5.0.0.1, no verified active/disposable save, and no booked second client. A separate local dedicated-server executable exists, but its isolated profile and test window are not yet proved; no live server was changed. The PC LAN port was not listening and no tablet test has been arranged.
- **"Include unowned fields":** every test export contains owned fields only, so the switch could not be exercised. Needs a fresh in-game export.
- **Full demo-screen matrix:** Catuaí and Kinlaig held exports, absent optional-mod pages, and remaining interactions in checklist section 3 still need exact-package checks. The 111 successful page loads above cover only the pages present in the seven named exports.
- **Public copy and links:** Wren independently reviewed the 63-path private 5.4 website candidate (`private-candidate.zip` SHA-256 `3526093E2324385468C969E45F21F27ACFF2886966355DED659DE2C5BED92CD3`), including 63/63 matching current public preimages. It remains private. Its provisional GitHub/docs URLs and "when released" notices need final public asset readback, current-tense copy, a rebuilt/rehashed review, and Sarah's separate deployment gate after release approval.
- **Network test fixture:** read-only feasibility review found a local FS25 dedicated-server executable, but its manual requires a separate server licence and its current installation has no proved isolation from Graham's live game profile. A separately licensed second client and physical tablet are also unconfirmed. No local FTP service was found. The current GPortal career cannot be used as a disposable test without a booked window, exact save/mod backup and restore, and owner approval. The app's FTP source can write an identity proposal, so any FTP test must target a disposable tree. This remains an external setup decision, not a multiplayer/FTP/LAN pass.

## Known display issues, not fixed in 5.4.0

- The isolated Riverbend log reported `map overview exported` with `metadata: serialize-failed`, while the destination `overview.dds` was zero bytes. Source review found `_writeMapOverviewMeta` calls an unbound `toJSON(meta)` function. The app's other map-source paths may still supply the Fleet map, as in the seven-export page walk, but this in-game map-overview export path is not proven. Track a separate mod correction and retest; do not count this run as map-export acceptance.
- Opened in a browser or on a tablet, Settings shows "Desktop app: —" and the classic-install "Use new dashboard UI" switch, because those values come from the desktop window. The desktop window shows the version and hides the switch.
- Fleet map, soil overlays: the legend says "Overlay colours will appear when field data is available" even when colours are shown.
- Montana 4x's overview image is the map author's poster with a border; "Hide map border" is the existing workaround.
