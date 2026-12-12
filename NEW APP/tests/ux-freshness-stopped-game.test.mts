import assert from "node:assert/strict";
import { test } from "node:test";
import { readFreshness } from "../src/lib/ux-freshness";
import type { DashboardPayload } from "../src/types/dashboard";

test("a stopped game's complete snapshot loses its Live section label at the navbar deadline", () => {
  const exportAt = "2026-12-12T14:51:27.673Z";
  const payload = {
    dataSource: "lua+savegame_xml",
    dataTimestamps: {
      lastLuaReceivedAt: exportAt,
      luaExportStaleMs: 90_000,
      isStale: false,
      confidence: "live",
    },
  } as DashboardPayload;

  assert.equal(readFreshness(payload, Date.parse(exportAt) + 89_999).isStale, false);
  const stopped = readFreshness(payload, Date.parse(exportAt) + 90_001);
  assert.equal(stopped.isStale, true);
  assert.equal(stopped.sourceAt, exportAt);
  assert.equal(stopped.confidence, "live");
});
