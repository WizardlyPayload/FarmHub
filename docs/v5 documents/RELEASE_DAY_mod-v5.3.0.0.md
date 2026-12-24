# Release day — game mod 5.3.0.0 (2026-12-08)

Mod-only update: game mod **5.3.0.0** with the unchanged Windows app **5.3.0**. Released on Graham's instruction. What changed and how it was tested is in the [V5 changelog](CHANGELOG.md) and the [GitHub release notes](GITHUB_RELEASE_mod-v5.3.0.0.md).

## Source and CI

- PR WizardlyPayload/FarmHub#18 merged into `main` as `978a4991e0a18b892211051fcd5a91800ca488ed` (parents: v5.3.0 `67dcc419` and hotfix head `630dca26`). `main` held nothing else beyond v5.3.0.
- CI run 48109782439 passed on `630dca26`: full Jest suite, other suites, electron-pack, i18n and `npm audit --omit=dev`.
- The first run (48094143443) passed every test but failed `npm audit` on a newly published `ws` advisory (GHSA-37g9-w4hg-h9qr). `630dca26` moves the lockfile to `ws` 8.23.1. The published 5.3.0 installer still bundles `ws` 8.21.0; that needs the next app release.
- Mod source at the merge commit is identical to the release branch the ZIP was built from.

## Published files (downloaded back and hashed)

| File | Bytes | SHA-256 |
| --- | --- | --- |
| `FS25_FarmDashboard.zip` (mod 5.3.0.0) | 716,749 | `3C5D47E0C66421AC5785D3B02D46D8EBCCBC95C600665FFADEE7496D1D50E62B` |
| `FS25-Farm-Dashboard-V5-Setup-5.3.0.exe` (unchanged) | 384,515,798 | `2AD9B99588DC49407CF489394F96E6BA88B59AE8E8E8733ACAF64FDF9B6AED54` |
| `FS25-Farm-Dashboard-V5-Setup-5.3.0.exe.blockmap` | 399,201 | `23A88FE2CA5572892691387B381C8C6DEBB2F836E935CEA9EFCDBB4E6EA67D26` |
| `latest-rf.yml` | 373 | `87BBA0255DC4D16DA482E1BEC14668E220FFD7B32B0AFE58271BFBB7F2003966` |
| itch `INSTALL.txt` | 891 | `32CD31E17A7B6DE89473B12C38DA3934E75371A2CE988803137ACCFE715ADCBA` |

## Channels

- **GitHub:** release `mod-v5.3.0.0` on `978a4991`, marked Latest; all four assets downloaded back with matching hashes. `/releases/latest` resolves to `mod-v5.3.0.0`, and its public `latest-rf.yml` (version 5.3.0) downloads, so the V5 updater path works. The mod ZIP's public URL returns 200 with 716,749 bytes.
- **itch:** `mod-v5` pushed with `--userversion 5.3.0.0` (build #2641027). Fetched back through Butler: the inner ZIP and `INSTALL.txt` match the hashes above. `windows-v5` was not pushed and stays at 5.3.0 (build #2515876).
- **Website:** Sarah deployed Piper's 3-file update (SARAH-20261208-FARMDASH-MOD530-001) to `/var/www/farmdashboard` after a hash gate and a server backup (`/root/sarah-farmdash-mod530-20261208T170405Z/before.tar.gz`, with off-host copies). Public readback on apex and www: `index.html` `6C47F0D2…ED03`, `install.html` `23AC6EBF…D2E7`, `js/site-config.js` `BFDBF29D…5DDB`; the install page links to `mod-v5.3.0.0`. `/t/fs25-beta` still returns its Cloudflare Access redirect. Cloudflare still caches the old `site-config.js` for the old cache key, which only pages that do not read the mod version use.
- **Discord:** announcement posted in #dashboard-chat (message 1579906872721547374, operation `fd-mod5300-20261208`) after all links were read back.

## Not covered

- The exact 5.3.0.0 bytes were not loaded in game; the fix was measured in game with private build 5.2.0.6 (about 22 → 58 FPS on a 275-mod Moss Valley copy).
- The ROG Ally test was blocked: FS25 ran out of memory while loading.
- Multiplayer and dedicated servers are covered by automated tests and review only.
