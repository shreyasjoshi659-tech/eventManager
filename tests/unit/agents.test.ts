import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventInput, Plan, TaskList } from "@/lib/types";

const mockCallGeminiJson = vi.fn();

vi.mock("@/lib/agents/gemini", () => ({
  callGeminiJson: (...args: unknown[]) => mockCallGeminiJson(...args),
  isMockMode: () => true,
  getGeminiModel: () => "gemini-2.5-flash",
}));

import { runDevilsAdvocate } from "@/lib/agents/devilsAdvocate";
import { runMastermind } from "@/lib/agents/mastermind";
import { applyMockRefine, buildMockFinalReview, buildMockTasks } from "@/lib/agents/mock";
import { runWorkhorse } from "@/lib/agents/workhorse";
import { AgentError } from "@/lib/errors";

const sampleInput: EventInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

const sampleTasks: TaskList = {
  assumptions: ["Campus ground is free"],
  tasks: Array.from({ length: 5 }, (_, i) => ({
    id: `T${i + 1}`,
    title: `Task ${i + 1}`,
    assignee: "Workhorse" as const,
    goal: "Complete item",
    acceptance: ["Meets criteria"],
  })),
};

const samplePlan: Plan = {
  schedule: [
    {
      id: "S1",
      day: 1,
      start: "10:00",
      end: "12:00",
      title: "Opening",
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
      category: "Food & Refreshments",
      amount: 55200,
      rationale: "Lunch",
      isContingency: false,
      taskId: "T1",
    },
    {
      id: "B2",
      category: "Contingency Reserve",
      amount: 4800,
      rationale: "8% reserve",
      isContingency: true,
      taskId: "T2",
    },
  ],
  checklist: [
    {
      id: "C1",
      text: "Book food",
      phase: "2w_before",
      dueDate: "2027-01-10",
      owner: "Food Lead",
      budgetId: "B1",
      taskId: "T1",
    },
  ],
};

describe("agent modules with Gemini mocked", () => {
  beforeEach(() => {
    mockCallGeminiJson.mockReset();
  });

  it("Mastermind wraps user data in <user_event_data> and parses valid TaskList", async () => {
    mockCallGeminiJson.mockResolvedValueOnce(sampleTasks);
    const res = await runMastermind(sampleInput);
    expect(res.tasks).toHaveLength(5);
    const callArg = mockCallGeminiJson.mock.calls[0]?.[0] as {
      userPrompt: string;
      systemPrompt: string;
    };
    expect(callArg.userPrompt).toContain("<user_event_data>");
    expect(callArg.systemPrompt).toContain("SECURITY:");
  });

  it("Workhorse forwards revision issues and parses Plan", async () => {
    mockCallGeminiJson.mockResolvedValueOnce(samplePlan);
    const res = await runWorkhorse({
      input: sampleInput,
      tasks: sampleTasks,
      previousPlan: samplePlan,
      issues: [
        {
          id: "I1",
          severity: "high",
          category: "overspending",
          target: "budget.B1",
          problem: "Over budget",
          fix: "Cut ₹1,000",
          source: "rule",
        },
      ],
    });
    expect(res.budget).toHaveLength(2);
    const callArg = mockCallGeminiJson.mock.calls[0]?.[0] as { userPrompt: string };
    expect(callArg.userPrompt).toContain("Revision issues to fix:");
  });

  it("Devil's Advocate merges deterministic rule failures even if LLM returns APPROVED", async () => {
    mockCallGeminiJson.mockResolvedValueOnce({
      verdict: "APPROVED",
      issues: [],
      risks: [],
    });
    const res = await runDevilsAdvocate({
      input: sampleInput,
      tasks: sampleTasks,
      plan: samplePlan,
      ruleFailures: [
        {
          id: "RULE_BUDGET_SUM",
          rule: "budget_sum_exact",
          label: "Exact INR budget sum (±₹1)",
          category: "overspending",
          target: "budget",
          problem: "Over budget",
          fix: "Balance lines",
          severity: "high",
        },
      ],
    });
    expect(res.verdict).toBe("REVISE");
    expect(res.issues.some((i) => i.id === "RULE_BUDGET_SUM")).toBe(true);
  });

  it("propagates AgentError when Gemini fails validation twice", async () => {
    mockCallGeminiJson.mockRejectedValueOnce(new AgentError("Invalid JSON after retry"));
    await expect(runMastermind(sampleInput)).rejects.toThrow("Invalid JSON after retry");
  });

  it("handles mock refine commands (budget %, absolute ₹, start time, qualitative note) and tight budget risks", () => {
    expect(buildMockTasks(sampleInput, "Cut budget").tasks).toHaveLength(5);

    const cutPct = applyMockRefine(sampleInput, samplePlan, "Cut budget by 20%");
    expect(cutPct.updatedInput.budget).toBe(48000);

    const cutAbs = applyMockRefine(sampleInput, samplePlan, "Cut the budget to ₹50,000");
    expect(cutAbs.updatedInput.budget).toBe(50000);

    const shiftTime = applyMockRefine(sampleInput, samplePlan, "Start at 11:30 am");
    expect(shiftTime.updatedInput.startTime).toBe("11:30");

    const addItem = applyMockRefine(sampleInput, samplePlan, "Add a photo booth");
    expect(addItem.updatedPlan.checklist.some((c) => c.text.includes("photo booth"))).toBe(true);

    const tightReview = buildMockFinalReview({ ...sampleInput, budget: 5000, guests: 500 });
    expect(tightReview.risks[0]?.risk).toContain("Tight budget");
  });
});
