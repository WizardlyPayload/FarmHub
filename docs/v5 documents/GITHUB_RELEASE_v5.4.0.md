# Farm Dashboard V5 5.4.0

**Windows app 5.4.0 · in-game mod 5.3.0.0 · Farming Simulator 25**

A security and bug-fix update for the Windows app. The game mod is unchanged: if you already have mod 5.3.0.0, you do not need to replace it.

## What's changed

- **Security fix in the live-update connection.** The app's WebSocket library (`ws`) is updated from 8.21.0 to 8.23.1 to fix [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), which let a connected client crash the app by flooding it with ping messages. By default the app only accepts these connections from the same PC; a tablet on your home network can connect only after you turn on network viewing and it has the access token. No farm data, saves or passwords could be read or changed through this flaw.
- **Dependency update.** The bundled version parser used by the updater and settings library is updated to patched `semver` 7.8.6 after [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) was published.
- **Pastures no longer crashes with Realistic Farming Dairy Core.** A dairy barn with no milking animals made the whole Pastures page show "Something went wrong". It now shows the barn with an empty breed list.
- **Fleet map no longer crashes on farms without orchards.** On some saves with no orchards the whole Fleet map page showed "Something went wrong". It now opens normally.
- **Vehicle pictures with FSG Mod Assistant.** The app now reads the mods folder Mod Assistant sets in FS25's `gameSettings.xml`. Before, it looked for that setting in the wrong format and always used the default `mods` folder, so pictures of mod vehicles kept in a Mod Assistant collection could be missing.
- **Automatic updates fixed for future versions.** Earlier V5 apps could not update themselves: they discarded unsigned downloads, and their uninstaller deleted the folder the update was installing from. 5.4.0 fixes both and installs updates quietly before reopening. A bounded update test passed on an earlier 5.4 candidate; the final package still needs release acceptance.
- **Lime on standard farms.** Fields no longer shows "Lime OK" on a grown crop when the game says the soil needs lime.
- **Soil Fertilizer field readings.** Fields now uses Soil Fertilizer's good pH range and keeps the base-game lime need visible alongside its readings.
- **Last-known readings.** After the game stops exporting, the app marks the retained local readings as a Held snapshot instead of leaving them labelled Live.
- **LAN tablet setup warning.** An authenticated tablet no longer shows an incorrect "invalid setup token" warning while reading Dashboard status. Settings changes remain protected.
- **"Include unowned fields" removed for now.** It never showed any unowned fields in V5; it will come back once that works.

## Install or upgrade

- **Already on V5: install 5.4.0 by hand when released.** Your current app cannot update itself to 5.4.0 (see above). Download `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe` from the release and run it over the top. The final package's update path remains a release acceptance item.
- **New install:** put `FS25_FarmDashboard.zip` (mod 5.3.0.0) in your FS25 `mods` folder, enable it for your save, then run the installer and open **Farm Dashboard V5**.

Read the [installation guide](https://github.com/WizardlyPayload/FarmHub/blob/v5.4.0/docs/v5%20documents/INSTALL.md) and [user manual](https://github.com/WizardlyPayload/FarmHub/blob/v5.4.0/docs/v5%20documents/USER_MANUAL.md).

## Testing

The 5.4.0 release candidate passed the automated app, UI, package-file, locale and dependency checks on the release branch. The LAN tablet regression passed with an authenticated viewer and verified that unauthenticated access and remote settings writes remain denied.

<!-- Release owner: add bounded native install/game results from RELEASE_DAY_v5.4.0.md after final acceptance; keep this draft private until then. -->

## Release files

- `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe` — 384,522,183 bytes, SHA-256 `B3C0BACD5091B6962A90BF751C0734DD30B31476A8B446772C1025D8504B5AF2`.
- `FS25-Farm-Dashboard-V5-Setup-5.4.0.exe.blockmap` — 400,214 bytes, SHA-256 `4F718112869796FE598834E24CCA6F325D530B264C606F90FF2EB3F0EA60DBFD`.
- `FS25_FarmDashboard.zip` — game mod 5.3.0.0, unchanged: 716,749 bytes, SHA-256 `3C5D47E0C66421AC5785D3B02D46D8EBCCBC95C600665FFADEE7496D1D50E62B` (same file as the mod-v5.3.0.0 release).
- `latest-rf.yml` — 373 bytes, SHA-256 `8A812C4ED3DA04920718D30073ED463275DAFD8B694F2D32277D22A387437370`. V5 updater metadata; Classic V4 uses a separate `latest.yml` feed.
