# Farm Dashboard V5 5.4.0 — release test record

**Status (8 December 2026): candidate, not published.** App 5.4.0 with the unchanged mod 5.3.0.0. Tested against the checklist in [RELEASE_TEST_CHECKLIST.md](RELEASE_TEST_CHECKLIST.md). Install lifecycle and in-game items are still open (see the end).

## Exact candidate

Source commit `311851c5` on `claude/app-ws-security-release` ([PR #20](https://github.com/WizardlyPayload/FarmHub/pull/20)). Built with `npm run build:app:v5`; the build's own checks passed (fresh UI proof, private-package guard, V5 update-channel guard). Flat drop: `C:\Users\Graham\Documents\FarmDash Release\`.

| File | Size | SHA-256 |
| --- | ---: | --- |
| `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe` | 384,521,437 | `E827650FBDC6A7C1CF6F8D84143740537C817199487B2BC53722E8C8701A11F1` |
| `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe.blockmap` | — | `BBE0DF11BF2B6487308CBBCF76B6E671B3A311D2FDD1056A385A45A379E63A44` |
| `latest-rf-5.4.0.yml` (publish as `latest-rf.yml`) | — | `B3D318DDCA9EC143AE38AA44CE18202F36371F6176D98FFCB5D8240D7DFF8B38` |
| `FS25_FarmDashboard.zip` (mod 5.3.0.0, unchanged) | 716,749 | `3C5D47E0C66421AC5785D3B02D46D8EBCCBC95C600665FFADEE7496D1D50E62B` |

Two earlier 5.4.0 builds are kept beside it as `superseded-*.r1` / `.r2` and must not be published. Unpacked from the installer: app `package.json` 5.4.0, bundled `ws` 8.23.1, `fs25Paths.js` contains the Mod Assistant fix; the program file is stamped FileVersion 5.4.0.

## What changed from 5.3.0

1. `ws` 8.21.0 → 8.23.1 (GHSA-37g9-w4hg-h9qr).
2. **Bug found by this checklist:** Pastures crashed ("Something went wrong") on saves with Realistic Farming Dairy Core when a barn had no milking animals, because the mod sends an empty breed list as `{}`. Fixed in `DairyCorePanel.tsx`; regression test fails on the old code.
3. **Bug found by this checklist:** the app never followed FSG Mod Assistant's mods folder. FS25 writes `<modsDirectoryOverride active="true" directory="…"/>`; the app only matched layouts FS25 does not write. Fixed in `fs25Paths.js`, honouring `active="false"`; regression test fails on the old code. Checked against Graham's real `gameSettings.xml` (read only).

## Results

**1. Automated — pass.** App Jest 2,923 tests (three suites timed out under full-suite load and passed when rerun alone), MJS 160, NEW APP screen tests 45, NEW APP type check, Lua syntax 233/233, `npm audit --omit=dev` 0 vulnerabilities. CI now also runs the screen tests and type check; runs on `dba59666`, `e4d2716d` and `3dd45704` passed.

**3. Every screen — pass on the exact installer bytes.** The installed-equivalent app (unpacked from the 5.4.0 installer) ran on port 8790 with its own profile, against copies of seven exports: the four demo saves, copies of savegame13 (Moss Valley) and savegame7 (Saddle Creek), and the dedicated Witcombe mirror. Every sidebar page on every save was opened: **111 page loads, 0 errors, 0 crash screens, 0 NaN/undefined text** (Montana PF 23, Montana RF 24, Riverbend PF 8, Riverbend Base 8, Moss Valley 9, Saddle Creek 22, Witcombe 17).

- Pastures low health: Saddle Creek, 288 animals, Avg Health click opened the list of all 164 low-health animals at once and the page stayed responsive. Witcombe correctly showed none.
- Fields: every filter (counts add up: 6 = 4 harvest-ready + 2 needs work on Montana PF) and every sort, including Soil urgency on the Soil Fertilizer save, no errors.
- Fleet map: all 16 overlays (crops, growth, ownership, weeds, plowing, rolling, mulched, stones, watered, soil organic matter, pH, nitrogen, urgency, crop moisture, work needed) drew field outlines with a legend; vehicle filters, zoom, fit and the map checkboxes ran with no errors.
- Settings: all six tabs open with no errors; 27 languages offered.

## Open — must be done before release

- **Install lifecycle (section 2):** fresh install, upgrade from 5.3.0, auto-update via `latest-rf.yml`, Keep-data uninstall/reinstall, full uninstall. (V4 side by side dropped: Graham, 8 Dec 2026 — V4 is legacy only.) Not run: the only V5 on this PC is Graham's live install, and Windows Sandbox is not enabled.
- **In game (section 4) and multiplayer/LAN (section 5):** not run on 5.4.0. The mod is the unchanged 5.3.0.0 file.
- **"Include unowned fields":** every test export contains owned fields only, so the switch could not be exercised. Needs a fresh in-game export.
- **On-screen app version:** not seen in the app window (the request to view it timed out). The program file is stamped 5.4.0 and the window reads it from the app.

## Known display issues, not fixed in 5.4.0

- Opened in a browser or on a tablet, Settings shows "Desktop app: —" and the classic-install "Use new dashboard UI" switch, because those values come from the desktop window. The desktop window shows the version and hides the switch.
- Fleet map, soil overlays: the legend says "Overlay colours will appear when field data is available" even when colours are shown.
- Montana 4x's overview image is the map author's poster with a border; "Hide map border" is the existing workaround.
