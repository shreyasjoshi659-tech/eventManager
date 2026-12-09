import type {
  ChecklistPhase,
  EventInput,
  Plan,
  Review,
} from "@/lib/types";

/** Formats a numeric amount in Indian Rupee grouping (e.g. ₹60,000). */
export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

/** Formats raw digit input into Indian comma-grouped string. */
export function formatIndianDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("en-IN");
}

/** Converts HH:MM string to total minutes from midnight. */
export function toMinutes(hhmm: string): number {
  const parts = hhmm.split(":").map(Number);
  return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
}

/** Formats minutes from midnight back into zero-padded HH:MM. */
export function formatTime(totalMins: number): string {
  const clamped = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Computes whole days from today until YYYY-MM-DD date string. */
export function daysUntil(dateStr: string, todayOverride?: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const today = todayOverride ?? new Date().toISOString().slice(0, 10);
  const targetMs = new Date(`${dateStr}T00:00:00Z`).getTime();
  const todayMs = new Date(`${today}T00:00:00Z`).getTime();
  return Math.round((targetMs - todayMs) / 86_400_000);
}

/** Subtracts N days from targetDate and clamps to today or later. */
export function clampDate(
  targetDate: string,
  daysBefore: number,
  todayOverride?: string
): string {
  const today = todayOverride ?? new Date().toISOString().slice(0, 10);
  const eventMs = new Date(`${targetDate}T00:00:00Z`).getTime();
  const todayMs = new Date(`${today}T00:00:00Z`).getTime();
  const candidateMs = Math.max(todayMs, eventMs - daysBefore * 86_400_000);
  return new Date(candidateMs).toISOString().slice(0, 10);
}

export const PHASE_LABELS: Readonly<Record<ChecklistPhase, string>> = {
  "2w_before": "2+ weeks before",
  "1w_before": "1 week before",
  day_before: "Day before",
  event_day: "Event day",
  after: "After event",
};

export const PHASE_ORDER: readonly ChecklistPhase[] = [
  "2w_before",
  "1w_before",
  "day_before",
  "event_day",
  "after",
];

/** Builds a WhatsApp-friendly plain-text summary of the audited plan. */
export function buildWhatsappSummary({
  input,
  plan,
  review,
}: {
  input: EventInput;
  plan: Plan;
  review: Review;
}): string {
  const perGuest = Math.round(input.budget / Math.max(1, input.guests));
  const lines: string[] = [
    `*${input.eventType}* (${input.date})`,
    `Guests: ${input.guests} | Budget: ${formatInr(input.budget)} (${formatInr(
      perGuest
    )}/guest) | City: ${input.city || "India"}`,
    "",
    "*SCHEDULE*",
    ...plan.schedule.map((s) => {
      const dayPrefix = s.day > 1 ? `Day ${s.day} ` : "";
      return `• ${dayPrefix}${s.start}–${s.end}: ${s.title} (${s.owner} @ ${s.location})`;
    }),
    "",
    "*BUDGET SPLIT*",
    ...plan.budget.map(
      (b) =>
        `• ${b.category}: ${formatInr(b.amount)} (${Math.round(
          (b.amount / input.budget) * 100
        )}%)`
    ),
    "",
    "*CHECKLIST*",
    ...plan.checklist.map(
      (c) => `☐ [${c.dueDate}] ${c.text} — ${c.owner}`
    ),
    "",
    `Verdict: ${review.verdict} (Checked ✓ by Threefold · Agent Trio)`,
  ];
  return lines.join("\n");
}
