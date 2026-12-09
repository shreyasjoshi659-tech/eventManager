"use client";

import { RefreshCw, X } from "lucide-react";
import {
  AGENT_META,
  AgentAvatar,
  AgentStatus,
  StatusPill,
} from "@/components/AgentAvatar";
import { FeedList } from "@/components/FeedList";
import type { AgentRole, EventInput, FeedEvent } from "@/lib/types";
import { formatInr } from "@/lib/utils/format";

const STEPS = ["Plan", "Build", "Review", "Revise", "Approved"] as const;

/** Live State B orchestration monitor with 3-lane agent rail, stepper, and streamed feed. */
export function LivePlanningView({
  input,
  statuses,
  round,
  activeStep,
  feed,
  errorMessage,
  onCancel,
  onRetry,
}: {
  input: EventInput;
  statuses: Record<AgentRole, AgentStatus>;
  round: number;
  activeStep: number;
  feed: FeedEvent[];
  errorMessage: string | null;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const agents: AgentRole[] = ["mastermind", "workhorse", "devil"];

  return (
    <div className="p-4 sm:p-6 bg-[var(--card)] space-y-5">
      <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm min-w-0">
          <span className="font-semibold text-[var(--foreground)] truncate">
            {input.eventType}
          </span>
          <span className="text-[var(--muted-foreground)] font-mono text-xs tabular-nums">
            {input.date}
          </span>
          <span className="text-[var(--muted-foreground)] font-mono text-xs tabular-nums">
            {formatInr(input.budget)}
          </span>
          <span className="text-[var(--muted-foreground)] font-mono text-xs tabular-nums">
            {input.guests} guests
          </span>
        </div>
        <div className="flex items-center gap-2">
          {errorMessage ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-3.5 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry run
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--border-illustration)] bg-[var(--secondary)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 min-[900px]:grid-cols-[290px_1fr] gap-5 items-start">
        <aside className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Agent Rail
            </h3>
            <span className="text-xs font-mono text-[var(--muted-foreground)] tabular-nums">
              Round {round} / 2
            </span>
          </div>

          <div className="grid grid-cols-3 min-[900px]:grid-cols-1 gap-2">
            {agents.map((role) => {
              const meta = AGENT_META[role];
              const st = statuses[role];
              return (
                <div
                  key={role}
                  className="rounded-lg border border-[var(--border)] p-3 flex flex-col min-[900px]:flex-row min-[900px]:items-center justify-between gap-2 bg-[var(--card)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AgentAvatar agent={role} status={st} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--foreground)] truncate">
                        {meta.name}
                      </p>
                      <p className="hidden min-[900px]:block text-[11px] text-[var(--muted-foreground)] truncate">
                        {meta.role}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusPill agent={role} status={st} />
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <div className="space-y-4 min-w-0">
          <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl px-4 py-3">
            <ol className="flex items-center justify-between gap-2 overflow-x-auto">
              {STEPS.map((label, idx) => {
                const done = idx < activeStep;
                const active = idx === activeStep;
                let badgeClass =
                  "bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]";
                if (done) badgeClass = "bg-[var(--ok)] text-black";
                else if (active) badgeClass = "bg-[var(--primary)] text-[var(--primary-foreground)]";
                return (
                  <li key={label} className="flex items-center gap-2 text-xs shrink-0">
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center font-mono text-[11px] font-semibold ${badgeClass}`}
                    >
                      {idx + 1}
                    </span>
                    <span
                      className={
                        active || done
                          ? "font-semibold text-[var(--foreground)]"
                          : "text-[var(--muted-foreground)]"
                      }
                    >
                      {label}
                    </span>
                    {idx < STEPS.length - 1 && (
                      <span className="hidden sm:inline-block w-5 h-px bg-[var(--border-illustration)] ml-1" />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <FeedList feed={feed} />

          {!errorMessage && (
            <div className="rounded-xl border border-dashed border-[var(--border-illustration)] bg-[var(--illustration)]/60 px-4 py-3 text-xs text-[var(--muted-foreground)] flex items-center gap-2.5">
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--mastermind)] animate-pulse" />
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--workhorse)] animate-pulse [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--devil)] animate-pulse [animation-delay:300ms]" />
              </span>
              Streaming live agent turns &amp; deterministic verification…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
