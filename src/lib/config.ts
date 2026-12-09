/**
 * Central application constants and limits for Threefold (Agent Trio).
 */

export const MIN_BUDGET = 1_000;
export const MAX_BUDGET = 5_000_000;
export const MIN_GUESTS = 5;
export const MAX_GUESTS = 2_000;
export const MAX_EVENT_TYPE_CHARS = 60;
export const MAX_CITY_CHARS = 60;
export const MAX_NOTES_CHARS = 300;
export const MAX_CHANGE_REQUEST_CHARS = 300;

export const MAX_REVISION_ROUNDS = 2;
export const MAX_MODEL_CALLS_PER_PLAN = 6;
export const GEMINI_TIMEOUT_MS = 60_000;
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export const AGENT_TEMPERATURES = {
  mastermind: 0.4,
  workhorse: 0.7,
  devil: 0.2,
} as const;

export const AGENT_MAX_OUTPUT_TOKENS = {
  mastermind: 1200,
  workhorse: 2400,
  devil: 1200,
} as const;

export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 10;
export const MAX_REQUEST_BODY_BYTES = 64 * 1024;
export const PLAN_CACHE_TTL_MS = 10 * 60 * 1000;

export interface FoodBand {
  readonly minPerGuest: number;
  readonly maxPerGuest: number;
}

export const FOOD_BANDS: Readonly<Record<string, FoodBand>> = {
  "college fest": { minPerGuest: 70, maxPerGuest: 850 },
  workshop: { minPerGuest: 60, maxPerGuest: 750 },
  "birthday party": { minPerGuest: 140, maxPerGuest: 2500 },
  farewell: { minPerGuest: 150, maxPerGuest: 1800 },
  meetup: { minPerGuest: 45, maxPerGuest: 650 },
  default: { minPerGuest: 50, maxPerGuest: 2500 },
};

export const CONTINGENCY_MIN_PCT = 4.9;
export const CONTINGENCY_MAX_PCT = 10.1;
export const BUDGET_SUM_TOLERANCE_INR = 1;
