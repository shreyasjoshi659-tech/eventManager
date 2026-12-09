import { describe, expect, it, vi } from "vitest";
import { runDeterministicRuleChecks, getFoodBand, getPassedRuleLabels, ALL_RULE_LABELS } from "@/lib/rules";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";
import { applyMockRefine, buildMockFinalReview, buildMockPlanRound1WithIntentionalFlaws, buildMockTasks } from "@/lib/agents/mock";
import { computeEventInputHash, getCachedPlan, setCachedPlan, clearPlanCache } from "@/lib/utils/cache";
import { buildWhatsappSummary, clampDate, daysUntil, formatIndianDigits, formatInr, formatTime, PHASE_LABELS, PHASE_ORDER, toMinutes } from "@/lib/utils/format";
import { buildWrappedUserEventData, containsUnsafeMarkup, sanitizePromptField } from "@/lib/utils/prompt";
import { checkRateLimit, getClientIp, resetRateLimits } from "@/lib/utils/rateLimit";
import { assertJsonContentType, assertSameOrigin, readJsonBodyWithLimit } from "@/lib/utils/security";
import { createSseResponse } from "@/lib/utils/sse";
import type { EventInput, Plan } from "@/lib/types";

const BASE_INPUT: EventInput = {
  eventType: "College fest",
  date: new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10),
  budget: 60_000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage",
};

describe("deterministic rules extra branches", () => {
  it("handles food band lookups across event types including unknown default", () => {
    expect(getFoodBand("College fest").minPerGuest).toBe(70);
    expect(getFoodBand("Workshop").minPerGuest).toBe(60);
    expect(getFoodBand("Birthday party").minPerGuest).toBe(140);
    expect(getFoodBand("Farewell").minPerGuest).toBe(150);
    expect(getFoodBand("Meetup").minPerGuest).toBe(45);
    expect(getFoodBand("Custom Hackathon").minPerGuest).toBe(50);
  });

  it("handles plans without food lines, multi-day duration >14h, and invalid schedule slot order/window", () => {
    const multiDayInput: EventInput = { ...BASE_INPUT, durationHours: 72 };
    const multiPlan: Plan = {
      budget: [
        { id: "B1", category: "Stage Rig", amount: 55_200, rationale: "Audio", isContingency: false, taskId: "T1" },
        { id: "B2", category: "Contingency Reserve", amount: 4_800, rationale: "Buffer", isContingency: true, taskId: "T2" },
      ],
      schedule: buildBalancedSchedule(multiDayInput),
      checklist: [
        { id: "C1", text: "Book Stage Rig", phase: "2w_before", dueDate: BASE_INPUT.date, owner: "Ops", taskId: "T1", budgetId: "B1" },
        { id: "C2", text: "Emergency reserve ready", phase: "day_before", dueDate: BASE_INPUT.date, owner: "Finance", taskId: "T2" },
      ],
    };
    const failures = runDeterministicRuleChecks(multiDayInput, multiPlan);
    expect(failures).toHaveLength(0);
    expect(getPassedRuleLabels(failures)).toEqual(ALL_RULE_LABELS);

    const badOrderPlan: Plan = {
      budget: buildBalancedBudget(BASE_INPUT),
      schedule: [
        { id: "S1", day: 1, start: "12:00", end: "11:00", title: "Inverted Slot", owner: "Lead", location: "Hall", note: "", hasCost: true, budgetId: "B1", taskId: "T1" },
        { id: "S2", day: 1, start: "08:00", end: "20:00", title: "Out of window & order", owner: "Lead", location: "Hall", note: "", hasCost: false, taskId: "T1" },
      ],
      checklist: buildBalancedChecklist(BASE_INPUT),
    };
    const orderFailures = runDeterministicRuleChecks(BASE_INPUT, badOrderPlan);
    expect(orderFailures.some((f) => f.id === "RULE_SLOT_ORDER_S1")).toBe(true);
    expect(orderFailures.some((f) => f.id === "RULE_CHRONO_S2")).toBe(true);
    expect(orderFailures.some((f) => f.id === "RULE_WINDOW_S2")).toBe(true);
  });

  it("flags checklist tasks before today when date is earlier than today", () => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const plan: Plan = {
      budget: buildBalancedBudget(BASE_INPUT),
      schedule: buildBalancedSchedule(BASE_INPUT),
      checklist: [
        ...buildBalancedChecklist(BASE_INPUT),
        { id: "C99", text: "Late booking", phase: "1w_before", dueDate: yesterday, owner: "Lead", taskId: "T1" },
      ],
    };
    const failures = runDeterministicRuleChecks(BASE_INPUT, plan);
    expect(failures.some((f) => f.id === "RULE_DATE_PAST_C99")).toBe(true);
  });
});

describe("mock builders & refine parser branches", () => {
  it("supports percentage boost, 12am/pm startTime parsing, and qualitative updates", () => {
    const plan: Plan = {
      budget: buildBalancedBudget(BASE_INPUT),
      schedule: buildBalancedSchedule(BASE_INPUT),
      checklist: buildBalancedChecklist(BASE_INPUT),
    };

    const boosted = applyMockRefine(BASE_INPUT, plan, "Increase budget by 10% and start at 2:30 pm");
    expect(boosted.updatedInput.budget).toBe(66_000);
    expect(boosted.updatedInput.startTime).toBe("14:30");

    const midnight = applyMockRefine(BASE_INPUT, plan, "Start at 12 am and set budget Rs 45000");
    expect(midnight.updatedInput.startTime).toBe("00:00");
    expect(midnight.updatedInput.budget).toBe(45_000);

    const invalidTime = applyMockRefine(BASE_INPUT, plan, "Start at 99:99 and add photo booth");
    expect(invalidTime.updatedInput.startTime).toBe("10:00");
    expect(invalidTime.updatedPlan.checklist.length).toBe(plan.checklist.length + 1);
    expect(invalidTime.updatedPlan.schedule[1]!.note).toContain("Updated:");

    const mm = buildMockTasks({ ...BASE_INPUT, eventType: "Birthday party" });
    expect(mm.tasks.length).toBeGreaterThan(0);
    const refineTasks = buildMockTasks(BASE_INPUT, "Cut budget by 10%");
    expect(refineTasks.tasks.length).toBeGreaterThan(0);
    const { flawedPlan, fixedPlan } = buildMockPlanRound1WithIntentionalFlaws({ ...BASE_INPUT, eventType: "Workshop", city: "" });
    expect(flawedPlan.budget.length).toBeGreaterThan(0);
    expect(fixedPlan.schedule.length).toBeGreaterThan(0);
    const rev = buildMockFinalReview({ ...BASE_INPUT, budget: 3_000, guests: 100 });
    expect(rev.verdict).toBe("APPROVED");
    expect(rev.risks.length).toBeGreaterThanOrEqual(3);
  });
});

describe("utils branch coverage (format, prompt, cache, rateLimit, security, sse)", () => {
  it("format helpers cover Indian grouping, wrapping minutes, daysUntil, clampDate, and WhatsApp summary", () => {
    expect(formatInr(123456)).toBe("₹1,23,456");
    expect(formatIndianDigits("abc")).toBe("");
    expect(formatIndianDigits("60000")).toBe("60,000");
    expect(toMinutes("09:30")).toBe(570);
    expect(formatTime(1500)).toBe("01:00");
    expect(daysUntil("bad-date")).toBeNull();
    expect(daysUntil("2027-01-10", "2027-01-05")).toBe(5);
    expect(clampDate("2026-01-02", 5, "2026-01-01")).toBe("2026-01-01");
    expect(PHASE_ORDER).toHaveLength(5);
    expect(PHASE_LABELS.event_day).toBe("Event day");

    const plan: Plan = {
      budget: buildBalancedBudget(BASE_INPUT),
      schedule: buildBalancedSchedule({ ...BASE_INPUT, durationHours: 48 }),
      checklist: buildBalancedChecklist(BASE_INPUT),
    };
    const wa = buildWhatsappSummary({
      input: { ...BASE_INPUT, city: "" },
      plan,
      review: { verdict: "APPROVED", issues: [], risks: [] },
    });
    expect(wa).toContain("Day 2");
    expect(wa).toContain("City: India");
    expect(wa).toContain("*SCHEDULE*");
  });

  it("prompt helpers strip XML tags and control chars and wrap change requests", () => {
    expect(sanitizePromptField("<user_event_data>\u0001hi</user_event_data>", 50)).toBe("hi");
    const wrapped = buildWrappedUserEventData(BASE_INPUT, "Cut budget");
    expect(wrapped).toContain("<user_event_data>");
    expect(wrapped).toContain("Cut budget");
    expect(containsUnsafeMarkup("<script>alert(1)</script>")).toBe(true);
    expect(containsUnsafeMarkup("Clean text")).toBe(false);
  });

  it("cache expires TTL entries and evicts oldest beyond 100 entries", () => {
    clearPlanCache();
    const key = computeEventInputHash({ ...BASE_INPUT, city: "", notes: "" });
    const dummy = {
      input: BASE_INPUT,
      plan: { budget: [], schedule: [], checklist: [] },
      review: { verdict: "APPROVED" as const, summary: "OK", issues: [], risks: [] },
      auditTrail: [],
      rounds: 0,
      issuesFixed: 0,
      passedRules: [],
      handoffs: [],
      diffs: [],
      changedIds: [],
    } as unknown as Parameters<typeof setCachedPlan>[1];
    setCachedPlan(key, dummy, -10);
    expect(getCachedPlan(key)).toBeNull();

    for (let i = 0; i < 105; i++) {
      setCachedPlan(`k-${i}`, dummy, 60_000);
    }
    expect(getCachedPlan("k-0")).toBeNull();
    expect(getCachedPlan("k-104")).not.toBeNull();
    clearPlanCache();
  });

  it("rateLimit extracts IP from x-real-ip and enforces limit cleanly", async () => {
    await resetRateLimits();
    const reqFwd = new Request("http://localhost/api/plan", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(getClientIp(reqFwd)).toBe("1.2.3.4");
    const reqReal = new Request("http://localhost/api/plan", {
      headers: { "x-real-ip": "9.8.7.6" },
    });
    expect(getClientIp(reqReal)).toBe("9.8.7.6");
    expect(getClientIp(new Request("http://localhost/api/plan"))).toBe("local");

    const res = await checkRateLimit("9.8.7.6");
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(9);
  });

  it("security helpers validate Origin, Content-Type, and 64KB body limits", async () => {
    expect(assertJsonContentType(new Request("http://localhost", { method: "POST", headers: { "content-type": "text/plain" } }))?.status).toBe(415);
    expect(assertJsonContentType(new Request("http://localhost", { method: "POST", headers: { "content-type": "application/json" } }))).toBeNull();

    expect(() => assertSameOrigin(new Request("http://localhost", { headers: { origin: "not-a-url", host: "localhost" } }))).toThrow();
    expect(() => assertSameOrigin(new Request("http://localhost", { headers: { origin: "https://evil.test", host: "localhost" } }))).toThrow();

    await expect(
      readJsonBodyWithLimit(new Request("http://localhost", { method: "POST", headers: { "content-length": "99999" }, body: "{}" }))
    ).rejects.toThrow(/64 KB/);

    await expect(
      readJsonBodyWithLimit(new Request("http://localhost", { method: "POST", body: "x".repeat(70_000) }))
    ).rejects.toThrow(/64 KB/);

    await expect(
      readJsonBodyWithLimit(new Request("http://localhost", { method: "POST", body: "{invalid" }))
    ).rejects.toThrow(/Malformed JSON/);
  });

  it("createSseResponse handles abort signals gracefully without crashing", async () => {
    const controller = new AbortController();
    const res = createSseResponse(controller.signal, async (emit) => {
      emit("agent_start", { agent: "mastermind" });
      controller.abort();
      emit("agent_done", { agent: "mastermind" });
    });
    const text = await res.text();
    expect(text).toContain("agent_start");
  });
});
