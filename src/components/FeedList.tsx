"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { memo, useState } from "react";
import { AGENT_META, AgentAvatar } from "@/components/AgentAvatar";
import type { FeedEvent } from "@/lib/types";

function RulesCheckedCard({ item }: { item: FeedEvent }) {
  const failureCount = item.failures?.length ?? 0;
  const ok = failureCount === 0;
  const passedCount = item.passedRules?.length ?? 9;
  const plural = failureCount === 1 ? "" : "s";
  const label = ok
    ? `Checked ✓ (${passedCount} rules passed)`
    : `Deterministic rules caught ${failureCount} blocking error${plural}`;

  return (
    <div
      className="animate-feed-in rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
      style={{
        backgroundColor: ok ? "var(--ok-tint)" : "var(--devil-tint)",
        borderColor: ok ? "var(--ok-border)" : "var(--devil-border)",
        color: ok ? "var(--ok)" : "var(--devil)",
      }}
    >
      <span className="flex items-center gap-2 font-medium min-w-0">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="break-words">{label}</span>
      </span>
      <span className="font-mono text-[11px] opacity-80 shrink-0">{item.timestamp}</span>
    </div>
  );
}

function SendBackCard({ item }: { item: FeedEvent }) {
  return (
    <div
      className="animate-feed-in rounded-xl border p-4 space-y-3"
      style={{
        backgroundColor: "var(--devil-tint)",
        borderColor: "var(--devil-border)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--devil)]">
          <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sent back to Workhorse · Round {item.round ?? 1} of 2</span>
        </div>
        <span className="text-[11px] font-mono text-[var(--devil)] opacity-80 shrink-0">
          {item.timestamp}
        </span>
      </div>
      <div className="space-y-2">
        {item.issues?.map((issue) => (
          <div
            key={issue.id}
            className="rounded-lg bg-[var(--card)] border border-[var(--border-illustration)] p-3 text-xs space-y-1"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold"
                style={{
                  backgroundColor:
                    issue.severity === "high"
                      ? "var(--devil-tint)"
                      : "var(--workhorse-tint)",
                  color:
                    issue.severity === "high"
                      ? "var(--devil)"
                      : "var(--workhorse)",
                }}
              >
                {issue.severity}
              </span>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                {issue.target}
              </span>
            </div>
            <p className="text-[var(--foreground)] font-medium break-words">
              {issue.problem}
            </p>
            <p className="text-[var(--muted-foreground)] break-words">
              <span className="font-medium text-[var(--foreground)]">Fix:</span>{" "}
              {issue.fix}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AgentTurnCard({
  item,
  isOpen,
  onToggle,
}: {
  item: FeedEvent;
  isOpen: boolean;
  onToggle: () => void;
}) {
  if (!item.agent) return null;
  const meta = AGENT_META[item.agent];
  return (
    <div className="animate-feed-in bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <AgentAvatar agent={item.agent} status="done" size="sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[var(--foreground)]">
                {meta.name}
              </span>
              {typeof item.round === "number" && item.round > 0 && (
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]">
                  Round {item.round}
                </span>
              )}
              {typeof item.durationMs === "number" && (
                <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                  {item.durationMs}ms
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--muted-foreground)] mt-0.5 break-words">
              {item.summary}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-[var(--muted-foreground)] shrink-0">
          {item.timestamp}
        </span>
      </div>

      {item.details && item.details.length > 0 && (
        <div className="mt-2.5 pl-11">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={onToggle}
            className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isOpen ? "Hide details" : `Inspect payload (${item.details.length})`}
          </button>
          <div className="accordion-grid" data-open={isOpen ? "true" : "false"}>
            <div className="accordion-inner">
              <ul className="mt-2 space-y-1 text-xs text-[var(--muted-foreground)] border-t border-[var(--border)] pt-2">
                {item.details.map((d, i) => (
                  <li key={i} className="leading-relaxed break-words">
                    • {d}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Memoized live SSE feed list rendering agent turns, rule checks, and send-back cards. */
export const FeedList = memo(function FeedList({ feed }: { feed: FeedEvent[] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-3" aria-live="polite">
      {feed.map((item) => {
        if (item.type === "rules_checked") {
          return <RulesCheckedCard key={item.id} item={item} />;
        }
        if (item.type === "send_back") {
          return <SendBackCard key={item.id} item={item} />;
        }
        if (item.type === "error") {
          return (
            <div
              key={item.id}
              className="animate-feed-in rounded-xl border p-4 text-sm flex items-start gap-2.5"
              style={{
                backgroundColor: "var(--devil-tint)",
                borderColor: "var(--devil-border)",
                color: "var(--devil)",
              }}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">Run interrupted</p>
                <p className="text-xs mt-0.5 text-[var(--foreground)] break-words">
                  {item.summary}
                </p>
              </div>
            </div>
          );
        }
        if (item.type === "agent_done") {
          return (
            <AgentTurnCard
              key={item.id}
              item={item}
              isOpen={!!expanded[item.id]}
              onToggle={() =>
                setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
            />
          );
        }
        return null;
      })}
    </div>
  );
});
