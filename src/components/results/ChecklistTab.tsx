"use client";

import { CheckedBadge } from "@/components/results/CheckedBadge";
import type { ChecklistItem } from "@/lib/types";
import { PHASE_LABELS, PHASE_ORDER } from "@/lib/utils/format";

/** Time-phased Checklist tab with persistent completion progress bar. */
export function ChecklistTab({
  checklist,
  ticks,
  completedCount,
  changedSet,
  passedRules,
  onToggleTick,
}: {
  checklist: ChecklistItem[];
  ticks: Record<string, boolean>;
  completedCount: number;
  changedSet: Set<string>;
  passedRules: string[];
  onToggleTick: (id: string) => void;
}) {
  const checklistRules = passedRules.filter(
    (r) => r.toLowerCase().includes("checklist") || r.toLowerCase().includes("due")
  );

  return (
    <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-5 space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[var(--foreground)]">
          Checklist
        </h4>
        <CheckedBadge rules={checklistRules.length > 0 ? checklistRules : passedRules} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--foreground)]">
            Execution progress ({completedCount} of {checklist.length} completed)
          </span>
          <span className="font-mono text-[var(--ok)] tabular-nums">
            {Math.round((completedCount / Math.max(1, checklist.length)) * 100)}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--secondary)] overflow-hidden">
          <div
            className="h-full bg-[var(--ok)] transition-transform duration-300 origin-left"
            style={{
              transform: `scaleX(${completedCount / Math.max(1, checklist.length)})`,
            }}
          />
        </div>
      </div>

      {PHASE_ORDER.map((phase) => {
        const items = checklist.filter((c) => c.phase === phase);
        if (items.length === 0) return null;
        return (
          <div key={phase} className="space-y-2">
            <h5 className="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
              {PHASE_LABELS[phase]}
            </h5>
            <div className="space-y-1.5">
              {items.map((item) => {
                const checked = !!ticks[item.id];
                return (
                  <label
                    key={item.id}
                    id={`item-checklist-${item.id}`}
                    className={`flex items-start gap-3 rounded-lg border border-[var(--border)] p-3 min-h-11 cursor-pointer transition-opacity ${
                      checked
                        ? "opacity-55 bg-[var(--secondary)]"
                        : "bg-[var(--card)] hover:border-[var(--border-illustration)]"
                    } ${
                      changedSet.has(item.id) || changedSet.has(`checklist.${item.id}`)
                        ? "animate-row-highlight"
                        : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleTick(item.id)}
                      className="mt-0.5 h-5 w-5 rounded accent-emerald-500 cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm text-[var(--foreground)] break-words ${
                            checked ? "line-through" : "font-medium"
                          }`}
                        >
                          {item.text}
                        </p>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]">
                          {item.taskId}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5 font-mono tabular-nums">
                        {item.owner} · Due {item.dueDate}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
