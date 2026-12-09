"use client";

import { CheckedBadge } from "@/components/results/CheckedBadge";
import type { ScheduleItem } from "@/lib/types";

/** Vertical run-of-show Schedule timeline with task tags and highlight anchors. */
export function ScheduleTab({
  schedule,
  startTime,
  changedSet,
  passedRules,
}: {
  schedule: ScheduleItem[];
  startTime: string;
  changedSet: Set<string>;
  passedRules: string[];
}) {
  const scheduleRules = passedRules.filter(
    (r) => r.toLowerCase().includes("slot") || r.toLowerCase().includes("schedule")
  );

  return (
    <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-5 space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h4 className="text-sm font-semibold text-[var(--foreground)]">
            Schedule
          </h4>
          <CheckedBadge rules={scheduleRules.length > 0 ? scheduleRules : passedRules} />
        </div>
        <span className="text-xs font-mono text-[var(--muted-foreground)]">
          Doors {startTime}
        </span>
      </div>

      <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--border-illustration)]">
        {schedule.map((slot) => (
          <div
            key={slot.id}
            id={`item-schedule-${slot.id}`}
            className={`relative rounded-lg p-3 border transition-colors ${
              changedSet.has(slot.id) || changedSet.has(`schedule.${slot.id}`)
                ? "animate-row-highlight border-[var(--workhorse)]"
                : "border-[var(--border)] bg-[var(--card)]/75 hover:border-[var(--border-illustration)]"
            }`}
          >
            <span
              className="absolute -left-[18px] top-4 h-3 w-3 rounded-full bg-[var(--card)] border-2 border-[var(--primary)]"
              aria-hidden="true"
            />
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-xs font-medium text-[var(--mastermind)] tabular-nums shrink-0">
                  {slot.day > 1 ? `D${slot.day} · ` : ""}
                  {slot.start}–{slot.end}
                </span>
                <h5 className="text-sm font-semibold text-[var(--foreground)] break-words">
                  {slot.title}
                </h5>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]">
                  {slot.taskId}
                </span>
              </div>
              <span className="text-xs text-[var(--muted-foreground)] shrink-0">
                {slot.owner} · {slot.location}
              </span>
            </div>
            {slot.note && (
              <p className="mt-1 text-xs text-[var(--muted-foreground)] break-words">
                {slot.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
