import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/config";

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
}

export interface RateLimitStore {
  consume(ip: string): Promise<RateLimitResult>;
  reset(): Promise<void>;
}

const memoryBuckets = new Map<string, number[]>();

/**
 * In-memory sliding-window rate limiter (10 plans/IP/hour).
 * Suitable for single-instance Cloud Run (min/max instances = 1) or tests;
 * swap with Redis/Upstash by setting UPSTASH_REDIS_REST_URL.
 */
export const memoryRateLimitStore: RateLimitStore = {
  async consume(ip: string): Promise<RateLimitResult> {
    const now = Date.now();
    const recent = (memoryBuckets.get(ip) ?? []).filter(
      (ts) => now - ts < RATE_LIMIT_WINDOW_MS
    );
    if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
      memoryBuckets.set(ip, recent);
      return { allowed: false, remaining: 0 };
    }
    recent.push(now);
    memoryBuckets.set(ip, recent);
    return {
      allowed: true,
      remaining: RATE_LIMIT_MAX_REQUESTS - recent.length,
    };
  },
  async reset(): Promise<void> {
    memoryBuckets.clear();
  },
};

/** Checks whether the given IP is within the hourly rate limit. */
export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  return memoryRateLimitStore.consume(ip);
}

/** Resets in-memory rate limit buckets (primarily for test isolation). */
export async function resetRateLimits(): Promise<void> {
  await memoryRateLimitStore.reset();
}

/** Extracts client IP from forwarded headers with a safe fallback. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "local";
  }
  return request.headers.get("x-real-ip") ?? "local";
}
