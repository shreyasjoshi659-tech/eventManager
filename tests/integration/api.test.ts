import { beforeEach, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getPlan, POST as postPlan } from "@/app/api/plan/route";
import { GET as getRefine, POST as postRefine } from "@/app/api/refine/route";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";
import type { EventInput } from "@/lib/types";
import { clearPlanCache } from "@/lib/utils/cache";
import { resetRateLimits } from "@/lib/utils/rateLimit";

const validInput: EventInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

function makeJsonReq(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API routes (/api/health, /api/plan, /api/refine)", () => {
  beforeEach(async () => {
    clearPlanCache();
    await resetRateLimits();
    process.env.MOCK_AGENTS = "1";
  });

  it("GET /api/health returns 200 status metadata", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; mockMode: boolean };
    expect(json.status).toBe("ok");
    expect(json.mockMode).toBe(true);
  });

  it("POST /api/plan streams SSE events through final approved plan", async () => {
    const res = await postPlan(makeJsonReq("http://localhost:3000/api/plan", validInput));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const text = await res.text();
    expect(text).toContain("event: agent_start");
    expect(text).toContain("event: send_back");
    expect(text).toContain("event: final");
  });

  it("POST /api/refine applies changes and re-runs deterministic rule checks", async () => {
    const currentPlan = {
      schedule: buildBalancedSchedule(validInput),
      budget: buildBalancedBudget(validInput),
      checklist: buildBalancedChecklist(validInput),
    };
    const res = await postRefine(
      makeJsonReq("http://localhost:3000/api/refine", {
        input: validInput,
        currentPlan,
        changeRequest: "Cut the budget to ₹50,000",
      })
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("event: rules_checked");
    expect(text).toContain("event: final");
    expect(text).toContain("50000");
  });

  it("returns 405 on GET, 415 on non-JSON, 403 on foreign Origin, 400 on bad input, and 429 on rate limit", async () => {
    expect((await getPlan()).status).toBe(405);
    expect((await getRefine()).status).toBe(405);

    const wrongType = await postPlan(
      new Request("http://localhost:3000/api/plan", {
        method: "POST",
        headers: { "Content-Type": "text/plain", host: "localhost:3000" },
        body: JSON.stringify(validInput),
      })
    );
    expect(wrongType.status).toBe(415);

    const foreignOrigin = await postPlan(
      makeJsonReq("http://localhost:3000/api/plan", validInput, {
        origin: "https://evil.example.com",
      })
    );
    expect(foreignOrigin.status).toBe(403);

    const badInput = await postPlan(
      makeJsonReq("http://localhost:3000/api/plan", { eventType: "X" })
    );
    expect(badInput.status).toBe(400);

    await resetRateLimits();
    for (let i = 0; i < 10; i++) {
      const ok = await postPlan(makeJsonReq("http://localhost:3000/api/plan", validInput));
      expect(ok.status).toBe(200);
    }
    const blocked = await postPlan(makeJsonReq("http://localhost:3000/api/plan", validInput));
    expect(blocked.status).toBe(429);
  });

  it("closes SSE stream cleanly when request signal aborts", async () => {
    const controller = new AbortController();
    const req = new Request("http://localhost:3000/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json", host: "localhost:3000" },
      body: JSON.stringify(validInput),
      signal: controller.signal,
    });
    const res = await postPlan(req);
    controller.abort();
    expect(res.status).toBe(200);
    await res.text();
  });
});
