# Farm Dashboard V5 — Changelog

Player-facing history for the **V5 / new screens** line. Classic 4.x notes stay in [`../CHANGELOG.md`](../CHANGELOG.md).

**Current public V5 release pair:** app **5.3.0**, mod **5.3.0.0**. App 5.4.0 is a private release candidate. Use the two files from the same public release. V5 uses **`latest-rf.yml` only**; the V4 feed remains separate.

---

## 5.4.0 / 5.3.0.0 — app security update candidate

This is a Windows-app-only update. The game mod stays at 5.3.0.0 and does not need replacing. **When released, install this one by hand:** download the 5.4.0 installer and run it over the top. A bounded direct upgrade from 5.3.0 retained the app configuration, but connected saves and servers still need release testing. Earlier V5 apps cannot update themselves to it (see below). An update from an earlier 5.4 candidate to a later one passed a bounded install test; acceptance of the final package remains open.

- **Security fix in the live-update connection.** The app's WebSocket library (`ws`) is updated from 8.21.0 to 8.23.1 to fix GitHub advisory GHSA-37g9-w4hg-h9qr, published 1 December 2026, which let a connected client exhaust the app's memory and crash it by flooding it with ping messages. The app only accepts these connections from the same PC by default; a tablet on your home network can connect only after you turn on network viewing and it has the access token. No data could be read or changed through this flaw.
- **Fixed the Pastures page crashing on saves with Realistic Farming Dairy Core.** When a dairy barn had no milking animals, the game mod sent its empty breed list in a form the page did not expect, and the whole Pastures page showed "Something went wrong". Found by the full pre-release page check on the Montana RF demo save; the page now treats it as an empty list.
- **Fixed the Fleet map crashing on farms with no orchards.** When a save had no orchard rows, the game mod sent the empty list in a form the map did not expect and the whole Fleet map page showed "Something went wrong". Found by the pre-release page check on the Riverbend Base demo save; the map now treats it as an empty list.
- **Vehicle pictures now follow FSG Mod Assistant's mods folder.** The app was meant to read the mods folder that Mod Assistant sets in FS25's `gameSettings.xml`, but it looked for the setting in a layout FS25 does not write, so it always fell back to the default `mods` folder. It now reads the real `<modsDirectoryOverride active="true" directory="..."/>` entry and ignores it when switched off. Found by the full pre-release check against a real `gameSettings.xml`.
- **Automatic updates fixed for future versions.** Every V5 app up to 5.3.x could never update itself, for two reasons. It accepted only code-signed installers, and ours are not signed, so it threw every download away. And during an update the old app's uninstaller deleted the folder the new installer was running from, so the install failed with "cannot be closed" / "Failed to uninstall old application files". 5.4.0 removes the signature requirement, keeps that folder during an update, and installs updates quietly before reopening the app. A bounded update between earlier 5.4 candidates passed; the final package still needs release acceptance. Both faults sit inside the app being replaced, so 5.3.x and older still cannot update themselves to 5.4.0: install it by hand once.
- **Lime shown from the soil on standard farms.** On saves without Precision Farming, a grown crop on acidic soil showed "Lime OK" while FS25 said "Needs lime": the Fields page read the "suggest liming" flag, which switches off once a crop is too far along to lime. It now shows the soil's own lime level. Found by the full pre-release check.
- **Soil Fertilizer field readings.** The Fields pH colour now follows Soil Fertilizer's own good range. When the base-game soil still needs lime, the card shows that need alongside Soil Fertilizer's readings.
- **Last-known readings after the game closes.** The app now changes a local live export to a Held snapshot when fresh exports stop, keeping the last field readings while marking them as no longer live.
- **"Include unowned fields" removed for now.** The option on the Fields page never showed any unowned fields in V5, because the app keeps only your own farm's fields. It is removed until that is fixed properly.

---

## 5.3.0 / 5.3.0.0 — mod performance update (2026-12-08)

This is a game-mod-only update. The Windows app stays at 5.3.0 and does not need reinstalling. Replace `FS25_FarmDashboard.zip` in your `mods` folder with the 5.3.0.0 file; on a dedicated server, update the server and joining clients together.

- **Fixed a large frame-rate drop on saves with many mods.** Farm Dashboard is meant to re-check which optional companion mods are active about once a second. It read the game clock in a way that always comes back empty inside a mod, so instead it re-checked every active mod on every rendered frame. The cost grows with the size of the mod list: on a single-player Moss Valley save with 275 mods it took about 31 ms per frame and held the game at about 22 FPS. With 5.3.0.0 the same save copy ran at about 58 FPS, which matches the frame rate with the dashboard's update loop switched off. Saves with few mods will see little difference.
- **Stopped an unnecessary background transfer in single player.** The multiplayer export mirror could start sending each export to "clients" in a single-player game, where there are none to receive it. It now only does this when real remote players are connected (multiplayer host or dedicated server).
- Exports keep committing as before, and the dashboard's readings and companion-mod support are unchanged. A companion mod switched on later in a session is still picked up within about a second.
- The fix was measured in game on the Windows PC with a disposable copy of the Moss Valley save, using private build 5.2.0.6, which carries the same fix. The released 5.3.0.0 is the public 5.2.0.0 mod plus only this fix, a guard for a sandbox with no clock at all, and the version stamp; its exact bytes passed the full automated suite but were not loaded in game again. The Ally test could not run because that machine ran out of memory while loading FS25 on every recent attempt, including with Farm Dashboard alone. Multiplayer hosting was covered by automated tests and code review, not a live session.
- Release files: `FS25_FarmDashboard.zip` 5.3.0.0, 716,749 bytes, SHA-256 `3C5D47E0C66421AC5785D3B02D46D8EBCCBC95C600665FFADEE7496D1D50E62B`. The 5.3.0 app files in the same release are byte-identical to v5.3.0: installer SHA-256 `2AD9B99588DC49407CF489394F96E6BA88B59AE8E8E8733ACAF64FDF9B6AED54`, blockmap `23A88FE2CA5572892691387B381C8C6DEBB2F836E935CEA9EFCDBB4E6EA67D26`, `latest-rf.yml` `87BBA0255DC4D16DA482E1BEC14668E220FFD7B32B0AFE58271BFBB7F2003966`.

---

## 5.3.0 / 5.2.0.0 — release

This release supersedes the public pair briefly stamped 5.2.155 / 5.1.0.140. The middle number identifies a public release; the final number is reserved for development revisions. The correction changes the release stamps, not the feature scope described below.

- Added bounded, read-only farm data for selected optional mods, including field plans and jobs, equipment settings, finance records, and crop rotation templates. A recorded plan, setting or pending amount does not prove work, output or payment.
- Improved Personnel specialization wording and clarified that temporary Employees hours can include unassigned contract time. Installed testing confirmed the temporary-worker wording; the specific Personnel Efficient Use label was not generated in that run.
- Corrected Seasonal Milk's uncaptured-baseline display and Factory Profit Calculator's whole-currency rounding in earlier private builds. These readings retain their page-specific coverage limits.
- Reused local save slots now reject exports from a prior map and show a waiting state until the current save produces its own export. The selected save name refreshes from the current career file.
- On fields with RF Soil, the card now keeps the separate base-game weed-cover badge visible. RF Soil weed pressure and native weed cover can differ at the same export and should not be read as the same measure.
- Production Control and Distribution Redux are not claimed compatible with the reviewed normal StockGuard build because their adapters remain unbound. Production Supply Manager's latest test stopped before world load and is not a positive purchase-history result.
- The V5 updater continues to use `latest-rf.yml`; Classic V4 and `latest.yml` are unchanged.

---

## 5.2.7 / 5.1.0.12 — release (2026-10-29)

- Updated the packaged `qs` dependency to 6.16.1 after the GitHub security advisory for 6.16.0. This is an app-only packaging change; the canonical game-mod ZIP remains 5.1.0.12 with the same SHA-256.
- Installed the exact 5.2.7 candidate on the PC: one native V5 Windows entry, retained profile hash, app launch and live local API version. Captured Catuaí overview, Orchards, Productions and Fleet map images at 1920 × 1080 from this installed app without operating the game.
- The exact 5.2.7 installer also passed Ally app-only install, launch, native Keep-data uninstall/reinstall and retained-source checks; the Ally's previous app/profile/game files were hash-restored. The complete Ally DLC card and map gameplay acceptance was on exact app 5.2.6 and the same byte-identical mod ZIP; no new 5.2.7 game load is claimed.

---

## 5.2.6 / 5.1.0.12 — accepted candidate (2026-10-28, not yet public)

- Added read-only Orchards support for base-game grapes and olives and Beans & Alpacas banana and coffee orchards. Coffee rows on Catuaí now follow the ownership of their farmland, including parcels 88, 89, 90, 91, 92 and 105; the exact installed pair passed the saved PC Catuaí check.
- Added bounded Highlands Fishing, Pumps N' Hoses and Emergency Pack overview cards. A card appears only when its DLC is loaded for that save; zero or unknown state is labelled rather than invented. The Ally checked the visible and hidden states, Kinlaig map image and committed exports. Nonzero DLC mechanics and every possible mod combination remain outside that acceptance.
- Corrected DLC production fill names and small-volume units, resolved Catuaí and Kinlaig map images without loading their full archives, and fixed native Windows registration during a V5 upgrade. The exact 5.2.6 installer passed Ally Keep-data uninstall/reinstall, with one Windows row after installation and linked sources retained.
- Refreshed the core and companion help images at 1920 x 1080 from the installed 5.2.6 app. They show held demo exports. Settings images remain from 5.1.17 until a clean 5.2.6 Electron capture is available.
- A newly saved local game currently needs **Settings > Servers & saves > Auto-Detect Local Saves**, then **Save**, before it appears in the dashboard. This is documented in the installation guide.

---

## 5.2.0 / 5.1.0.9 — public release (2026-10-26)

- Publishes the tested V5 dashboard under app version 5.2.0. The in-game mod remains the byte-tested 5.1.0.9 ZIP; no game collector or multiplayer-stream code changed for this release number.
- The 5.2.0 Windows installer was rebuilt with the current packaged UI and V5 updater channel. See the [release handoff](RELEASE_DAY_v5.2.0.md) for exact package, installed-app and source evidence.

---

## 5.1.18 / 5.1.0.9 — prepared candidate (2026-10-26, not a publication notice)

- Restored packaged V5 section photographs and splash logo by using the filenames' exact case. The installed PC app served the corrected images and visibly displayed them on Fields and companion pages.
- Native Windows Installed apps registration was repaired in the preceding 5.1.15 candidate. The exact 5.1.18 PC and Ally upgrade and Keep uninstall/reinstall passed with one native Settings row after each install, a working launch, and unchanged game saves and mod settings. PC and Ally Full lifecycle tests passed on 5.1.15.
- The 5.1.0.9 game mod is byte-identical to the PC, Ally and dedicated-server tested canonical `FS25_FarmDashboard.zip`. Its heavy-save collector pacing and two-client multiplayer stream checks passed before this app-only image update.
- The 5.1.18 app refreshes `body-parser` to 1.20.9 and `fast-uri` to 3.1.9; the packaged dependency versions and zero-vulnerability production audit were checked. Current core and companion documentation images were captured at 1920 x 1080 from the installed 5.1.17 app with held demo saves. Settings images were captured from the installed 5.1.17 Electron app on the Ally and private values were redacted. The 5.1.18 screens have not been recaptured.

---

## 5.0.57 / 5.0.0.31 — tested local candidate (2026-10-14, not a publication notice)

- Fresh PC and Ally installation paths, canonical mod ZIP distribution, local exports, and a two-client dedicated-server live phase were exercised. The server committed generations 12-16 with both clients present; both dashboards reached generation 16. The PC reached generation 17 and moved to held after exit.
- One Ally mirror timeout occurred on entry, but later generations arrived and no repeat was reported. An explicit Ally post-exit held receipt was **not** returned, so that narrow check remains unconfirmed.
- V5 documentation now separates live, limited, detection-only and direct/folded companion support. New screenshots use held demo snapshots from the installed candidate and must not be described as live tests of every optional mod.
- The website's public V5 5.0.3 and classic V4 4.2.1 download stories are intentionally unchanged. No installer, feed or website release was published by this documentation work.

---

## 5.0.5 — working tree (2026-09-13, not on GitHub yet)

Collector restore after a map-load crash, plus Dairy Core barn names. Next GitHub public release is **5.1.0** (PUBLIC +1, DEV reset).

- `loadMap` init is pcall-guarded so a missing unpacked extras folder cannot take the whole mod down.
- Pack always writes a complete unpacked `mods/FS25_FarmDashboard` folder (Giants SP prefers the folder over the zip).
- Fields / economy / production collectors can be turned back on after a bad `config.xml` (collectionSafetyV7). ESC settings clone no longer writes Off on setState.
- Dairy Core cards use placeable `getName()` instead of a truncated uniqueId.

### Product
- App **5.0.5** · installer `FS25-Farm-Dashboard-V5-Setup-5.0.5.exe` (local drop)
- Mod **5.0.0.4**

---

## 5.0.4 — working tree (2026-09-13, not on GitHub yet)

DEV bump after GitHub **5.0.3**. Next GitHub public release is **5.1.0** (PUBLIC +1, DEV reset).

- V5 always opens the **new screens**. Classic `web/index.html` / root `setup.html` are not packed and are not a fallback.
- If the new UI files are missing, V5 shows a reinstall message instead of the old layout.

### Product
- App **5.0.4** · installer `FS25-Farm-Dashboard-V5-Setup-5.0.4.exe`
- Mod **5.0.0.3** (no Lua change in this stamp)

---

## 5.0.3 — GitHub Latest (2026-09-10)

Replaces the **v5.0.2** GitHub/itch files, which were the **8 September** tester drop, not this working tree. Same V5 screens line; bump exists so already-installed 5.0.2 apps can auto-update.

### Product
- App **5.0.3** · installer `FS25-Farm-Dashboard-V5-Setup-5.0.3.exe`
- Mod **5.0.0.3** (`FS25_FarmDashboard.zip`)

---

## 5.0.2 — tester drop (2026-09-08)

### Product
- Side-by-side installer **Farm Dashboard V5**. Distinct app id from classic 4.x. Start Menu **Farm Dashboard V5**.
- Installed HTTP port **8768** so V4 can keep **8766**.
- NEW APP is the default UI (sidebar, Save overview). Not an “RF edition”.

### Screens (eyes-on)
- **Fields → Order:** Field number (default), Crop, Size, Work needed, Soil urgency. Soil Fertilizer does not force urgency sort. Preference `farmdash_fields_sort_v1`.
- **Field cards:** GPS painted-blob merge only, plus optional manual groups. Adjacent same-crop parcels stay separate.
- **Settings Save** on Servers refreshes the top-bar **Saves** list without restarting.
- **Settings** modal uses an **opaque** panel (readable over the farm photo).
- **Storage** is its own sidebar section (silos, bales, pallets). Economy keeps money / market / purchases.
- **Pastures** owns animals (`#/livestock` redirects).
- **Fertilizer Depot** dashboard stock = **production hall bins**, not the walk-in shop book.
- Soft-detect sidebar: Red Tape, ADS, Invoices, Hire purchase, NPC Favor, World Events, Pro Staff, Fertilizer Depot.

### Mod
- Working-tree stamp **5.0.0.2** (suite collectors stay inert without those mods). Same zip works with V4.

### Docs
- This folder: full V5 manual, install, screenshots, testers, security (port 8768).

---

## 5.0.0 — first V5 cut (2026-07)

- Rebuild screens (NEW APP) as a **separate** Windows app.
- Optional Realistic Farming **read** panels when companions are present.
- Must never publish onto V4 `latest.yml`.

---

## Honest leftovers (do not hide)

- Some Settings LAN strings may still mention **:8766**. Installed V5 listens on **8768**.
- From **5.0.4**, V5 does not offer a classic-UI toggle. Use the **V4 app** if you want the old screens.
- V5 installer welcome / Finished PNGs in this folder are still **[manual]**.

Full classic history and audit remediation: [`../CHANGELOG.md`](../CHANGELOG.md).
