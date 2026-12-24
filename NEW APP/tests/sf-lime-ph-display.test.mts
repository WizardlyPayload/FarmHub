import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { phTone } from "../src/lib/realisticFarming/land";

// Tina, Ally B1D-R4 (R10), Riverbend Field 3 wheat with Soil Fertilizer 2.6.0.3:
// game Soil Monitor pH 7.2 "Fair" and Field Info "Needs: P, pH" plus the base-game "Needs lime" line.
// The app showed the pH bar green and no lime status at all.

test("pH above Soil Fertilizer's 6.0-7.0 band is not shown as good", () => {
  assert.equal(phTone(7.2), "fair");
  assert.equal(phTone(5.8), "fair");
});

test("pH inside Soil Fertilizer's band stays good", () => {
  assert.equal(phTone(6.0), "good");
  assert.equal(phTone(6.5), "good");
  assert.equal(phTone(7.0), "good");
});

test("pH far outside the band is poor", () => {
  assert.equal(phTone(7.8), "poor");
  assert.equal(phTone(5.2), "poor");
  assert.equal(phTone(null), "unknown");
});

test("Soil Fertilizer field cards still show the base-game lime need", () => {
  const src = readFileSync(new URL("../src/sections/fields/FieldCard.tsx", import.meta.url), "utf8");
  assert.match(src, /const soilNeedsBaseLime = vanillaSoilNeedsLime\(displayField, gameSettings\);/);
  assert.match(src, /rfSoilActive && soilNeedsBaseLime \?/);
});
