import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Ally B1D-R1: the box ticked but no unowned field ever appeared, because the app server
// keeps only player-farm fields. Withdrawn for 5.4.0 until the server and screens are fixed.
test("Fields page offers no Include unowned fields option", () => {
  const src = readFileSync(new URL("../src/sections/fields/FieldsSection.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /fields\.includeUnowned"|toggleIncludeUnowned|readIncludeUnownedPref/);
  assert.match(src, /const includeUnowned = false;/);
});
