# Farm Dashboard V5 · game mod 5.3.0.0 (performance fix)

**Windows app 5.3.0 (unchanged) · in-game mod 5.3.0.0 · Farming Simulator 25**

This update changes only the in-game mod. If you already run Farm Dashboard V5 5.3.0, keep the app and replace the mod.

## What's fixed

- **Big frame-rate drop on saves with many mods.** Farm Dashboard is meant to check about once a second whether optional companion mods have become active. It read the game clock in a way that always returns nothing inside a mod, so it ran that full check on every rendered frame instead. The cost grows with the number of mods: on a single-player Moss Valley save with 275 mods it used about 31 ms of every frame and held the game near 22 FPS. With 5.3.0.0, the same save copy ran at about 58 FPS, the same as with the dashboard's update loop switched off. Saves with a short mod list will notice little change.
- **No more empty multiplayer transfers in single player.** The export mirror, which sends farm data to joining players, could start a transfer in a single-player game where nobody can receive it. It now runs only when real remote players are connected.

Exports, readings and companion-mod support are otherwise unchanged. A companion mod that becomes active during a session is still detected within about a second.

## Testing

The fix was checked in game on the Windows PC with a disposable copy of the 275-mod Moss Valley save, using a private test build with the same fix: frame rate, committed exports, no mirror transfer in single player and no Farm Dashboard errors. This release is the previous public mod plus only that fix and a version stamp; its exact file passed the full automated suite and an independent code review. Multiplayer hosting and dedicated servers are covered by automated tests, not a live multiplayer session in this update. A second-machine test on the ROG Ally could not run: it ran out of memory while loading FS25, including with Farm Dashboard as the only mod.

## Install or upgrade

1. Close Farming Simulator 25.
2. Replace `FS25_FarmDashboard.zip` in `Documents\My Games\FarmingSimulator2025\mods\` with the file from this release. Keep exactly one file with that name; do not rename or unpack it. Dedicated servers and joining clients need the same mod ZIP.
3. New users: also install `FS25-Farm-Dashboard-V5-Setup-5.3.0.exe` from this release and follow the [installation guide](https://github.com/WizardlyPayload/FarmHub/blob/mod-v5.3.0.0/docs/v5%20documents/INSTALL.md).

## Release files

- `FS25_FarmDashboard.zip` — game mod 5.3.0.0.
- `FS25-Farm-Dashboard-V5-Setup-5.3.0.exe`, its `.blockmap` and `latest-rf.yml` — the unchanged 5.3.0 Windows app, byte-identical to the [v5.3.0 release](https://github.com/WizardlyPayload/FarmHub/releases/tag/v5.3.0), included so the V5 updater and new installs keep working from this release.

File sizes and SHA-256 hashes are listed in the [V5 changelog](https://github.com/WizardlyPayload/FarmHub/blob/mod-v5.3.0.0/docs/v5%20documents/CHANGELOG.md) release record.
