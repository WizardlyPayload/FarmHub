// FS25 FarmDashboard | tests/fs25Paths.test.js

const fs = require('fs');
const os = require('os');
const path = require('path');

const {
    readModsDirectoryOverride,
    looksLikeModsDirectory,
    scoreModsDirectory,
    resolveModsDirectoryCandidatesForRoot,
} = require('../fs25Paths');

function mkTempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe('fs25Paths mods directory resolution', () => {
    test('readModsDirectoryOverride reads attribute and element forms', () => {
        const root = mkTempDir('fd-gs-');
        const collection = mkTempDir('fd-coll-');
        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<gameSettings modsDirectoryOverride="${collection.replace(/\\/g, '/')}" />`,
            'utf8'
        );
        expect(readModsDirectoryOverride(root)).toBe(path.normalize(collection));

        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<gameSettings><modsDirectoryOverride>${collection}</modsDirectoryOverride></gameSettings>`,
            'utf8'
        );
        expect(readModsDirectoryOverride(root)).toBe(path.normalize(collection));
    });

    // The layout FS25 itself writes, and FSG Mod Assistant edits, in gameSettings.xml.
    test('readModsDirectoryOverride reads the real FS25 <modsDirectoryOverride active directory/> element', () => {
        const root = mkTempDir('fd-gs-real-');
        const collection = mkTempDir('fd-coll-real-');
        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<?xml version="1.0" encoding="utf-8" standalone="no"?>\n<gameSettings revision="1">\n    <modsDirectoryOverride active="true" directory="${collection}"/>\n</gameSettings>\n`,
            'utf8'
        );
        expect(readModsDirectoryOverride(root)).toBe(path.normalize(collection));
        expect(resolveModsDirectoryCandidatesForRoot(root)[0]).toBe(path.normalize(collection));
    });

    test('readModsDirectoryOverride decodes XML entities in a collection path', () => {
        const root = mkTempDir('fd-gs-entity-');
        const collection = path.join(root, 'Farm & Field mods');
        fs.mkdirSync(collection);
        fs.writeFileSync(path.join(root, 'gameSettings.xml'),
            `<gameSettings><modsDirectoryOverride active="true" directory="${collection.replace(/&/g, '&amp;')}"/></gameSettings>`,
            'utf8');
        expect(readModsDirectoryOverride(root)).toBe(path.normalize(collection));
        expect(resolveModsDirectoryCandidatesForRoot(root)[0]).toBe(path.normalize(collection));
    });

    test('readModsDirectoryOverride ignores an override that is switched off', () => {
        const root = mkTempDir('fd-gs-off-');
        const collection = mkTempDir('fd-coll-off-');
        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<gameSettings>\n    <modsDirectoryOverride active="false" directory="${collection}"/>\n</gameSettings>\n`,
            'utf8'
        );
        expect(readModsDirectoryOverride(root)).toBeNull();
        expect(resolveModsDirectoryCandidatesForRoot(root)).toEqual([path.join(root, 'mods')]);
    });

    test('looksLikeModsDirectory detects zips and unpacked mods', () => {
        const empty = mkTempDir('fd-empty-');
        expect(looksLikeModsDirectory(empty)).toBe(false);

        const withZip = mkTempDir('fd-zip-');
        fs.writeFileSync(path.join(withZip, 'FS25_Test.zip'), 'fake', 'utf8');
        expect(looksLikeModsDirectory(withZip)).toBe(true);

        const unpacked = mkTempDir('fd-unpacked-');
        const modFolder = path.join(unpacked, 'FS25_SomeMod');
        fs.mkdirSync(modFolder);
        fs.writeFileSync(path.join(modFolder, 'modDesc.xml'), '<modDesc />', 'utf8');
        expect(looksLikeModsDirectory(unpacked)).toBe(true);
    });

    test('resolveModsDirectoryCandidatesForRoot lists override before default mods', () => {
        const root = mkTempDir('fd-fs25-');
        const defaultMods = path.join(root, 'mods');
        const collection = mkTempDir('fd-active-');
        fs.mkdirSync(defaultMods, { recursive: true });
        fs.writeFileSync(path.join(collection, 'FS25_Tractor.zip'), 'fake', 'utf8');
        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<gameSettings modsDirectoryOverride="${collection.replace(/\\/g, '/')}" />`,
            'utf8'
        );

        const candidates = resolveModsDirectoryCandidatesForRoot(root);
        expect(candidates[0]).toBe(path.normalize(collection));
        expect(candidates[1]).toBe(path.normalize(defaultMods));
        expect(scoreModsDirectory(collection)).toBeGreaterThan(scoreModsDirectory(defaultMods));
    });

    test('resolveModsDirectoryCandidatesForRoot treats FSG collection root as mods folder', () => {
        const collection = mkTempDir('fd-fsg-');
        fs.writeFileSync(path.join(collection, 'FS25_A.zip'), 'fake', 'utf8');
        const candidates = resolveModsDirectoryCandidatesForRoot(collection);
        expect(candidates).toEqual([path.normalize(collection)]);
    });

    test('empty FSG override does not outrank a populated default mods folder', () => {
        const root = mkTempDir('fd-empty-ov-');
        const defaultMods = path.join(root, 'mods');
        const emptyOverride = mkTempDir('fd-empty-coll-');
        fs.mkdirSync(defaultMods, { recursive: true });
        fs.writeFileSync(path.join(defaultMods, 'FS25_Real.zip'), 'fake', 'utf8');
        fs.writeFileSync(
            path.join(root, 'gameSettings.xml'),
            `<gameSettings modsDirectoryOverride="${emptyOverride.replace(/\\/g, '/')}" />`,
            'utf8'
        );
        const emptyScore =
            scoreModsDirectory(emptyOverride) + (looksLikeModsDirectory(emptyOverride) ? 1000 : 0);
        const fullScore = scoreModsDirectory(defaultMods);
        expect(looksLikeModsDirectory(emptyOverride)).toBe(false);
        expect(looksLikeModsDirectory(defaultMods)).toBe(true);
        expect(fullScore).toBeGreaterThan(emptyScore);
        const candidates = resolveModsDirectoryCandidatesForRoot(root);
        expect(candidates).toContain(path.normalize(defaultMods));
    });
});
