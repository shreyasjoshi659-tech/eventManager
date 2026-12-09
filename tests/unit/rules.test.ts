import { describe, expect, it } from "vitest";
import {
  ALL_RULE_LABELS,
  getFoodBand,
  getPassedRuleLabels,
  runDeterministicRuleChecks,
} from "@/lib/rules";
import type { EventInput, Plan } from "@/lib/types";

const TODAY = "2026-12-09";

const baseInput: EventInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

function makeValidPlan(): Plan {
  return {
    schedule: [
      {
        id: "S1",
        day: 1,
        start: "10:00",
        end: "11:00",
        title: "Registration",
        owner: "Volunteers",
        location: "Main Gate",
        note: "",
        hasCost: false,
        taskId: "T1",
      },
      {
        id: "S2",
        day: 1,
        start: "11:00",
        end: "13:00",
        title: "Main Stage",
        owner: "Stage Lead",
        location: "Auditorium",
        note: "",
        hasCost: true,
        budgetId: "B2",
        taskId: "T2",
      },
      {
        id: "S3",
        day: 1,
        start: "13:00",
        end: "14:00",
        title: "Veg Lunch",
        owner: "Food Lead",
        location: "Courtyard",
        note: "",
        hasCost: true,
        budgetId: "B1",
        taskId: "T3",
      },
    ],
    budget: [
      {
        id: "B1",
        category: "Food & Catering",
        amount: 24000,
        rationale: "₹160 × 150 guests",
        isContingency: false,
        taskId: "T3",
      },
      {
        id: "B2",
        category: "Sound, DJ & Lighting",
        amount: 18000,
        rationale: "PA + stage lights",
        isContingency: false,
        taskId: "T2",
      },
      {
        id: "B3",
        category: "Decor & Badges",
        amount: 13200,
        rationale: "Printing + backdrop",
        isContingency: false,
        taskId: "T4",
      },
      {
        id: "B4",
        category: "Contingency Reserve",
        amount: 4800,
        rationale: "8% safety buffer",
        isContingency: true,
        taskId: "T5",
      },
    ],
    checklist: [
      {
        id: "C1",
        text: "Book food & catering",
        phase: "2w_before",
        dueDate: "2027-01-10",
        owner: "Food Lead",
        budgetId: "B1",
        taskId: "T3",
      },
      {
        id: "C2",
        text: "Book sound & DJ",
        phase: "2w_before",
        dueDate: "2027-01-10",
        owner: "Tech Lead",
        budgetId: "B2",
        taskId: "T2",
      },
      {
        id: "C3",
        text: "Print badges and decor",
        phase: "1w_before",
        dueDate: "2027-01-17",
        owner: "Design Lead",
        budgetId: "B3",
        taskId: "T4",
      },
      {
        id: "C4",
        text: "Brief volunteers",
        phase: "day_before",
        dueDate: "2027-01-23",
        owner: "Coordinator",
        taskId: "T1",
      },
    ],
  };
}

describe("deterministic rule checks (rules/index.ts)", () => {
  it("passes a fully compliant plan with zero failures and returns all 9 passed rules", () => {
    const plan = makeValidPlan();
    const failures = runDeterministicRuleChecks(baseInput, plan, TODAY);
    expect(failures).toHaveLength(0);
    expect(getPassedRuleLabels(failures)).toEqual([...ALL_RULE_LABELS]);
  });

  it("allows budget sum drift within ±₹1 and rejects ₹2 drift", () => {
    const withinOne = makeValidPlan();
    withinOne.budget[2]!.amount += 1;
    expect(runDeterministicRuleChecks(baseInput, withinOne, TODAY)).toHaveLength(0);

    const overTwo = makeValidPlan();
    overTwo.budget[2]!.amount += 2;
    const failures = runDeterministicRuleChecks(baseInput, overTwo, TODAY);
    expect(failures.some((f) => f.rule === "budget_sum_exact" && f.category === "overspending")).toBe(true);

    const under = makeValidPlan();
    under.budget[2]!.amount -= 500;
    const underFailures = runDeterministicRuleChecks(baseInput, under, TODAY);
    expect(underFailures.some((f) => f.rule === "budget_sum_exact")).toBe(true);
  });

  it("rejects negative budget lines", () => {
    const plan = makeValidPlan();
    plan.budget[2]!.amount = -100;
    const failures = runDeterministicRuleChecks(baseInput, plan, TODAY);
    expect(failures.some((f) => f.rule === "non_negative_budget")).toBe(true);
  });

  it("requires a 5% to 10% contingency line", () => {
    const missing = makeValidPlan();
    missing.budget = missing.budget.slice(0, 3);
    missing.budget[2]!.amount += 4800;
    expect(runDeterministicRuleChecks(baseInput, missing, TODAY).some((f) => f.rule === "contingency_range")).toBe(true);

    const tooLow = makeValidPlan();
    tooLow.budget[3]!.amount = 1500;
    tooLow.budget[2]!.amount += 3300;
    expect(runDeterministicRuleChecks(baseInput, tooLow, TODAY).some((f) => f.rule === "contingency_range")).toBe(true);

    const tooHigh = makeValidPlan();
    tooHigh.budget[3]!.amount = 9000;
    tooHigh.budget[2]!.amount -= 4200;
    expect(runDeterministicRuleChecks(baseInput, tooHigh, TODAY).some((f) => f.rule === "contingency_range")).toBe(true);
  });

  it("catches overlapping schedule slots, invalid slot end <= start, and out-of-order slots", () => {
    const overlap = makeValidPlan();
    overlap.schedule[0]!.end = "11:30";
    expect(
      runDeterministicRuleChecks(baseInput, overlap, TODAY).some(
        (f) => f.rule === "schedule_no_overlap" && f.category === "clashing_timings"
      )
    ).toBe(true);

    const badEnd = makeValidPlan();
    badEnd.schedule[0]!.end = "09:30";
    expect(runDeterministicRuleChecks(baseInput, badEnd, TODAY).some((f) => f.rule === "schedule_valid_range")).toBe(true);

    const reversed = makeValidPlan();
    reversed.schedule = [reversed.schedule[1]!, reversed.schedule[0]!, reversed.schedule[2]!];
    expect(runDeterministicRuleChecks(baseInput, reversed, TODAY).some((f) => f.rule === "schedule_chronological")).toBe(true);
  });

  it("allows multi-day schedules on distinct days without false overlap or window errors", () => {
    const multiDayInput: EventInput = { ...baseInput, durationHours: 48 };
    const plan = makeValidPlan();
    plan.schedule.push({
      id: "S4",
      day: 2,
      start: "10:00",
      end: "12:00",
      title: "Day 2 Opening",
      owner: "Stage Lead",
      location: "Auditorium",
      note: "",
      hasCost: false,
      taskId: "T1",
    });
    expect(runDeterministicRuleChecks(multiDayInput, plan, TODAY)).toHaveLength(0);
  });

  it("catches slots outside startTime + durationHours window", () => {
    const plan = makeValidPlan();
    plan.schedule[0]!.start = "09:00";
    expect(runDeterministicRuleChecks(baseInput, plan, TODAY).some((f) => f.rule === "schedule_fits_window")).toBe(true);
  });

  it("catches paid slots without a matching budget line", () => {
    const plan = makeValidPlan();
    plan.schedule[0]!.hasCost = true;
    plan.schedule[0]!.taskId = "T99";
    plan.schedule[0]!.budgetId = undefined;
    expect(
      runDeterministicRuleChecks(baseInput, plan, TODAY).some(
        (f) => f.rule === "schedule_cost_has_budget" && f.category === "forgotten_items"
      )
    ).toBe(true);
  });

  it("catches non-contingency budget purchases missing checklist tasks, while skipping zero/contingency lines", () => {
    const plan = makeValidPlan();
    plan.budget.push({
      id: "B5",
      category: "Photography & Videography",
      amount: 0,
      rationale: "Sponsor barter",
      isContingency: false,
      taskId: "T8",
    });
    expect(runDeterministicRuleChecks(baseInput, plan, TODAY)).toHaveLength(0);

    plan.budget[4]!.amount = 3000;
    plan.budget[2]!.amount -= 3000;
    expect(runDeterministicRuleChecks(baseInput, plan, TODAY).some((f) => f.rule === "budget_has_checklist")).toBe(true);
  });

  it("catches checklist due dates after event date or before today", () => {
    const plan = makeValidPlan();
    plan.checklist[0]!.dueDate = "2027-01-26";
    plan.checklist[1]!.dueDate = "2026-12-01";
    const failures = runDeterministicRuleChecks(baseInput, plan, TODAY);
    expect(failures.some((f) => f.rule === "checklist_due_before_event")).toBe(true);
    expect(failures.some((f) => f.rule === "checklist_not_past")).toBe(true);
  });

  it("checks per-guest food spend against event-type bands", () => {
    const tooExpensiveFood = makeValidPlan();
    tooExpensiveFood.budget[0]!.amount = 54000;
    tooExpensiveFood.budget[1]!.amount = 1000;
    tooExpensiveFood.budget[2]!.amount = 200;
    const failures = runDeterministicRuleChecks(
      { ...baseInput, guests: 50, eventType: "Meetup" },
      tooExpensiveFood,
      TODAY
    );
    expect(failures.some((f) => f.rule === "per_guest_food_band")).toBe(true);

    expect(getFoodBand("Workshop").minPerGuest).toBe(60);
    expect(getFoodBand("Birthday party").maxPerGuest).toBe(2500);
    expect(getFoodBand("Unknown gala").minPerGuest).toBe(50);
  });
});
