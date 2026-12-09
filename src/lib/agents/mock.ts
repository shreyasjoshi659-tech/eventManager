import {
  buildBalancedBudget,
  buildBalancedChecklist,
  buildBalancedSchedule,
} from "@/lib/agents/mockBuilders";
import { getFoodBand } from "@/lib/rules";
import type { EventInput, Plan, Review, TaskList } from "@/lib/types";
import { clampDate, formatTime, toMinutes } from "@/lib/utils/format";

function buildRefineTaskList(input: EventInput, changeRequest: string): TaskList {
  const city = input.city?.trim() || "India";
  return {
    assumptions: [
      `Targeted refinement for ${input.eventType} in ${city}`,
      `Preserving unaffected items at ₹${input.budget.toLocaleString("en-IN")}`,
    ],
    tasks: [
      { id: "T1", title: "Assess affected schedule & budget lines", assignee: "Workhorse", goal: `Apply "${changeRequest}"`, acceptance: ["Exact ₹ sum preserved"] },
      { id: "T2", title: "Rebalance budget and contingency", assignee: "Workhorse", goal: "Keep 5%–10% buffer", acceptance: ["Contingency in 5%–10% band"] },
      { id: "T3", title: "Verify zero clashing timings", assignee: "Workhorse", goal: "Keep chronological slots", acceptance: ["Zero overlaps"] },
      { id: "T4", title: "Sync vendor checklist tasks", assignee: "Workhorse", goal: "Cover modified vendors", acceptance: ["Due dates <= event date"] },
      { id: "T5", title: "Summarize refinement trade-offs", assignee: "Workhorse", goal: "Log residual risks", acceptance: ["Clear mitigations listed"] },
    ],
  };
}

/** Generates Mastermind's task breakdown in deterministic mock mode. */
export function buildMockTasks(input: EventInput, changeRequest?: string): TaskList {
  if (changeRequest) return buildRefineTaskList(input, changeRequest);
  const city = input.city?.trim() || "India";
  const perGuest = Math.round(input.budget / input.guests);
  const setupGoal = input.notes ? `Cover setup and "${input.notes}"` : "Cover setup and event gear";
  const venueAssumption = input.eventType.toLowerCase().includes("fest")
    ? "Campus ground assumed zero rent; stage & AV rented locally"
    : `Standard local venue & vendor rates in ${city} applied`;

  return {
    assumptions: [
      `Event in ${city} for ${input.guests} guests (~₹${perGuest.toLocaleString("en-IN")}/guest)`,
      venueAssumption,
      input.notes ? `Constraint honoured: ${input.notes}` : "5%–10% contingency buffer reserved",
    ],
    tasks: [
      { id: "T1", title: "Design run-of-show timeline", assignee: "Workhorse", goal: `Schedule starting ${input.startTime} for ${input.durationHours}h`, acceptance: ["Zero clashing timings"] },
      { id: "T2", title: "Allocate catering & hydration budget", assignee: "Workhorse", goal: `Menu for ${input.guests} guests`, acceptance: ["Matches food sanity band"] },
      { id: "T3", title: "Budget AV, stage, decor & logistics", assignee: "Workhorse", goal: setupGoal, acceptance: ["Paid slots linked to budget"] },
      { id: "T4", title: "Reserve 5%–10% contingency buffer", assignee: "Workhorse", goal: "Prevent overspending", acceptance: ["Contingency 5%–10%"] },
      { id: "T5", title: "Build time-phased execution checklist", assignee: "Workhorse", goal: `Tasks due <= ${input.date}`, acceptance: ["No forgotten items"] },
      { id: "T6", title: "Identify operational & weather risks", assignee: "Workhorse", goal: "Add backup plans", acceptance: ["Concrete mitigation per risk"] },
    ],
  };
}

/** Builds Round 1 flawed draft (overspending + clashing timings) plus Round 2 fixed plan. */
export function buildMockPlanRound1WithIntentionalFlaws(input: EventInput): {
  flawedPlan: Plan;
  fixedPlan: Plan;
} {
  const fixedPlan: Plan = {
    schedule: buildBalancedSchedule(input),
    budget: buildBalancedBudget(input),
    checklist: buildBalancedChecklist(input),
  };

  const overspend = Math.max(1200, Math.round(input.budget * 0.05));
  const flawedBudget = fixedPlan.budget.map((b) =>
    b.id === "B2" ? { ...b, amount: b.amount + overspend, rationale: `${b.rationale} (extra lighting rig)` } : b
  );

  const s2Start = toMinutes(fixedPlan.schedule[1]!.start);
  const s3Start = toMinutes(fixedPlan.schedule[2]!.start);
  const flawedSchedule = fixedPlan.schedule.map((s) =>
    s.id === "S2" ? { ...s, end: formatTime(Math.max(s2Start + 30, s3Start + 20)) } : s
  );

  return {
    flawedPlan: { schedule: flawedSchedule, budget: flawedBudget, checklist: fixedPlan.checklist },
    fixedPlan,
  };
}

/** Builds Devil's Advocate final review notes & realistic risks. */
export function buildMockFinalReview(input: EventInput): Review {
  const band = getFoodBand(input.eventType);
  const perGuest = input.budget / input.guests;
  const risks = [
    {
      risk: `Vendor price spikes or headcount surge in ${input.city || "your city"}`,
      mitigation: "Lock written quotes 10 days ahead and keep 8% contingency untouched.",
    },
    {
      risk: "Check-in or food counter bottleneck during peak arrival",
      mitigation: "Split registration into two alphabetical lanes and open two buffet ends.",
    },
  ];

  if (perGuest < band.minPerGuest + 20) {
    risks.unshift({
      risk: `Tight budget (₹${Math.round(perGuest)}/guest) below ₹${band.minPerGuest + 80}/guest band`,
      mitigation: `Realistic minimum budget is ₹${((band.minPerGuest + 80) * input.guests).toLocaleString("en-IN")}.`,
    });
  }

  return {
    verdict: "APPROVED",
    issues: [
      {
        id: "TIP1",
        severity: "low",
        category: "clashing_timings",
        target: "schedule.S1",
        problem: "Registration rush often spills 10 minutes past opening.",
        fix: "Keep check-in desk staffed into the start of the second slot.",
        source: "critic",
      },
    ],
    risks,
  };
}

function parseRefinedBudget(input: EventInput, lower: string, raw: string): number {
  const pctCut = /(?:cut|reduce|decrease|trim)[^\d]{0,20}(\d{1,2})\s*%/.exec(lower);
  if (pctCut) {
    const pct = Math.min(60, Math.max(5, Number(pctCut[1])));
    return Math.max(1000, Math.round(input.budget * (1 - pct / 100)));
  }
  const pctInc = /(?:increase|raise|add)[^\d]{0,20}(\d{1,2})\s*%/.exec(lower);
  if (pctInc) {
    const pct = Math.min(100, Math.max(5, Number(pctInc[1])));
    return Math.min(5000000, Math.round(input.budget * (1 + pct / 100)));
  }
  const abs = /(\d{4,7})/.exec(raw.replace(/,/g, ""));
  if (abs && (lower.includes("budget") || lower.includes("₹") || lower.includes("rs"))) {
    const target = Number(abs[1]);
    if (target >= 1000 && target <= 5000000) return target;
  }
  return input.budget;
}

function resolveHour24(rawHour: number, ampm?: string): number {
  if (ampm === "pm" && rawHour < 12) return rawHour + 12;
  if (ampm === "am" && rawHour === 12) return 0;
  return rawHour;
}

function extractAmPm(compact: string): string | undefined {
  if (compact.includes("pm")) return "pm";
  if (compact.includes("am")) return "am";
  return undefined;
}

function parseRefinedStartTime(input: EventInput, lower: string): string {
  if (!lower.includes("start")) return input.startTime;
  const compact = lower.replace(/\s+/g, "");
  const hmMatch = /(\d{1,2}):(\d{2})/.exec(compact);
  const hrOnly = /(\d{1,2})(am|pm)/.exec(compact);
  if (!hmMatch && !hrOnly) return input.startTime;

  const rawHour = Number((hmMatch ?? hrOnly)![1]);
  const h = resolveHour24(rawHour, extractAmPm(compact));
  const m = hmMatch ? Number(hmMatch[2]) : 0;
  if (h >= 0 && h <= 22 && m >= 0 && m < 60) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return input.startTime;
}

/** Applies a targeted plain-English refinement in deterministic mock mode. */
export function applyMockRefine(
  input: EventInput,
  currentPlan: Plan,
  changeRequest: string
): { updatedInput: EventInput; updatedPlan: Plan; changedIds: string[] } {
  const lower = changeRequest.toLowerCase();
  const updatedInput: EventInput = {
    ...input,
    budget: parseRefinedBudget(input, lower, changeRequest),
    startTime: parseRefinedStartTime(input, lower),
  };
  const changedIds: string[] = [];

  const newBudget =
    updatedInput.budget !== input.budget ? buildBalancedBudget(updatedInput) : currentPlan.budget;
  if (updatedInput.budget !== input.budget) changedIds.push(...newBudget.map((b) => b.id));

  let newSchedule =
    updatedInput.startTime !== input.startTime ? buildBalancedSchedule(updatedInput) : currentPlan.schedule;
  if (updatedInput.startTime !== input.startTime) changedIds.push(...newSchedule.map((s) => s.id));

  let newChecklist = currentPlan.checklist;
  if (changedIds.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const newTask = {
      id: `C${currentPlan.checklist.length + 1}`,
      text: `Action requested update: ${changeRequest.trim()}`,
      phase: "1w_before" as const,
      dueDate: clampDate(updatedInput.date, 5, today),
      owner: "Organiser",
      taskId: "T5",
    };
    newChecklist = [...currentPlan.checklist, newTask];
    changedIds.push(newTask.id);
    if (newSchedule.length > 1) {
      newSchedule = newSchedule.map((s, idx) => {
        if (idx !== 1) return s;
        const prefix = s.note ? `${s.note} · ` : "";
        return { ...s, note: `${prefix}Updated: ${changeRequest.trim()}` };
      });
      changedIds.push(newSchedule[1]!.id);
    }
  }

  return { updatedInput, updatedPlan: { schedule: newSchedule, budget: newBudget, checklist: newChecklist }, changedIds };
}
