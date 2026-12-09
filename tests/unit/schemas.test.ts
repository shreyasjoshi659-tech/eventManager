import { describe, expect, it } from "vitest";
import {
  EventInputSchema,
  PlanSchema,
  RefineInputSchema,
  ReviewSchema,
  SseAgentDonePayloadSchema,
  SseAgentStartPayloadSchema,
  SseErrorPayloadSchema,
  SseFinalPayloadSchema,
  SseRulesCheckedPayloadSchema,
  SseSendBackPayloadSchema,
  TaskListSchema,
} from "@/lib/schemas";

const validInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

const validPlan = {
  schedule: [
    {
      id: "S1",
      day: 1,
      start: "10:00",
      end: "11:00",
      title: "Arrival",
      owner: "Volunteers",
      location: "Gate",
      note: "",
      hasCost: false,
      taskId: "T1",
    },
  ],
  budget: [
    {
      id: "B1",
      category: "Food",
      amount: 55200,
      rationale: "Meals",
      isContingency: false,
      taskId: "T1",
    },
    {
      id: "B2",
      category: "Contingency",
      amount: 4800,
      rationale: "8% reserve",
      isContingency: true,
      taskId: "T2",
    },
  ],
  checklist: [
    {
      id: "C1",
      text: "Confirm caterer",
      phase: "2w_before" as const,
      dueDate: "2027-01-10",
      owner: "Food Lead",
      budgetId: "B1",
      taskId: "T1",
    },
  ],
};

describe("strict Zod schemas (schemas/index.ts)", () => {
  it("accepts valid EventInput and applies defaults for optional fields", () => {
    const parsed = EventInputSchema.parse({
      eventType: "Workshop",
      date: "2027-02-01",
      budget: 1000,
      guests: 5,
    });
    expect(parsed.city).toBe("India");
    expect(parsed.startTime).toBe("10:00");
    expect(parsed.durationHours).toBe(6);
  });

  it("rejects out-of-range budget, guests, oversized strings, bad formats, and extra keys", () => {
    expect(EventInputSchema.safeParse({ ...validInput, budget: 999 }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, budget: 5000001 }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, guests: 4 }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, guests: 2001 }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, guests: 10.5 }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, eventType: "A" }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, eventType: "A".repeat(61) }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, notes: "N".repeat(301) }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, date: "24-01-2027" }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, startTime: "25:00" }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...validInput, extraKey: "evil" }).success).toBe(false);
  });

  it("enforces .strict() on TaskList, Plan, Review, and RefineInput", () => {
    const validTasks = {
      assumptions: ["Campus is free"],
      tasks: Array.from({ length: 5 }, (_, i) => ({
        id: `T${i + 1}`,
        title: `Task ${i + 1}`,
        assignee: "Workhorse",
        goal: "Goal",
        acceptance: ["Done"],
      })),
    };
    expect(TaskListSchema.safeParse(validTasks).success).toBe(true);
    expect(TaskListSchema.safeParse({ ...validTasks, extra: 1 }).success).toBe(false);
    expect(PlanSchema.safeParse({ ...validPlan, extra: 1 }).success).toBe(false);

    const validReview = {
      verdict: "APPROVED",
      issues: [],
      risks: [{ risk: "Rain", mitigation: "Tent" }],
    };
    expect(ReviewSchema.safeParse(validReview).success).toBe(true);
    expect(ReviewSchema.safeParse({ ...validReview, extra: true }).success).toBe(false);

    expect(
      RefineInputSchema.safeParse({
        input: validInput,
        currentPlan: validPlan,
        changeRequest: "Cut budget by 20%",
      }).success
    ).toBe(true);
    expect(
      RefineInputSchema.safeParse({
        input: validInput,
        currentPlan: validPlan,
        changeRequest: "ab",
      }).success
    ).toBe(false);
  });

  it("validates shared SSE contract schemas", () => {
    expect(SseAgentStartPayloadSchema.safeParse({ agent: "mastermind", round: 0 }).success).toBe(true);
    expect(
      SseAgentDonePayloadSchema.safeParse({
        agent: "workhorse",
        round: 1,
        summary: "Fixed issues",
        durationMs: 120,
      }).success
    ).toBe(true);
    expect(
      SseRulesCheckedPayloadSchema.safeParse({
        round: 0,
        passed: true,
        passedRules: ["Exact INR budget sum (±₹1)"],
        failures: [],
      }).success
    ).toBe(true);
    expect(
      SseSendBackPayloadSchema.safeParse({
        round: 1,
        maxRounds: 2,
        issues: [
          {
            id: "I1",
            severity: "high",
            category: "overspending",
            target: "budget.B2",
            problem: "Over budget",
            fix: "Cut cost",
            source: "rule",
          },
        ],
      }).success
    ).toBe(true);
    expect(SseErrorPayloadSchema.safeParse({ message: "Timeout", retryable: true }).success).toBe(true);
    expect(
      SseFinalPayloadSchema.safeParse({
        input: validInput,
        tasks: {
          assumptions: ["Free ground"],
          tasks: Array.from({ length: 5 }, (_, i) => ({
            id: `T${i + 1}`,
            title: `T${i + 1}`,
            assignee: "Workhorse",
            goal: "G",
            acceptance: ["A"],
          })),
        },
        plan: validPlan,
        review: { verdict: "APPROVED", issues: [], risks: [] },
        auditTrail: [],
        rounds: 0,
        issuesFixed: 0,
        passedRules: [],
        handoffs: [],
        diffs: [],
        timingsMs: { mastermind: 1, workhorse: 1, devil: 1, total: 3 },
        changedIds: [],
        mockMode: true,
      }).success
    ).toBe(true);
  });
});
