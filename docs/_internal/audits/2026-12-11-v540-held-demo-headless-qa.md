# Private 5.4.0 R5 held-demo screen QA — 11 December 2026

**Verdict:** the exact private R5 installer has a reproducible Fleet map crash on the Riverbend Base held export. This is a release blocker for the current R5 bytes. A minimal source patch in branch `codex/v540-demo-headless-qa` passes the same headless walk, but it is **not packaged or installed acceptance**. No FS25 game, Ally, Graham PC UI, server, public asset or public post was changed.

## Identity and method

- Exact R5 installer: `Z:\Graham\agent-comms\farmhub-app-540-release-20261208\candidate-r5\FS25-Farm-Dashboard-V5-Setup-5.4.0.exe`, SHA-256 `DC9702993955E81F7AD751E1BFBDD34C4AA645109EB884013B9A4B45020C38E3`. The NSIS `app-64.7z` was extracted with 7-Zip; `resources/app.asar` SHA-256 `28871A991D449F183DE2E3C454CCBE2370FDB977204F05688C0D22910A574435`. The packaged UI `index.html` SHA-256 `13F065CE77AE198A6AFA0CEDA4E5CE34FBC1F374CAB18B1AC7BBA7D92D4BA944`; entry `main-B93qyNAT.js` SHA-256 `C54B38EAB1C4A3C6882E0731DE08DF90FD185477EE4F6FC629CA80325FAA7C66`.
- The harness `tools/app/tests/v540-held-demo-screen-qa.mjs` decoded each committed XML envelope with the **packaged** `exportEnvelope.js`, verified its career and generation, supplied the decoded Lua payload through a disposable loopback API, and drove the **packaged** compiled UI in isolated headless Edge/Chrome. Browser output includes sidebar labels, page text, errors, value checks and header hit tests. Source and package executions used the same input envelopes. The loopback mock does not reproduce the app's XML merger, map-asset resolver, native Electron shell, or gameplay.
- Exact command: `node tools/app/tests/v540-held-demo-screen-qa.mjs C:\Users\Graham\AppData\Local\Temp\farmhub-v540-demo-headless-qa\app docs\_internal\audits\v540-held-demo-screen-qa.json` (absolute output path was supplied in the invocation). The patched-source repeat used the same command with `app-fixed` and `v540-held-demo-screen-qa-fixed.json`. `app-fixed/ui-v2` is the Vite output from the fork; its entry JS SHA-256 is `E700F4E7B01DC473207846B8A3D980A872E040E774449620A884E26EF324F90C`. The parent `app.asar` hash in the fixed JSON identifies the reused packaged decoder/dependencies, **not** a patched installer.
- Full packaged result: [v540-held-demo-screen-qa.json](v540-held-demo-screen-qa.json), SHA-256 `01FE63DA41FD4F700EF4B418F03DE7B080C917783D1040FDDE26555B5609D2BD` (118,673 bytes). Patched-source result: [v540-held-demo-screen-qa-fixed.json](v540-held-demo-screen-qa-fixed.json), SHA-256 `C0E1DA57A78C9971E58675FE5729ADD5C3AFB683531E3235FD5AD295EE7D5D8F` (119,294 bytes).

## Inputs and observations

All five active pointers and selected slots rehashed to their recorded values. Montana/Riverbend exports are frozen 27 November demo copies. Catuaí is the current held game-profile export, **not** a frozen demo copy. Kinlaig has no verified held export, so no Kinlaig page result is claimed.

| Save | Generation | Active pointer SHA-256 | Selected slot SHA-256 | Visible pages in R5 | Representative export-to-UI checks |
| --- | ---: | --- | --- | ---: | --- |
| Montana PF, savegame18 | 13 | `54D25DCAD98DA6CCFFF0F4B2E3B875B51F4F01747DB46AD84E8AA540289CD1E8` | `5449DA48500B9B833C131538A939676184C40A3344F44F2E45B6070A102B1F8F` | 22 | Farm 1 money £99,478; 6 owned fields; 3 chains |
| Montana RF, savegame19 | 23 | `31DB6C1A37FF9C811D2900A21A637F500E63B88B1588448D5D1BBD192CFCDF36` | `E26F2A294CC61CC12DE91B2291B3FC409345966AC787B2CB3AB0B421199ABC26` | 20 | Farm 1 money 150,864; 6 owned fields; 3 chains |
| Riverbend PF, savegame3 | 5 | `5086AF35DB25AA82D05FDBA83BD339441A80F7AAACCE9C4A1116A6B3299B1A74` | `3E28B64CE6AA53D2EFB33106E2DDFBA8C8612F9687E141A4156E8F116CFB9413` | 9 | Farm 1 money 997,811; 4 owned fields; no owned chains |
| Riverbend Base, savegame4 | 38 | `986CD6D0BD5BD7898F77AD9CC261FC1C7B93F8A763C5AB14B2AECEF0FC543B70` | `DBF851520D1FBC5A74DA55CEEC83DF4DACB35DD3F002E25D37A0AF4953E8BD1E` | 8 | Farm 1 money 711,741; 4 owned fields; no owned chains |
| Catuaí, savegame17 | 57 | `E1B713522F910C390D4F763CE3FBE5AC5593E31C7DEE4F4B8FC900D61BF1E7D2` | `427F411EF12D4BEDB1D614A742CAA6772D5FBB955CF0ACFBCA2F27D985A9BB62` | 10 | Farm 1 money 13,385,633; 49 owned fields; 16 chains; 17 banana rows and 208 coffee rows |

The harness compared the integer display of Farm 1's `farmInfo.money`, the owned-field count, and owned-chain count against each UI page. All 15 checks passed; Catuaí's two row counts also passed. This is a spot check, not exhaustive data parity. `Production Control` and `Everything Constructable` were absent from the sidebar on each of these five saves, as expected from the selected payloads; it does not establish absence/presence behavior for all 165 optional pages.

### Packaged R5 failure

- **68/69 page loads rendered without a crash; Riverbend Base → Fleet map failed.** The page showed `Something went wrong` and `.flatMap is not a function`; one matching console error was captured. The exact export has `orchards: { available: true, rows: {}, schema: 1, truncated: false }`. `FleetMapSection.tsx` called `(payload?.orchards?.rows || []).flatMap(...)`, which treats a truthy empty object as an array. The other four exports did not exercise that malformed-empty shape.
- The patched source normalizes a non-array orchard row collection to `[]` and retains separate outlines for real orchard rows. The same 69-page walk against the fork's compiled UI then had **69/69 non-crashing page loads, zero captured browser errors**, with all value checks still passing.

### Header risk from Tina R4R1

On Catuaí in the packaged headless browser, Settings and bell each had a nonzero rectangle, `pointer-events: auto`, and `elementFromPoint` resolved to their button. CDP mouse press/release opened the Settings and notification dialogs. **This does not clear Tina's native desktop observation** that automated mouse clicks on those header controls were ignored while Tab+Enter opened Settings. The Electron window/input route, scaling and overlay remain to be checked in the native app. No source change was justified from this DOM-only result.

## Source change and test results

- Changed `NEW APP/src/sections/fleet-map/FleetMapSection.tsx` to call `orchardMapFields`; added `NEW APP/src/sections/fleet-map/orchard-map-fields.ts` and focused `NEW APP/tests/fleet-map-orchard-rows.test.mts`. The focused test covers the actual `{}` no-orchard shape and preservation of two separate real orchard outlines.
- `npm ci --ignore-scripts --no-audit --no-fund` in `NEW APP` passed. `npm test` passed **47/47**, including the two new regression cases. `npm run typecheck` passed. `node node_modules/vite/bin/vite.js build` passed, 587 transformed modules. The source build was **not** packaged as an installer.

## Remaining screen gaps

- Rebuild and recheck the **exact replacement installer** for the Riverbend Base Fleet map fix. The current R5 package remains defective.
- Kinlaig needs a real committed held export before any page walk; no data was invented. The other 160 catalogued optional pages are not proven by these five exports. Catuaí is a held export from the real game profile rather than a frozen November demo copy.
- The mock API and headless browser do not prove native Settings/bell click behavior, XML merge, local map images, installed app state, game actions, multiplayer, auto-update, or every interaction listed in `RELEASE_TEST_CHECKLIST.md`.
