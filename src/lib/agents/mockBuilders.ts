import { getFoodBand } from "@/lib/rules";
import type { EventInput, Plan } from "@/lib/types";
import { clampDate, formatTime, toMinutes } from "@/lib/utils/format";

function resolveAvLabel(eventType: string): string {
  const lower = eventType.toLowerCase();
  if (lower.includes("workshop")) return "Projector, Mic & Workshop Kits";
  if (lower.includes("birthday")) return "Music, Cake & Party Props";
  return "Sound, Stage & Lighting";
}

function resolveMainActivityTitle(eventType: string): string {
  const lower = eventType.toLowerCase();
  if (lower.includes("workshop")) return "Hands-on Session & Guided Lab";
  if (lower.includes("birthday")) return "Games, Music & Cake Cutting";
  if (lower.includes("farewell")) return "Performances, Speeches & Memory Reel";
  return "Keynote, Main Stage & Spotlight Block";
}

/** Generates balanced INR budget lines summing exactly to input.budget with 8% contingency. */
export function buildBalancedBudget(input: EventInput): Plan["budget"] {
  const total = input.budget;
  const band = getFoodBand(input.eventType);
  const perGuest = total / input.guests;
  const isTight = perGuest < band.minPerGuest + 20;

  const contingency = Math.round(total * 0.08);
  const remaining = total - contingency;
  const idealFoodPerGuest = Math.min(
    band.maxPerGuest,
    Math.max(band.minPerGuest, Math.round(perGuest * 0.42))
  );
  const minFood = Math.min(Math.round(remaining * 0.62), band.minPerGuest * input.guests);
  const food = isTight
    ? Math.round(remaining * 0.52)
    : Math.max(minFood, Math.min(Math.round(remaining * 0.55), idealFoodPerGuest * input.guests));

  const rest = remaining - food;
  const avStage = Math.round(rest * 0.45);
  const decorPrint = Math.round(rest * 0.3);
  const hospitality = rest - avStage - decorPrint;
  const foodPerHead = Math.round(food / input.guests).toLocaleString("en-IN");
  const noteSuffix = input.notes ? ` (${input.notes.slice(0, 32)})` : "";

  return [
    { id: "B1", category: "Food & Refreshments", amount: food, rationale: `₹${foodPerHead}/guest × ${input.guests} guests${noteSuffix}`, isContingency: false, taskId: "T2" },
    { id: "B2", category: resolveAvLabel(input.eventType), amount: avStage, rationale: "PA setup, mics, power backup & core activity gear", isContingency: false, taskId: "T3" },
    { id: "B3", category: "Decor, Badges & Printing", amount: decorPrint, rationale: "Signage, backdrop, lanyards/invites & table setup", isContingency: false, taskId: "T3" },
    { id: "B4", category: "Logistics & Guest Support", amount: hospitality, rationale: "Transport, water dispensers, volunteer meals & first-aid", isContingency: false, taskId: "T3" },
    { id: "B5", category: "Contingency Reserve", amount: contingency, rationale: "8% safety buffer for last-minute headcount or vendor changes", isContingency: true, taskId: "T4" },
  ];
}

function buildDaySlots(input: EventInput, day: number, daysTotal: number, startIdx: number): Plan["schedule"] {
  let idx = startIdx;
  const openTitle = day === 1 ? "Check-in & Opening Kickoff" : `Day ${day} Morning Briefing`;
  const closeTitle = day === daysTotal ? "Closing Ceremony & Wrap-up" : `Day ${day} Evening Activities`;
  return [
    { id: `S${idx++}`, day, start: "10:00", end: "11:30", title: openTitle, owner: "Core Coordinators", location: "Main Hall", note: "Badge verification and AV check", hasCost: true, budgetId: "B3", taskId: "T1" },
    { id: `S${idx++}`, day, start: "11:30", end: "13:30", title: `Day ${day} Feature Showcase`, owner: "Program Lead", location: "Main Stage", note: input.notes || "Main interactive block", hasCost: true, budgetId: "B2", taskId: "T3" },
    { id: `S${idx++}`, day, start: "13:30", end: "14:30", title: "Lunch & Networking Break", owner: "Catering Lead", location: "Dining Courtyard", note: "Staggered counters", hasCost: true, budgetId: "B1", taskId: "T2" },
    { id: `S${idx++}`, day, start: "14:30", end: "17:00", title: closeTitle, owner: "Stage & Logistics", location: "Main Stage", note: "Feedback and teardown", hasCost: true, budgetId: "B4", taskId: "T1" },
  ];
}

/** Generates a chronological, non-overlapping schedule fitting startTime + duration. */
export function buildBalancedSchedule(input: EventInput): Plan["schedule"] {
  const startMin = toMinutes(input.startTime || "10:00");
  const durHours = input.durationHours || 6;

  if (durHours > 14) {
    const days = durHours >= 72 ? 3 : 2;
    const all: Plan["schedule"] = [];
    for (let d = 1; d <= days; d++) {
      all.push(...buildDaySlots(input, d, days, all.length + 1));
    }
    return all;
  }

  const totalMin = durHours * 60;
  const e1 = startMin + Math.round(totalMin * 0.12);
  const e2 = startMin + Math.round(totalMin * 0.42);
  const e3 = startMin + Math.round(totalMin * 0.58);
  const e4 = startMin + Math.round(totalMin * 0.85);
  const e5 = startMin + totalMin;
  const finaleTitle = input.eventType.toLowerCase().includes("workshop")
    ? "Group Build, Q&A & Showcase"
    : "Interactive Finale & Crowd Engagement";

  return [
    { id: "S1", day: 1, start: formatTime(startMin), end: formatTime(e1), title: "Arrival, Check-in & Welcome Tea", owner: "Registration Volunteers", location: "Main Entrance", note: "QR/list check-in", hasCost: true, budgetId: "B3", taskId: "T1" },
    { id: "S2", day: 1, start: formatTime(e1), end: formatTime(e2), title: resolveMainActivityTitle(input.eventType), owner: "Program Lead", location: "Main Hall / Stage", note: input.notes ? `Setup: ${input.notes}` : "Soundcheck 30m prior", hasCost: true, budgetId: "B2", taskId: "T3" },
    { id: "S3", day: 1, start: formatTime(e2), end: formatTime(e3), title: "Meal Break & Mixer", owner: "Catering Lead", location: "Dining Zone", note: `Buffet for ${input.guests} guests`, hasCost: true, budgetId: "B1", taskId: "T2" },
    { id: "S4", day: 1, start: formatTime(e3), end: formatTime(e4), title: finaleTitle, owner: "Activities Team", location: "Main Hall", note: "Audience engagement buffer", hasCost: false, taskId: "T1" },
    { id: "S5", day: 1, start: formatTime(e4), end: formatTime(e5), title: "Closing Remarks, Group Photo & Teardown", owner: "Organiser & Logistics", location: "Main Stage", note: "Vendor settlement", hasCost: true, budgetId: "B4", taskId: "T1" },
  ];
}

/** Generates time-phased checklist tasks clamped safely between today and event date. */
export function buildBalancedChecklist(input: EventInput): Plan["checklist"] {
  const today = new Date().toISOString().slice(0, 10);
  const d14 = clampDate(input.date, 14, today);
  const d7 = clampDate(input.date, 7, today);
  const d1 = clampDate(input.date, 1, today);

  return [
    { id: "C1", text: `Confirm caterer menu & final headcount (${input.guests} guests)`, phase: "2w_before", dueDate: d14, owner: "Food Lead", budgetId: "B1", taskId: "T2" },
    { id: "C2", text: "Book AV, sound, stage/activity vendor with written quote", phase: "2w_before", dueDate: d14, owner: "Tech & Stage Lead", budgetId: "B2", taskId: "T3" },
    { id: "C3", text: "Order decor, signage, badges and printed materials", phase: "1w_before", dueDate: d7, owner: "Design Lead", budgetId: "B3", taskId: "T3" },
    { id: "C4", text: "Arrange guest transport, drinking water & medical kit", phase: "1w_before", dueDate: d7, owner: "Logistics Lead", budgetId: "B4", taskId: "T3" },
    { id: "C5", text: "Run full timeline briefing & power/extension-cord check", phase: "day_before", dueDate: d1, owner: "Coordinator", taskId: "T5" },
    { id: "C6", text: "Verify vendor arrival 60 mins before doors open", phase: "event_day", dueDate: input.date, owner: "Floor Lead", taskId: "T1" },
    { id: "C7", text: "Settle final vendor receipts & archive expense tally", phase: "after", dueDate: input.date, owner: "Treasurer", taskId: "T4" },
  ];
}
