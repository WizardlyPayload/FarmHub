# Farm Dashboard V5 — full release test checklist

Graham's rule (8 December 2026): **test everything before releasing anything.** Every release, app-only, mod-only or both, runs this whole list against the **exact release files** (the installer and `FS25_FarmDashboard.zip` that will be published, checked by SHA-256). A gap is closed by testing, not by a "not covered" line in the release notes. If something genuinely cannot be run, stop and tell Graham before release; he decides.

Record each result in that release's `RELEASE_DAY_*.md`: pass/fail, the evidence path, and the exact file hashes it ran against.

Never use Graham's live save or live mods folder. Game runs use a disposable Steam `-profile` (see the handover note) or the Ally after Tina's as-found snapshot.

## 1. Automated

- [ ] `npm run test:all --prefix FS25_FarmDashboard_App` (Jest + MJS): all suites pass.
- [ ] `npm test --prefix "NEW APP"` (all `NEW APP/tests` screen tests) and `npm run typecheck --prefix "NEW APP"`: all pass. CI runs both.
- [ ] `npm run verify` (electron-pack contents + i18n) and `npm run verify:public-version` pass.
- [ ] `npm audit --omit=dev` in the app: zero vulnerabilities. Check the **packaged** `node_modules` inside the built installer too, not just the lock file.
- [ ] Lua syntax check (`tools/check-lua-syntax.mjs`) on the mod.
- [ ] GitHub CI passes on the exact release commit.

## 2. Install lifecycle (exact installer)

- [ ] **Fresh install** on a PC with no V5: one Windows Installed-apps row, Start-menu shortcut, app launches, About shows the new version, local API on `127.0.0.1:8768` reports it.
- [ ] **Upgrade** from the previous public version with a real profile: settings, saves list and linked servers kept; one Windows row.
- [ ] **Auto-update**: an installed previous version finds the new release through `latest-rf.yml` and installs it.
- [ ] **Keep-data uninstall** then reinstall: app removed, profile kept, sources come back.
- [ ] **Full uninstall**: app and V5 profile removed; game saves and mods untouched.

## 3. Every screen, on every demo save

Run the installed app against each demo save's held export (Riverbend Base, Riverbend PF, Montana RF + companions, Montana PF + companions, Catuaí, Kinlaig). On each save, open every sidebar page and check: it renders, shows the save's real numbers (spot-check three values against the export), no console errors, no blank or stuck page.

- [ ] **Top bar:** Saves switcher changes save and map; weather pill opens the forecast; bell opens history; Settings opens.
- [ ] **Save overview:** every block shows and clicks through to its section; mod/DLC chips match the loaded mods.
- [ ] **Fields:** every filter (All, Harvest ready, Needs work, Growing, Empty), every sort, search, field groups and exclusions, PF soil and Soil Fertilizer soil (never added together), weed badge. In 5.4 verify that the withdrawn "Include unowned fields" control is absent and the owned-field count stays correct.
- [ ] **Vehicles:** every filter, vehicle pictures (including mod vehicles), ADS workshop page, Courseplay/mileage/years/punctures readings where loaded.
- [ ] **Pastures:** open every pen; click **low health / Avg health** on the largest pen and confirm the app stays responsive (the 4.1 freeze must not return); animal table, Dairy Core, alpaca fleece.
- [ ] **Productions:** live chains, and with the game closed the **From last saved game** fallback.
- [ ] **Storage:** silos, bunkers, bales, pallets, big bags; Fertilizer Depot hall stock; unit mods (Imperial, British Fill Units).
- [ ] **Economy:** money, loans, prices, purchases; RF money blocks.
- [ ] **Fleet map:** map image matches the save; vehicle pins; every layer (crops, growth, ownership, fertiliser, weeds, stones, soil); orchard rows.
- [ ] **Orchards:** grapes, olives, coffee, bananas; partly-owned rows.
- [ ] **DLC cards:** Highlands Fishing, Pumps N' Hoses, Emergency Pack show when loaded and hide when not.
- [ ] **Every companion page** in `NEW APP/src/sections/mods` (165 entries in the 10 December 5.4 candidate): each page whose mod is in a demo save renders with data; every other page is absent from the sidebar (no dead tabs). List any catalogued mod in no demo save and get Graham's decision before release.
- [ ] **Settings:** every tab (Dashboard, Servers & saves, FS25 mod, Appearance, Health, About); Auto-Detect Local Saves then Save adds a new save without restart; language switch; theme switch.
- [ ] **Mod Assistant:** in a throwaway profile, set FSG Mod Assistant's `modsDirectoryOverride` to a collection folder; vehicle pictures load from it.
- [ ] **Health:** live, held, stale and waiting states each shown correctly.

## 4. In game (disposable profile, exact mod ZIP)

- [ ] Fresh single-player save: mod loads with no Farm Dashboard Lua errors in `log.txt`, first complete export, app goes live.
- [ ] A heavy modded save (e.g. Moss Valley 275 mods): FPS with the mod matches FPS with the update loop off; no stutter every export.
- [ ] Change something in game (sell grain, buy a vehicle, harvest a field, feed a pen) and see it on the dashboard after the next export.
- [ ] Close the game: dashboard moves to **held** and keeps the last picture.
- [ ] New save created after setup appears after Auto-Detect.
- [ ] Reused save slot with a different map: old map's data rejected.

## 5. Multiplayer and network

- [ ] Dedicated server + two clients with the exact ZIP: **Link this server**, both clients reach the same generation, held after leaving.
- [ ] FTP source pulls exports with nobody connected.
- [ ] LAN tablet view: off by default; with a password, a tablet on the same Wi-Fi opens `http://<PC-IP>:8768` and gets live updates; without the token it is refused.

## 6. Publication readback (after Graham's go-ahead)

- [ ] GitHub release assets downloaded back and hashes match.
- [ ] itch channels fetched back with butler and inner file hashes match.
- [ ] Website pages, download links and version labels read back as a visitor; `/t/fs25-beta` still protected.
- [ ] Discord post only after the public links work.
