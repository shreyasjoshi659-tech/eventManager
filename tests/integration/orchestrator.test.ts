import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";
import { runAgentTrioStream, type AgentDependencies } from "@/lib/agents/orchestrator";
import {
  SseAgentDonePayloadSchema,
  SseAgentStartPayloadSchema,
  SseErrorPayloadSchema,
  SseFinalPayloadSchema,
  SseRulesCheckedPayloadSchema,
  SseSendBackPayloadSchema,
} from "@/lib/schemas";
import type { EventInput, FinalPlanPayload, Plan, TaskList } from "@/lib/types";
import { clearPlanCache } from "@/lib/utils/cache";

const collegeFest: EventInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

function makeTasks(): TaskList {
  return {
    assumptions: ["Free campus venue"],
    tasks: Array.from({ length: 5 }, (_, i) => ({
      id: `T${i + 1}`,
      title: `Task ${i + 1}`,
      assignee: "Workhorse" as const,
      goal: "Execute",
      acceptance: ["Verified"],
    })),
  };
}

function makeGoodPlan(input: EventInput): Plan {
  return {
    schedule: buildBalancedSchedule(input),
    budget: buildBalancedBudget(input),
    checklist: buildBalancedChecklist(input),
  };
}

describe("orchestrator integration & SSE contracts", () => {
  beforeEach(() => {
    clearPlanCache();
  });

  it("approves on round 0 in happy path and caches identical EventInput for 10 min", async () => {
    const events: { name: string; data: unknown }[] = [];
    const deps: AgentDependencies = {
      mockMode: false,
      sleepMs: 0,
      runMastermind: vi.fn().mockResolvedValue(makeTasks()),
      runWorkhorse: vi.fn().mockResolvedValue(makeGoodPlan(collegeFest)),
      runDevilsAdvocate: vi.fn().mockResolvedValue({
        verdict: "APPROVED",
        issues: [],
        risks: [{ risk: "Rain", mitigation: "Hall backup" }],
      }),
    };

    await runAgentTrioStream({
      input: collegeFest,
      emit: (name, data) => events.push({ name, data }),
      deps,
    });

    expect(events.map((e) => e.name)).toEqual([
      "agent_start",
      "agent_done",
      "agent_start",
      "agent_done",
      "rules_checked",
      "agent_start",
      "agent_done",
      "final",
    ]);

    const finalEv = events.find((e) => e.name === "final")?.data as FinalPlanPayload;
    expect(SseFinalPayloadSchema.safeParse(finalEv).success).toBe(true);
    expect(finalEv.rounds).toBe(0);
    expect(finalEv.cached).toBe(false);

    // Second identical call hits 10-minute cache with 0 model calls
    const cachedEvents: { name: string; data: unknown }[] = [];
    await runAgentTrioStream({
      input: collegeFest,
      emit: (name, data) => cachedEvents.push({ name, data }),
      deps,
    });
    expect(deps.runMastermind).toHaveBeenCalledTimes(1);
    const cachedFinal = cachedEvents.find((e) => e.name === "final")?.data as FinalPlanPayload;
    expect(cachedFinal.cached).toBe(true);
  });

  it("sends back in round 0, skips Devil LLM on round 1 when rule-only issues are resolved, and emits diffs", async () => {
    const events: { name: string; data: unknown }[] = [];
    const good = makeGoodPlan(collegeFest);
    const bad: Plan = {
      ...good,
      budget: good.budget.map((b) => (b.id === "B2" ? { ...b, amount: b.amount + 3200 } : b)),
    };

    const runWorkhorse = vi.fn().mockResolvedValueOnce(bad).mockResolvedValueOnce(good);
    const runDevilsAdvocate = vi.fn().mockResolvedValueOnce({
      verdict: "REVISE",
      issues: [
        {
          id: "RULE_BUDGET_SUM",
          severity: "high",
          category: "overspending",
          target: "budget",
          problem: "Over budget by ₹3,200",
          fix: "Cut lighting",
          source: "rule",
        },
      ],
      risks: [],
    });

    await runAgentTrioStream({
      input: collegeFest,
      emit: (name, data) => events.push({ name, data }),
      deps: {
        mockMode: false,
        sleepMs: 0,
        runMastermind: vi.fn().mockResolvedValue(makeTasks()),
        runWorkhorse,
        runDevilsAdvocate,
      },
    });

    expect(runWorkhorse).toHaveBeenCalledTimes(2);
    // Skipped Devil LLM on round 1 because all rule checks passed and round 0 had rule-only issues
    expect(runDevilsAdvocate).toHaveBeenCalledTimes(1);
    expect(events.some((e) => e.name === "send_back")).toBe(true);

    const finalEv = events.find((e) => e.name === "final")?.data as FinalPlanPayload;
    expect(finalEv.rounds).toBe(1);
    expect(finalEv.issuesFixed).toBe(1);
    expect(finalEv.diffs).toHaveLength(1);
  });

  it("stops after max 2 revision rounds on persistent failure, ships open risks, and never exceeds 6 model calls", async () => {
    const events: { name: string; data: unknown }[] = [];
    const good = makeGoodPlan(collegeFest);
    const bad: Plan = {
      ...good,
      budget: good.budget.map((b) => (b.id === "B2" ? { ...b, amount: b.amount + 5000 } : b)),
    };

    const runMastermind = vi.fn().mockResolvedValue(makeTasks());
    const runWorkhorse = vi.fn().mockResolvedValue(bad);
    const runDevilsAdvocate = vi.fn().mockResolvedValue({
      verdict: "REVISE",
      issues: [
        {
          id: "CRITIC_1",
          severity: "high",
          category: "overspending",
          target: "budget.B2",
          problem: "Persistent overspend",
          fix: "Drop stage rig",
          source: "critic",
        },
      ],
      risks: [],
    });

    await runAgentTrioStream({
      input: collegeFest,
      emit: (name, data) => events.push({ name, data }),
      deps: {
        mockMode: false,
        sleepMs: 0,
        runMastermind,
        runWorkhorse,
        runDevilsAdvocate,
      },
    });

    const totalCalls =
      runMastermind.mock.calls.length +
      runWorkhorse.mock.calls.length +
      runDevilsAdvocate.mock.calls.length;
    expect(totalCalls).toBeLessThanOrEqual(6);

    const finalEv = events.find((e) => e.name === "final")?.data as FinalPlanPayload;
    expect(finalEv.rounds).toBe(2);
    expect(finalEv.auditTrail.some((a) => a.status === "open_risk")).toBe(true);
    expect(finalEv.review.risks.length).toBeGreaterThan(0);
  });

  it("validates every SSE payload contract in mock mode across college fest, workshop, and birthday party", async () => {
    const presets: EventInput[] = [
      collegeFest,
      { ...collegeFest, eventType: "Workshop", budget: 24000, guests: 40, city: "Pune", durationHours: 6 },
      { ...collegeFest, eventType: "Birthday party", budget: 22500, guests: 25, city: "Mumbai", durationHours: 4 },
    ];

    for (const preset of presets) {
      const events: { name: string; data: unknown }[] = [];
      await runAgentTrioStream({
        input: preset,
        emit: (name, data) => events.push({ name, data }),
        deps: {
          mockMode: true,
          sleepMs: 0,
          runMastermind: vi.fn(),
          runWorkhorse: vi.fn(),
          runDevilsAdvocate: vi.fn(),
        },
      });

      for (const ev of events) {
        if (ev.name === "agent_start") expect(SseAgentStartPayloadSchema.safeParse(ev.data).success).toBe(true);
        if (ev.name === "agent_done") expect(SseAgentDonePayloadSchema.safeParse(ev.data).success).toBe(true);
        if (ev.name === "rules_checked") expect(SseRulesCheckedPayloadSchema.safeParse(ev.data).success).toBe(true);
        if (ev.name === "send_back") expect(SseSendBackPayloadSchema.safeParse(ev.data).success).toBe(true);
        if (ev.name === "final") expect(SseFinalPayloadSchema.safeParse(ev.data).success).toBe(true);
      }
    }
  });

  it("emits retryable=false error event when aborted by user", async () => {
    const controller = new AbortController();
    controller.abort();
    const events: { name: string; data: unknown }[] = [];

    await runAgentTrioStream({
      input: collegeFest,
      emit: (name, data) => events.push({ name, data }),
      signal: controller.signal,
    });

    const errEv = events.find((e) => e.name === "error")?.data;
    expect(SseErrorPayloadSchema.safeParse(errEv).success).toBe(true);
    expect((errEv as { retryable: boolean }).retryable).toBe(false);
  });
});
