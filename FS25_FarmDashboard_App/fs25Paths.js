// FS25 FarmDashboard — locate FS25 “user data” roots (saves, mods, modSettings).
//
// Covers:
// - Classic: Documents/My Games/FarmingSimulator2025 (+ OneDrive redirects)
// - Microsoft Store / Xbox app on PC: AppData/Local/Packages/GIANTSSoftware.FarmingSimulator25PC_*/LocalCache/Local
// - Same package layout on a secondary drive under WpSystem/<SID>/AppData/Local/Packages/...

const fs = require('fs');
const path = require('path');
const os = require('os');

/** MS Store family folder prefix (publisher id suffix may change between builds). */
const GIANTS_FS25_PACKAGE_RE = /^GIANTSSoftware\.FarmingSimulator25PC_/i;

function pathKey(p) {
    try {
        const n = path.normalize(p);
        return process.platform === 'win32' ? n.toLowerCase() : n;
    } catch (_) {
        return p;
    }
}

/**
 * Ordered list of unique FS25 user-data roots (folders that contain mods / savegames / modSettings).
 * @param {() => string | null | undefined} [getDocumentsPath]  e.g. () => app.getPath('documents')
 */
function collectFs25DocumentRoots(getDocumentsPath) {
    const seen = new Set();
    const out = [];
    const add = (p) => {
        if (!p || typeof p !== 'string') return;
        try {
            const k = pathKey(p);
            if (seen.has(k)) return;
            seen.add(k);
            out.push(path.normalize(p));
        } catch (_) { /* ignore */ }
    };

    if (typeof getDocumentsPath === 'function') {
        try {
            const d = getDocumentsPath();
            if (d) add(path.join(d, 'My Games', 'FarmingSimulator2025'));
        } catch (_) { /* ignore */ }
    }

    add(path.join(os.homedir(), 'Documents', 'My Games', 'FarmingSimulator2025'));

    const up = process.env.USERPROFILE;
    if (up) {
        add(path.join(up, 'Documents', 'My Games', 'FarmingSimulator2025'));
        add(path.join(up, 'OneDrive', 'Documents', 'My Games', 'FarmingSimulator2025'));
        add(path.join(up, 'OneDrive - Personal', 'Documents', 'My Games', 'FarmingSimulator2025'));

        try {
            const entries = fs.readdirSync(up, { withFileTypes: true });
            for (const ent of entries) {
                if (!ent.isDirectory()) continue;
                if (/^OneDrive/i.test(ent.name)) {
                    add(path.join(up, ent.name, 'Documents', 'My Games', 'FarmingSimulator2025'));
                }
            }
        } catch (_) { /* ignore */ }
    }

    if (process.platform === 'win32') {
        for (const p of collectMsStoreLocalCacheRoots()) {
            add(p);
        }
    }

    try {
        const derived = [];
        const seenDerive = new Set(out.map(pathKey));
        for (const root of out) {
            appendRootsFromGameSettingsXml(root, derived, seenDerive);
        }
        for (const d of derived) {
            add(d);
        }
    } catch (_) { /* ignore */ }

    return out;
}

/**
 * Extract the mods-folder override from gameSettings.xml text.
 * FS25 (and FSG Mod Assistant, which edits the same file) writes
 *   <modsDirectoryOverride active="true" directory="C:\...\mods"/>
 * An override with active="false" is switched off and must be ignored.
 * Older or hand-edited forms (an attribute on <gameSettings>, or element text) are still accepted.
 * @param {string} raw
 * @returns {string|null}
 */
function decodeXmlPath(value) {
    return String(value).replace(/&(?:amp|lt|gt|quot|apos|#(?:\d+|x[\da-fA-F]+));/g, (entity) => {
        const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
        if (Object.prototype.hasOwnProperty.call(named, entity)) return named[entity];
        const numeric = entity.slice(2, -1);
        const codePoint = numeric[0] === 'x'
            ? Number.parseInt(numeric.slice(1), 16)
            : Number.parseInt(numeric, 10);
        return codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)
            ? String.fromCodePoint(codePoint)
            : entity;
    });
}

function parseModsDirectoryOverride(raw) {
    const text = String(raw || '');
    const el = text.match(/<modsDirectoryOverride\b([^>]*?)\/?>(?:([^<]*)<\/modsDirectoryOverride>)?/i);
    if (el) {
        const attrs = el[1] || '';
        const active = attrs.match(/\bactive\s*=\s*"([^"]*)"/i);
        if (active && String(active[1]).trim().toLowerCase() === 'false') return null;
        const dir = attrs.match(/\bdirectory\s*=\s*"([^"]*)"/i);
        const val = (dir && dir[1]) || el[2];
        if (val && String(val).trim()) return decodeXmlPath(val).trim();
    }
    const attr = text.match(/\bmodsDirectoryOverride\s*=\s*"([^"]*)"/i);
    if (attr && String(attr[1]).trim()) return decodeXmlPath(attr[1]).trim();
    return null;
}

/**
 * Read modsDirectoryOverride from gameSettings.xml (FSG Mod Assistant / custom mod collections).
 * @returns {string|null} Absolute path to the active mods folder, or null.
 */
function readModsDirectoryOverride(fs25Root) {
    const gs = path.join(fs25Root, 'gameSettings.xml');
    if (!fs.existsSync(gs)) return null;
    let raw;
    try {
        raw = fs.readFileSync(gs, 'utf8');
    } catch (_) {
        return null;
    }
    const val = parseModsDirectoryOverride(raw);
    if (!val || !String(val).trim()) return null;
    let p = String(val).trim().replace(/\//g, path.sep);
    try {
        if (!path.isAbsolute(p)) {
            p = path.resolve(fs25Root, p);
        }
        p = path.normalize(p);
        if (!fs.existsSync(p)) return null;
        return p;
    } catch (_) {
        return null;
    }
}

/** True when a folder looks like an FS25 mods directory (zips or unpacked modDesc.xml at top level). */
function looksLikeModsDirectory(dir) {
    if (!dir || typeof dir !== 'string') return false;
    try {
        if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return false;
    } catch (_) {
        return false;
    }
    try {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const e of entries) {
            if (e.isFile() && e.name.toLowerCase().endsWith('.zip')) return true;
            if (e.isDirectory()) {
                try {
                    if (fs.existsSync(path.join(dir, e.name, 'modDesc.xml'))) return true;
                } catch (_) { /* ignore */ }
            }
        }
    } catch (_) { /* ignore */ }
    return false;
}

/**
 * Rough content score so we pick a populated mods folder over an empty default tree.
 * @param {string} modsDir
 * @returns {number}
 */
function scoreModsDirectory(modsDir) {
    if (!modsDir || typeof modsDir !== 'string') return 0;
    try {
        if (!fs.existsSync(modsDir) || !fs.statSync(modsDir).isDirectory()) return 0;
    } catch (_) {
        return 0;
    }
    let score = 1;
    try {
        const entries = fs.readdirSync(modsDir, { withFileTypes: true });
        let zips = 0;
        let folders = 0;
        for (const e of entries) {
            if (e.isFile() && e.name.toLowerCase().endsWith('.zip')) {
                zips++;
                if (zips >= 100) break;
            } else if (e.isDirectory()) {
                folders++;
                if (folders >= 100) break;
            }
        }
        score += zips * 2 + folders;
    } catch (_) { /* ignore */ }
    return score;
}

/**
 * Candidate mods folders for one FS25 user-data root (override, default mods/, or collection root).
 * @param {string} fs25Root
 * @returns {string[]}
 */
function resolveModsDirectoryCandidatesForRoot(fs25Root) {
    if (!fs25Root || typeof fs25Root !== 'string') return [];
    const out = [];
    const seen = new Set();
    const add = (p) => {
        if (!p || typeof p !== 'string') return;
        try {
            const k = pathKey(p);
            if (seen.has(k)) return;
            seen.add(k);
            out.push(path.normalize(p));
        } catch (_) { /* ignore */ }
    };

    const gs = path.join(fs25Root, 'gameSettings.xml');
    if (fs.existsSync(gs)) {
        const override = readModsDirectoryOverride(fs25Root);
        if (override) add(override);
        add(path.join(fs25Root, 'mods'));
        return out;
    }
    if (looksLikeModsDirectory(fs25Root)) {
        add(fs25Root);
        return out;
    }
    add(path.join(fs25Root, 'mods'));
    return out;
}

/**
 * All plausible FS25 mods directories (deduped, highest content score first).
 * Honors modsDirectoryOverride (FSG Mod Assistant collections) and MS Store paths.
 * @param {() => string | null | undefined} [getDocumentsPath]
 * @returns {string[]}
 */
function collectFs25ModsDirectories(getDocumentsPath) {
    const roots = collectFs25DocumentRoots(getDocumentsPath);
    const overrideKeys = new Set();
    for (const root of roots) {
        const override = readModsDirectoryOverride(root);
        if (override) overrideKeys.add(pathKey(override));
    }

    const seen = new Set();
    const scored = [];
    for (const root of roots) {
        for (const candidate of resolveModsDirectoryCandidatesForRoot(root)) {
            const k = pathKey(candidate);
            if (seen.has(k)) continue;
            seen.add(k);
            let score = scoreModsDirectory(candidate);
            // Only boost a live FSG override when it actually contains mods.
            // An empty leftover override must not beat the real Documents\...\mods folder.
            if (overrideKeys.has(k) && looksLikeModsDirectory(candidate)) score += 1000;
            scored.push({ path: candidate, score });
        }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map((x) => x.path);
}

/**
 * Best mods folder for scanning (override/collection with content beats empty default mods/).
 * @param {() => string | null | undefined} [getDocumentsPath]
 * @returns {string|null}
 */
function selectPreferredFs25ModsDirectory(getDocumentsPath) {
    const dirs = collectFs25ModsDirectories(getDocumentsPath);
    for (const d of dirs) {
        try {
            if (fs.existsSync(d)) return d;
        } catch (_) { /* ignore */ }
    }
    return dirs[0] || null;
}

/**
 * If gameSettings.xml points mods elsewhere (modsDirectoryOverride), include that FS25 root too.
 */
function appendRootsFromGameSettingsXml(fs25Root, derivedOut, seenKeys) {
    const gs = path.join(fs25Root, 'gameSettings.xml');
    if (!fs.existsSync(gs)) return;
    let raw;
    try {
        raw = fs.readFileSync(gs, 'utf8');
    } catch (_) {
        return;
    }
    const val = parseModsDirectoryOverride(raw);
    if (!val || !String(val).trim()) return;
    let p = String(val).trim().replace(/\//g, path.sep);
    try {
        if (!path.isAbsolute(p)) {
            p = path.resolve(fs25Root, p);
        }
        let candidate = p;
        const base = path.basename(candidate);
        if (base.toLowerCase() === 'mods') {
            candidate = path.dirname(candidate);
        }
        const k = pathKey(candidate);
        if (seenKeys.has(k)) return;
        if (!fs.existsSync(candidate)) return;
        seenKeys.add(k);
        derivedOut.push(candidate);
    } catch (_) { /* ignore */ }
}

/**
 * Microsoft Store / Xbox app: .../Packages/GIANTSSoftware.FarmingSimulator25PC_<token>/LocalCache/Local
 */
function collectMsStoreLocalCacheRoots() {
    const out = [];
    const localAppData = process.env.LOCALAPPDATA;
    if (!localAppData) return out;

    const packagesDir = path.join(localAppData, 'Packages');
    collectGiantsFs25FromPackagesDir(packagesDir, out);

    for (let i = 0; i < 26; i++) {
        const letter = String.fromCharCode(65 + i);
        const wpRoot = `${letter}:\\WpSystem`;
        if (!fs.existsSync(wpRoot)) continue;
        let sids;
        try {
            sids = fs.readdirSync(wpRoot, { withFileTypes: true });
        } catch (_) {
            continue;
        }
        for (const sid of sids) {
            if (!sid.isDirectory()) continue;
            const nested = path.join(wpRoot, sid.name, 'AppData', 'Local', 'Packages');
            collectGiantsFs25FromPackagesDir(nested, out);
        }
    }

    return out;
}

function collectGiantsFs25FromPackagesDir(packagesDir, outArray) {
    if (!packagesDir || !fs.existsSync(packagesDir)) return;
    let entries;
    try {
        entries = fs.readdirSync(packagesDir, { withFileTypes: true });
    } catch (_) {
        return;
    }
    const seen = new Set(outArray.map(pathKey));
    for (const ent of entries) {
        if (!ent.isDirectory()) continue;
        if (!GIANTS_FS25_PACKAGE_RE.test(ent.name)) continue;
        const localRoot = path.join(packagesDir, ent.name, 'LocalCache', 'Local');
        if (!fs.existsSync(localRoot)) continue;
        const k = pathKey(localRoot);
        if (seen.has(k)) continue;
        seen.add(k);
        outArray.push(localRoot);
    }
}

/**
 * Higher score = more likely the live FS25 data directory (avoids picking an empty Documents tree
 * when the real install is under the Store package path or vice versa).
 * @param {string} root
 * @returns {number}
 */
function scoreFs25UserDataRoot(root) {
    if (!root || typeof root !== 'string') return 0;
    let score = 0;
    try {
        if (!fs.existsSync(root)) return 0;
        score = 1;
    } catch (_) {
        return 0;
    }
    try {
        if (fs.existsSync(path.join(root, 'modSettings', 'FS25_FarmDashboard'))) score += 100;
    } catch (_) { /* ignore */ }
    try {
        if (fs.existsSync(path.join(root, 'mods'))) score += 20;
    } catch (_) { /* ignore */ }
    try {
        const subs = fs.readdirSync(root, { withFileTypes: true });
        for (const d of subs) {
            if (!d.isDirectory()) continue;
            const name = d.name;
            if (/^savegame\d+/i.test(name) || name === 'save') {
                if (fs.existsSync(path.join(root, name, 'careerSavegame.xml'))) {
                    score += 50;
                    break;
                }
            }
        }
    } catch (_) { /* ignore */ }
    return score;
}

/**
 * Pick the best candidate root for defaults (config export path, “primary” folder). Falls back to first path with score &gt; 0, then first in list.
 * @param {string[]} candidates
 * @param {string} [fallback]
 */
function selectPreferredFs25UserDataRoot(candidates, fallback) {
    if (!Array.isArray(candidates) || candidates.length === 0) {
        return fallback || null;
    }
    let best = null;
    let bestScore = -1;
    for (const c of candidates) {
        const s = scoreFs25UserDataRoot(c);
        if (s > bestScore) {
            bestScore = s;
            best = c;
        }
    }
    if (best && bestScore > 0) return best;
    for (const c of candidates) {
        try {
            if (fs.existsSync(c)) return c;
        } catch (_) { /* ignore */ }
    }
    return candidates[0] || fallback || null;
}

/**
 * All plausible modSettings/FS25_FarmDashboard parent folders (deduped).
 * @param {() => string | null | undefined} [getDocumentsPath]
 */
function collectFarmDashboardModSettingsRoots(getDocumentsPath) {
    const roots = new Set();
    const add = (p) => {
        if (!p || typeof p !== 'string') return;
        try {
            roots.add(path.normalize(p));
        } catch (_) { /* ignore */ }
    };
    for (const fs25 of collectFs25DocumentRoots(getDocumentsPath)) {
        add(path.join(fs25, 'modSettings', 'FS25_FarmDashboard'));
    }
    return [...roots];
}

module.exports = {
    collectFs25DocumentRoots,
    collectFs25ModsDirectories,
    collectFarmDashboardModSettingsRoots,
    collectMsStoreLocalCacheRoots,
    looksLikeModsDirectory,
    readModsDirectoryOverride,
    parseModsDirectoryOverride,
    resolveModsDirectoryCandidatesForRoot,
    scoreFs25UserDataRoot,
    scoreModsDirectory,
    selectPreferredFs25UserDataRoot,
    selectPreferredFs25ModsDirectory,
};
