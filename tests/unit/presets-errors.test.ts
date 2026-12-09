import { describe, expect, it } from "vitest";
import {
  AgentError,
  AppError,
  OriginError,
  PayloadTooLargeError,
  RateLimitError,
  toErrorResponse,
  ValidationError,
} from "@/lib/errors";
import { DURATION_OPTIONS, EVENT_CHIPS, getPresets } from "@/lib/presets";
import { EventInputSchema } from "@/lib/schemas";

describe("presets and duration constants", () => {
  it("getPresets returns 4 presets whose inputs validate cleanly against EventInputSchema", () => {
    const presets = getPresets();
    expect(presets).toHaveLength(4);
    for (const preset of presets) {
      expect(EventInputSchema.safeParse(preset.input).success).toBe(true);
      expect(preset.badge).toContain("₹");
    }
    expect(EVENT_CHIPS).toContain("Other");
    expect(DURATION_OPTIONS.length).toBeGreaterThanOrEqual(6);
  });
});

describe("AppError hierarchy and toErrorResponse", () => {
  it("constructs all custom HTTP error types with expected status codes", async () => {
    const val = new ValidationError("Bad input", { budget: ["too low"] });
    expect(val.status).toBe(400);
    const valRes = toErrorResponse(val);
    expect(valRes.status).toBe(400);
    expect(await valRes.json()).toEqual({
      error: "Bad input",
      code: "VALIDATION_ERROR",
      issues: { budget: ["too low"] },
    });

    const rl = new RateLimitError("Slow down");
    const rlRes = toErrorResponse(rl);
    expect(rlRes.status).toBe(429);
    expect(await rlRes.json()).toEqual({ error: "Slow down", code: "RATE_LIMIT_EXCEEDED" });

    expect(new AgentError("Model err").status).toBe(502);
    expect(new PayloadTooLargeError().status).toBe(413);
    expect(new OriginError().status).toBe(403);
    expect(new AppError("teapot", 418, "TEAPOT").code).toBe("TEAPOT");
  });

  it("maps generic Error and unknown throwables without leaking stack traces", async () => {
    const errRes = toErrorResponse(new Error("Internal DB crash"));
    expect(errRes.status).toBe(500);
    expect(await errRes.json()).toEqual({
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
    });

    const unkRes = toErrorResponse("string failure");
    expect(unkRes.status).toBe(500);
  });
});
