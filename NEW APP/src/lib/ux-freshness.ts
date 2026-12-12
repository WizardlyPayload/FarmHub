import type { DashboardPayload } from "@/types/dashboard";
import { isLuaExportStale, LUA_EXPORT_STALE_MS } from "@/lib/connection-badge";

export type FreshnessConfidence = "live" | "held" | "cache";

export interface FreshnessView {
  sourceAt: string | null;
  source: string;
  isStale: boolean;
  staleReason: string | null;
  cacheUsedDueToFailure: boolean;
  confidence: FreshnessConfidence;
}

function asConfidence(value: unknown): FreshnessConfidence {
  if (value === "cache" || value === "held" || value === "live") return value;
  return "live";
}

function asFlag(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function validSourceTime(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  }
  if (typeof value !== "string") return null;
  const time = value.trim();
  return time && Number.isFinite(Date.parse(time)) ? time : null;
}

export function readFreshness(payload: DashboardPayload | null | undefined, nowMs = Date.now()): FreshnessView {
  const ts = payload?.dataTimestamps || {};
  const cacheUsedDueToFailure = asFlag(ts.cacheUsedDueToFailure);
  const confidence = cacheUsedDueToFailure ? "cache" : asConfidence(ts.confidence);
  const source = ts.source ? String(ts.source) : String(payload?.dataSource || "unknown");
  const sourceAt = validSourceTime(source === "xml_only" ? ts.lastXmlReceivedAt : ts.lastLuaReceivedAt);
  // The navbar ages a stopped game's last export locally. Section chips must use
  // the same deadline even when the API still serves its last complete snapshot.
  const timedOut = source !== "xml_only" && sourceAt != null && isLuaExportStale(
    sourceAt, nowMs, Number(ts.luaExportStaleMs) || LUA_EXPORT_STALE_MS,
  );
  const isStale = asFlag(ts.isStale) || cacheUsedDueToFailure || confidence !== "live" || source === "xml_only" || timedOut;
  return {
    sourceAt,
    source,
    isStale,
    staleReason: ts.staleReason ? String(ts.staleReason) : null,
    cacheUsedDueToFailure,
    confidence,
  };
}

export function formatFetchedAt(iso: string | null, locale = "en"): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleString(locale);
  } catch {
    return d.toISOString();
  }
}
