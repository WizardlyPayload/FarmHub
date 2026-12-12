import assert from "node:assert/strict";
import test from "node:test";
import { orchardMapFields } from "../src/sections/fleet-map/orchard-map-fields";

test("valid no-orchard export keeps Fleet map renderable", () => {
  assert.deepEqual(orchardMapFields({}), []);
  assert.deepEqual(orchardMapFields(undefined), []);
});

test("orchard outlines remain separate map shapes", () => {
  const fields = orchardMapFields([{
    id: "coffee-1", farmId: 1, fruitType: "COFFEE", rows: 2,
    outlines: [[[1, 1], [2, 1], [2, 2]], [[3, 3], [4, 3], [4, 4]]],
  }]);
  assert.equal(fields.length, 2);
  assert.deepEqual(fields.map((row) => row.id), ["orchard-coffee-1-0", "orchard-coffee-1-1"]);
  assert.ok(fields.every((row) => row.ownerFarmId === 1 && row.fruitType === "COFFEE"));
});
