import { Sparkles } from "lucide-react";
import { getFoodBand } from "@/lib/rules";
import type { EventInput } from "@/lib/types";
import { formatInr, toMinutes } from "@/lib/utils/format";

function formatEndWindow(startTime: string, durationHours: number): string {
  if (durationHours > 14) {
    const days = durationHours >= 72 ? 3 : 2;
    return `${days}-day schedule`;
  }
  const endMins = (toMinutes(startTime || "10:00") + durationHours * 60) % 1440;
  const h = String(Math.floor(endMins / 60)).padStart(2, "0");
  const m = String(endMins % 60).padStart(2, "0");
  return `${startTime || "10:00"} – ${h}:${m}`;
}

function resolveBriefSummary(value: EventInput): string {
  const name = value.eventType || "your event";
  const city = value.city || "India";
  const noteText = value.notes
    ? ` Constraint queued: “${value.notes}”.`
    : " Standard local vendor & contingency checks enabled.";
  return `Planning ${name} in ${city} for ${value.guests || 0} guests on ${formatInr(value.budget || 0)}.${noteText}`;
}

/** Right-side telemetry preview panel showing live food band, contingency target, and agent gates. */
export function EventPreFlightPane({ value }: { value: EventInput }) {
  const foodBand = getFoodBand(value.eventType || "default");
  const reserveTarget = Math.round((value.budget || 0) * 0.08);
  const dateObj = value.date ? new Date(`${value.date}T00:00:00`) : null;
  const monthShort = dateObj ? dateObj.toLocaleDateString("en-US", { month: "short" }).toUpperCase() : "JAN";
  const dayNum = dateObj ? String(dateObj.getDate()).padStart(2, "0") : "24";

  return (
    <div className="p-5 sm:p-6 bg-[var(--card)] space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          Pre-Flight Highlights
        </span>
        <span className="text-xs font-mono text-[var(--muted-foreground)]">
          3 agents armed · max 2 rounds
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.45fr_1fr] gap-3">
        <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
            <span>Orchestration brief</span>
            <Sparkles className="h-3.5 w-3.5 text-[var(--mastermind)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--foreground)] leading-relaxed break-words">
            {resolveBriefSummary(value)}
          </p>
        </div>

        <div
          className="rounded-xl border p-4 flex flex-col justify-between gap-3"
          style={{ backgroundColor: "var(--mastermind-tint)", borderColor: "var(--mastermind-border)" }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
            <span>Food sanity band</span>
            <span className="font-mono text-[11px] text-[var(--mastermind)]">rules</span>
          </div>
          <div>
            <p className="font-mono text-base font-semibold text-[var(--foreground)] tabular-nums">
              ₹{foodBand.minPerGuest} – ₹{foodBand.maxPerGuest}
            </p>
            <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
              Expected catering spend per guest
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--muted-foreground)]">Window</p>
            <p className="text-sm font-semibold text-[var(--foreground)] mt-1 truncate">
              {formatEndWindow(value.startTime, value.durationHours)}
            </p>
            <p className="text-[11px] text-[var(--muted-foreground)] font-mono">
              {value.date || "Date pending"}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-illustration)] bg-[var(--secondary)] px-2 py-1 text-center shrink-0">
            <span className="block text-[9px] font-mono text-[var(--muted-foreground)]">{monthShort}</span>
            <span className="block text-xs font-mono font-bold text-[var(--foreground)]">{dayNum}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-3.5">
          <p className="text-xs text-[var(--muted-foreground)]">Contingency target</p>
          <p className="text-sm font-semibold font-mono text-[var(--foreground)] mt-1 tabular-nums">
            {formatInr(reserveTarget)} (8%)
          </p>
          <p className="text-[11px] text-[var(--ok)] mt-0.5">Required 5%–10% buffer</p>
        </div>

        <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-3.5">
          <p className="text-xs text-[var(--muted-foreground)]">Verification loop</p>
          <p className="text-sm font-semibold text-[var(--foreground)] mt-1">3-Agent Gate</p>
          <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
            <span className="h-1.5 flex-1 rounded-full bg-[var(--mastermind)]" />
            <span className="h-1.5 flex-1 rounded-full bg-[var(--workhorse)]" />
            <span className="h-1.5 flex-1 rounded-full bg-[var(--devil)]" />
            <span className="h-1.5 flex-1 rounded-full bg-[var(--ok)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
