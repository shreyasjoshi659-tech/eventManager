import {
  BUDGET_SUM_TOLERANCE_INR,
  CONTINGENCY_MAX_PCT,
  CONTINGENCY_MIN_PCT,
  FOOD_BANDS,
  type FoodBand,
} from "@/lib/config";
import type { EventInput, Plan, RuleFailure } from "@/lib/types";
import { formatTime, toMinutes } from "@/lib/utils/format";

export const ALL_RULE_LABELS: readonly string[] = [
  "No negative budget lines",
  "Exact INR budget sum (±₹1)",
  "Contingency reserve 5%–10%",
  "Chronological non-overlapping slots",
  "Schedule fits start & duration",
  "Paid slots linked to budget",
  "Budget vendors covered in checklist",
  "Checklist due dates valid",
  "Per-guest food spend realistic",
];

/** Returns the realistic per-guest catering band for a given event type. */
export function getFoodBand(eventType: string): FoodBand {
  const normalized = eventType.trim().toLowerCase();
  for (const [key, band] of Object.entries(FOOD_BANDS)) {
    if (key !== "default" && normalized.includes(key)) {
      return band;
    }
  }
  return FOOD_BANDS.default!;
}

function isContingencyCategory(category: string, isFlagged?: boolean): boolean {
  if (isFlagged) return true;
  const lower = category.toLowerCase();
  return (
    lower.includes("contingency") ||
    lower.includes("buffer") ||
    lower.includes("reserve")
  );
}

function isFoodCategory(category: string): boolean {
  const lower = category.toLowerCase();
  return (
    lower.includes("food") ||
    lower.includes("catering") ||
    lower.includes("snack") ||
    lower.includes("lunch") ||
    lower.includes("dinner") ||
    lower.includes("refreshment")
  );
}

function checkNegativeAndSum(input: EventInput, plan: Plan): RuleFailure[] {
  const failures: RuleFailure[] = [];
  for (const line of plan.budget) {
    if (line.amount < 0) {
      failures.push({
        id: `RULE_NEG_${line.id}`,
        rule: "non_negative_budget",
        label: "No negative budget lines",
        category: "overspending",
        target: `budget.${line.id}`,
        problem: `Overspending error: "${line.category}" cannot be negative (₹${line.amount}).`,
        fix: `Set "${line.category}" to a non-negative amount and balance to ₹${input.budget}.`,
        severity: "high",
      });
    }
  }

  const totalBudget = plan.budget.reduce((acc, item) => acc + item.amount, 0);
  const diff = totalBudget - input.budget;
  if (Math.abs(diff) > BUDGET_SUM_TOLERANCE_INR) {
    const over = diff > 0;
    const absFmt = Math.abs(diff).toLocaleString("en-IN");
    const totFmt = totalBudget.toLocaleString("en-IN");
    const targetFmt = input.budget.toLocaleString("en-IN");
    failures.push({
      id: "RULE_BUDGET_SUM",
      rule: "budget_sum_exact",
      label: "Exact INR budget sum (±₹1)",
      category: "overspending",
      target: "budget",
      problem: over
        ? `Overspending: Budget lines total ₹${totFmt}, over budget by ₹${absFmt}.`
        : `Budget mismatch: Lines total ₹${totFmt}, under budget by ₹${absFmt}.`,
      fix: over
        ? `Cut non-essential categories by ₹${absFmt} to equal ₹${targetFmt}.`
        : `Allocate remaining ₹${absFmt} so total equals ₹${targetFmt}.`,
      severity: "high",
    });
  }
  return failures;
}

function checkContingencyRule(input: EventInput, plan: Plan): RuleFailure[] {
  const lines = plan.budget.filter((line) =>
    isContingencyCategory(line.category, line.isContingency)
  );
  if (lines.length === 0) {
    return [
      {
        id: "RULE_CONTINGENCY_MISSING",
        rule: "contingency_range",
        label: "Contingency reserve 5%–10%",
        category: "overspending",
        target: "budget",
        problem: "Overspending risk: No contingency reserve line (5%–10%) found.",
        fix: `Add a Contingency line between ₹${Math.round(
          input.budget * 0.05
        )} and ₹${Math.round(input.budget * 0.1)}.`,
        severity: "high",
      },
    ];
  }
  const contingencyTotal = lines.reduce((s, l) => s + l.amount, 0);
  const pct = (contingencyTotal / input.budget) * 100;
  if (pct >= CONTINGENCY_MIN_PCT && pct <= CONTINGENCY_MAX_PCT) {
    return [];
  }
  return [
    {
      id: "RULE_CONTINGENCY_PCT",
      rule: "contingency_range",
      label: "Contingency reserve 5%–10%",
      category: "overspending",
      target: `budget.${lines[0]!.id}`,
      problem: `Overspending risk: Contingency is ${pct.toFixed(1)}%, outside 5%–10%.`,
      fix: `Adjust contingency to 5%–10% (₹${Math.round(
        input.budget * 0.05
      )}–₹${Math.round(input.budget * 0.1)}).`,
      severity: "high",
    },
  ];
}

function checkFoodBandRule(input: EventInput, plan: Plan): RuleFailure[] {
  const foodLines = plan.budget.filter((b) => isFoodCategory(b.category));
  if (foodLines.length === 0) return [];
  const foodTotal = foodLines.reduce((s, l) => s + l.amount, 0);
  const perGuestFood = foodTotal / input.guests;
  const band = getFoodBand(input.eventType);
  if (perGuestFood >= band.minPerGuest && perGuestFood <= band.maxPerGuest) {
    return [];
  }
  return [
    {
      id: "RULE_FOOD_BAND",
      rule: "per_guest_food_band",
      label: "Per-guest food spend realistic",
      category: "overspending",
      target: `budget.${foodLines[0]!.id}`,
      problem: `Overspending / realism check: Food spend is ₹${Math.round(
        perGuestFood
      )}/guest, outside ₹${band.minPerGuest}–₹${band.maxPerGuest}/guest.`,
      fix: `Adjust catering between ₹${band.minPerGuest * input.guests} and ₹${
        band.maxPerGuest * input.guests
      }.`,
      severity: "high",
    },
  ];
}

function checkScheduleOrder(plan: Plan): RuleFailure[] {
  const failures: RuleFailure[] = [];
  for (let i = 0; i < plan.schedule.length; i++) {
    const slot = plan.schedule[i]!;
    const startMin = toMinutes(slot.start);
    if (toMinutes(slot.end) <= startMin) {
      failures.push({
        id: `RULE_SLOT_ORDER_${slot.id}`,
        rule: "schedule_valid_range",
        label: "Chronological non-overlapping slots",
        category: "clashing_timings",
        target: `schedule.${slot.id}`,
        problem: `Clashing timings: "${slot.title}" ends (${slot.end}) at or before start (${slot.start}).`,
        fix: `Set an end time later than ${slot.start} for "${slot.title}".`,
        severity: "high",
      });
    }
    const prev = i > 0 ? plan.schedule[i - 1] : undefined;
    if (prev && prev.day === slot.day && startMin < toMinutes(prev.start)) {
      failures.push({
        id: `RULE_CHRONO_${slot.id}`,
        rule: "schedule_chronological",
        label: "Chronological non-overlapping slots",
        category: "clashing_timings",
        target: `schedule.${slot.id}`,
        problem: `Clashing timings: "${slot.title}" (${slot.start}) is out of order after "${prev.title}".`,
        fix: "Reorder schedule slots chronologically.",
        severity: "high",
      });
    }
  }
  return failures;
}

function checkScheduleOverlaps(plan: Plan): RuleFailure[] {
  const failures: RuleFailure[] = [];
  const sorted = [...plan.schedule].sort((a, b) =>
    a.day !== b.day ? a.day - b.day : toMinutes(a.start) - toMinutes(b.start)
  );
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    if (prev.day === curr.day && toMinutes(curr.start) < toMinutes(prev.end)) {
      failures.push({
        id: `RULE_OVERLAP_${curr.id}`,
        rule: "schedule_no_overlap",
        label: "Chronological non-overlapping slots",
        category: "clashing_timings",
        target: `schedule.${curr.id}`,
        problem: `Clashing timings: "${curr.title}" (${curr.start}–${curr.end}) overlaps "${prev.title}" (${prev.start}–${prev.end}).`,
        fix: `Move "${curr.title}" to start at or after ${prev.end}.`,
        severity: "high",
      });
    }
  }
  return failures;
}

function checkScheduleWindow(input: EventInput, plan: Plan): RuleFailure[] {
  const durationHours = input.durationHours ?? 6;
  if (durationHours > 14) return [];

  const failures: RuleFailure[] = [];
  const expectedStart = toMinutes(input.startTime || "10:00");
  const expectedEnd = expectedStart + durationHours * 60;
  const endLabel = formatTime(expectedEnd);

  for (const slot of plan.schedule) {
    if (slot.day !== 1) continue;
    const outOfRange =
      toMinutes(slot.start) < expectedStart || toMinutes(slot.end) > expectedEnd;
    if (outOfRange) {
      failures.push({
        id: `RULE_WINDOW_${slot.id}`,
        rule: "schedule_fits_window",
        label: "Schedule fits start & duration",
        category: "clashing_timings",
        target: `schedule.${slot.id}`,
        problem: `Clashing timings: "${slot.title}" (${slot.start}–${slot.end}) exceeds ${input.startTime}–${endLabel}.`,
        fix: `Adjust "${slot.title}" inside ${input.startTime}–${endLabel}.`,
        severity: "high",
      });
    }
  }
  return failures;
}

function checkPaidSlotLinks(plan: Plan): RuleFailure[] {
  const failures: RuleFailure[] = [];
  const budgetIds = new Set(plan.budget.map((b) => b.id));
  const budgetTaskIds = new Set(plan.budget.map((b) => b.taskId));

  for (const slot of plan.schedule) {
    if (!slot.hasCost) continue;
    const linked =
      (slot.budgetId && budgetIds.has(slot.budgetId)) ||
      budgetTaskIds.has(slot.taskId);
    if (!linked) {
      failures.push({
        id: `RULE_COST_BUDGET_${slot.id}`,
        rule: "schedule_cost_has_budget",
        label: "Paid slots linked to budget",
        category: "forgotten_items",
        target: `schedule.${slot.id}`,
        problem: `Forgotten items: Paid slot "${slot.title}" has no matching budget line.`,
        fix: `Link "${slot.title}" to a budget line or add its line item.`,
        severity: "high",
      });
    }
  }
  return failures;
}

function checkVendorChecklistCoverage(
  input: EventInput,
  plan: Plan
): RuleFailure[] {
  const failures: RuleFailure[] = [];
  const taskIds = new Set(plan.checklist.map((c) => c.taskId));
  const budgetIds = new Set(plan.checklist.map((c) => c.budgetId).filter(Boolean));
  const allText = plan.checklist.map((c) => c.text.toLowerCase()).join(" | ");

  for (const line of plan.budget) {
    if (isContingencyCategory(line.category, line.isContingency) || line.amount === 0) {
      continue;
    }
    const words = line.category.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
    const matched =
      budgetIds.has(line.id) ||
      taskIds.has(line.taskId) ||
      words.some((kw) => allText.includes(kw));

    if (!matched) {
      failures.push({
        id: `RULE_BUDGET_CHECKLIST_${line.id}`,
        rule: "budget_has_checklist",
        label: "Budget vendors covered in checklist",
        category: "forgotten_items",
        target: `budget.${line.id}`,
        problem: `Forgotten items: Budget purchase "${line.category}" has no checklist task.`,
        fix: `Add a checklist item to book "${line.category}" by ${input.date}.`,
        severity: "high",
      });
    }
  }
  return failures;
}

function checkChecklistDates(
  input: EventInput,
  plan: Plan,
  today: string
): RuleFailure[] {
  const failures: RuleFailure[] = [];
  for (const item of plan.checklist) {
    if (item.dueDate > input.date) {
      failures.push({
        id: `RULE_DATE_AFTER_${item.id}`,
        rule: "checklist_due_before_event",
        label: "Checklist due dates valid",
        category: "forgotten_items",
        target: `checklist.${item.id}`,
        problem: `Forgotten items: Task "${item.text}" is due ${item.dueDate}, after ${input.date}.`,
        fix: `Move dueDate for "${item.text}" to ${input.date} or earlier.`,
        severity: "high",
      });
    }
    if (item.dueDate < today) {
      failures.push({
        id: `RULE_DATE_PAST_${item.id}`,
        rule: "checklist_not_past",
        label: "Checklist due dates valid",
        category: "forgotten_items",
        target: `checklist.${item.id}`,
        problem: `Forgotten items: Task "${item.text}" due date (${item.dueDate}) is in the past.`,
        fix: `Set dueDate to ${today} or later.`,
        severity: "high",
      });
    }
  }
  return failures;
}

/**
 * Executes all deterministic O(n) verification checks against a draft plan.
 * Catches overspending, clashing timings, and forgotten items before Devil's Advocate runs.
 */
export function runDeterministicRuleChecks(
  input: EventInput,
  plan: Plan,
  todayOverride?: string
): RuleFailure[] {
  const today = todayOverride ?? new Date().toISOString().slice(0, 10);
  return [
    ...checkNegativeAndSum(input, plan),
    ...checkContingencyRule(input, plan),
    ...checkFoodBandRule(input, plan),
    ...checkScheduleOrder(plan),
    ...checkScheduleOverlaps(plan),
    ...checkScheduleWindow(input, plan),
    ...checkPaidSlotLinks(plan),
    ...checkVendorChecklistCoverage(input, plan),
    ...checkChecklistDates(input, plan, today),
  ];
}

/** Returns human-readable labels for every rule that passed for the UI "Checked ✓" badge. */
export function getPassedRuleLabels(failures: RuleFailure[]): string[] {
  const failedLabels = new Set(failures.map((f) => f.label));
  return ALL_RULE_LABELS.filter((label) => !failedLabels.has(label));
}
