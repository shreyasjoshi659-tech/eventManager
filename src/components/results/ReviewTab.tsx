"use client";

import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { FeedList } from "@/components/FeedList";
import type { AuditTrailEntry, FeedEvent, Review, RevisionDiff } from "@/lib/types";

const SEVERITY_STYLES = {
  high: { bg: "var(--devil-tint)", color: "var(--devil)" },
  medium: { bg: "var(--workhorse-tint)", color: "var(--workhorse)" },
  low: { bg: "var(--secondary)", color: "var(--muted-foreground)" },
} as const;

const STATUS_STYLES = {
  fixed: { bg: "var(--ok-tint)", color: "var(--ok)", border: "var(--ok-border)", label: "Fixed" },
  open_risk: { bg: "var(--devil-tint)", color: "var(--devil)", border: "var(--devil-border)", label: "Open risk" },
  tip: { bg: "var(--secondary)", color: "var(--muted-foreground)", border: "var(--border)", label: "Tip" },
} as const;

function AuditEntryCard({
  entry,
  onJumpToTarget,
}: {
  entry: AuditTrailEntry;
  onJumpToTarget: (target: string) => void;
}) {
  const sev = SEVERITY_STYLES[entry.severity];
  const st = STATUS_STYLES[entry.status];

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5 text-sm space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded font-semibold"
            style={{ backgroundColor: sev.bg, color: sev.color }}
          >
            {entry.severity}
          </span>
          <button
            type="button"
            onClick={() => onJumpToTarget(entry.target)}
            className="inline-flex items-center gap-1 font-mono text-xs text-[var(--mastermind)] hover:underline cursor-pointer"
          >
            {entry.target}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
          <span className="font-mono text-xs text-[var(--muted-foreground)]">
            Round {entry.round}
          </span>
        </div>
        <span
          className="text-xs font-medium px-2 py-0.5 rounded-full border"
          style={{ backgroundColor: st.bg, color: st.color, borderColor: st.border }}
        >
          {st.label}
        </span>
      </div>
      <p className="font-medium text-[var(--foreground)] break-words">{entry.problem}</p>
      <p className="text-xs text-[var(--muted-foreground)] break-words">Resolution: {entry.fix}</p>
    </div>
  );
}

/** Review & Audit tab with clickable issue links, before/after diffs, hand-off log, and timings. */
export function ReviewTab({
  review,
  auditTrail,
  feed,
  passedRules,
  handoffs,
  diffs,
  timingsMs,
  onJumpToTarget,
}: {
  review: Review;
  auditTrail: AuditTrailEntry[];
  feed: FeedEvent[];
  passedRules: string[];
  handoffs: string[];
  diffs: RevisionDiff[];
  timingsMs?: { mastermind: number; workhorse: number; devil: number; total: number };
  onJumpToTarget: (target: string) => void;
}) {
  const [showFeedDrawer, setShowFeedDrawer] = useState(false);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--ok)]" aria-hidden="true" />
            Why this plan is ready to use
          </h4>
          {timingsMs && (
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--muted-foreground)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Total {(timingsMs.total / 1000).toFixed(2)}s
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {passedRules.map((rule) => (
            <span
              key={rule}
              className="text-[11px] font-mono px-2 py-0.5 rounded-md border"
              style={{ backgroundColor: "var(--ok-tint)", borderColor: "var(--ok-border)", color: "var(--ok)" }}
            >
              ✓ {rule}
            </span>
          ))}
        </div>
      </div>

      {(handoffs.length > 0 || diffs.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {handoffs.length > 0 && (
            <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4 space-y-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Team Hand-off Log
              </h5>
              <ul className="space-y-1.5 text-xs text-[var(--foreground)]">
                {handoffs.map((h, i) => (
                  <li key={i} className="font-mono leading-relaxed break-words">
                    {i + 1}. {h}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {diffs.length > 0 && (
            <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4 space-y-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Before / After Revision Diffs
              </h5>
              <div className="space-y-2">
                {diffs.map((d, i) => (
                  <div key={i} className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs space-y-1">
                    <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                      Round {d.round} · {d.target}
                    </span>
                    <p className="text-[var(--devil)] line-through">{d.before}</p>
                    <p className="text-[var(--ok)] font-medium">{d.after}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[var(--foreground)]">Devil’s Advocate audit log</h4>
          <span className="font-mono text-xs text-[var(--muted-foreground)]">{auditTrail.length} items logged</span>
        </div>

        {auditTrail.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Zero blocking issues detected during deterministic &amp; critic checks.
          </p>
        ) : (
          <div className="space-y-2.5">
            {auditTrail.map((entry) => (
              <AuditEntryCard key={entry.id} entry={entry} onJumpToTarget={onJumpToTarget} />
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
          <h5 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Operational risks &amp; mitigations
          </h5>
          {review.risks.map((r, i) => (
            <div key={i} className="rounded-lg bg-[var(--card)] border border-[var(--border)] p-3 text-xs space-y-1">
              <p className="font-medium text-[var(--foreground)] flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--workhorse)] shrink-0" aria-hidden="true" />
                <span className="break-words">{r.risk}</span>
              </p>
              <p className="text-[var(--muted-foreground)] break-words pl-5">Mitigation: {r.mitigation}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4">
        <button
          type="button"
          aria-expanded={showFeedDrawer}
          onClick={() => setShowFeedDrawer((s) => !s)}
          className="w-full min-h-10 flex items-center justify-between text-sm font-semibold text-[var(--foreground)] cursor-pointer"
        >
          <span>How this plan was made ({feed.length} streamed events)</span>
          {showFeedDrawer ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
        </button>
        <div className="accordion-grid" data-open={showFeedDrawer ? "true" : "false"}>
          <div className="accordion-inner">
            <div className="pt-4">
              <FeedList feed={feed} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
