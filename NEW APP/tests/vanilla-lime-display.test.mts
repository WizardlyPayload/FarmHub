import assert from "node:assert/strict";
import test from "node:test";
import { vanillaSoilNeedsLime } from "../src/sections/fields/field-helpers";

// Tina, Ally B1D-R1: wheat ready to harvest, FS25 "Needs lime", export limeLevel low but
// needsLime=false (the mod clears the suggestion past growth stage 3). Page said "Lime OK".
test("grown crop on acidic soil shows lime needed from the soil level", () => {
  assert.equal(vanillaSoilNeedsLime({ fruitType: "WHEAT", growthState: 8, needsLime: false, limeLevel: 0, limeText: "Needed" }), true);
});

test("limed soil reads OK", () => {
  assert.equal(vanillaSoilNeedsLime({ needsLime: false, limeLevel: 1 }), false);
});

test("lime switched off in game settings never shows needed", () => {
  assert.equal(vanillaSoilNeedsLime({ needsLime: false, limeLevel: 0 }, { limeRequired: false }), false);
});

test("falls back to the export flag when no soil level is exported", () => {
  assert.equal(vanillaSoilNeedsLime({ needsLime: true }), true);
  assert.equal(vanillaSoilNeedsLime({ needsLime: false, limeLevel: null }), false);
});
