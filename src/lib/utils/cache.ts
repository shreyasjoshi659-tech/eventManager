import { createHash } from "node:crypto";
import { PLAN_CACHE_TTL_MS } from "@/lib/config";
import type { EventInput, FinalPlanPayload } from "@/lib/types";

interface CacheEntry {
  readonly expiresAt: number;
  readonly payload: FinalPlanPayload;
}

const planCache = new Map<string, CacheEntry>();

/** Computes deterministic SHA-256 cache key for an EventInput. */
export function computeEventInputHash(input: EventInput): string {
  const canonical = JSON.stringify({
    eventType: input.eventType.trim().toLowerCase(),
    date: input.date,
    budget: input.budget,
    guests: input.guests,
    city: (input.city || "India").trim().toLowerCase(),
    startTime: input.startTime || "10:00",
    durationHours: input.durationHours ?? 6,
    notes: (input.notes || "").trim().toLowerCase(),
  });
  return createHash("sha256").update(canonical).digest("hex");
}

/** Reads a cached final plan if present and unexpired. */
export function getCachedPlan(key: string): FinalPlanPayload | null {
  const entry = planCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    planCache.delete(key);
    return null;
  }
  return entry.payload;
}

/** Stores a verified final plan in memory for 10 minutes. */
export function setCachedPlan(
  key: string,
  payload: FinalPlanPayload,
  ttlMs = PLAN_CACHE_TTL_MS
): void {
  if (planCache.size >= 100) {
    const oldestKey = planCache.keys().next().value;
    if (oldestKey) planCache.delete(oldestKey);
  }
  planCache.set(key, {
    expiresAt: Date.now() + ttlMs,
    payload,
  });
}

/** Clears the in-memory plan cache (used in tests). */
export function clearPlanCache(): void {
  planCache.clear();
}
