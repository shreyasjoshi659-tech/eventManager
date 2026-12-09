"use client";

import { Check, Copy, Download, RotateCcw, Send, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { PrintPlanSheet } from "@/components/results/PrintPlanSheet";
import { ScheduleTab } from "@/components/results/ScheduleTab";
import { DiamondDot } from "@/components/VertexPrimitives";
import type { AuditTrailEntry, EventInput, FeedEvent, Plan, Review, RevisionDiff } from "@/lib/types";
import { buildWhatsappSummary, formatInr } from "@/lib/utils/format";

const BudgetTab = dynamic(() => import("@/components/results/BudgetTab").then((m) => m.BudgetTab), { ssr: false });
const ChecklistTab = dynamic(() => import("@/components/results/ChecklistTab").then((m) => m.ChecklistTab), { ssr: false });
const ReviewTab = dynamic(() => import("@/components/results/ReviewTab").then((m) => m.ReviewTab), { ssr: false });

type TabKey = "schedule" | "budget" | "checklist" | "review";
const TAB_KEYS: readonly TabKey[] = ["schedule", "budget", "checklist", "review"];

function VerdictBanner({ input, review, issuesFixed, rounds, onReset }: {
  input: EventInput; review: Review; issuesFixed: number; rounds: number; onReset: () => void;
}) {
  const approved = review.verdict === "APPROVED";
  const issueWord = issuesFixed === 1 ? "issue" : "issues";
  const revWord = rounds === 1 ? "revision" : "revisions";
  return (
    <div
      role="status" aria-live="polite"
      className="rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      style={{ backgroundColor: approved ? "var(--ok-tint)" : "var(--workhorse-tint)", borderColor: approved ? "var(--ok-border)" : "var(--workhorse-border)" }}
    >
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold border" style={{ backgroundColor: "var(--card)", color: approved ? "var(--ok)" : "var(--workhorse)", borderColor: approved ? "var(--ok-border)" : "var(--workhorse-border)" }}>
            <DiamondDot color={approved ? "var(--ok)" : "var(--workhorse)"} />
            {review.verdict}
          </span>
          <span className="text-[var(--muted-foreground)] truncate">{input.eventType} · {input.date} · {input.city || "India"}</span>
        </div>
        <h3 className="font-serif text-2xl sm:text-3xl text-[var(--foreground)] tracking-tight">
          {issuesFixed > 0 ? <>{issuesFixed} {issueWord} caught, <em className="italic">{issuesFixed} fixed</em> across {rounds} {revWord}.</> : <>All deterministic checks passed — <em className="italic">ready to use</em>.</>}
        </h3>
      </div>
      <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-center rounded-lg border border-[var(--border-illustration)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer shrink-0">
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Start new plan
      </button>
    </div>
  );
}

function ExportAndRefineSidebar({ copied, refineText, isRefining, onCopy, onChangeRefine, onSubmitRefine }: {
  copied: boolean; refineText: string; isRefining: boolean; onCopy: () => void; onChangeRefine: (v: string) => void; onSubmitRefine: () => void;
}) {
  return (
    <aside className="space-y-4">
      <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4 space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Export &amp; Share</h4>
        <button type="button" onClick={() => window.print()} className="w-full min-h-11 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] py-2 px-3 text-xs font-medium flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download PDF
        </button>
        <button type="button" onClick={onCopy} className="w-full min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--card)] text-[var(--foreground)] py-2 px-3 text-xs font-medium flex items-center justify-center gap-2 hover:bg-[var(--accent)] cursor-pointer">
          {copied ? <><Check className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden="true" />Copied WhatsApp summary</> : <><Copy className="h-3.5 w-3.5" aria-hidden="true" />Copy as text</>}
        </button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); onSubmitRefine(); }} className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[var(--mastermind)]" aria-hidden="true" />
          <label htmlFor="refine-textarea" className="text-sm font-semibold text-[var(--foreground)]">Ask the trio for a change</label>
        </div>
        <textarea id="refine-textarea" rows={3} maxLength={300} value={refineText} onChange={(e) => onChangeRefine(e.target.value)} placeholder="e.g. Cut the budget by 20% or Start at 11:00 AM" className="w-full rounded-lg border border-[var(--border-illustration)] bg-[var(--card)] p-2.5 text-xs text-[var(--foreground)] resize-none focus:outline-none focus:border-[var(--ring)]" />
        <div className="flex flex-wrap gap-1.5">
          {["Cut the budget to ₹50,000", "Start at 11:00 AM", "Add a photo booth"].map((chip) => (
            <button key={chip} type="button" onClick={() => onChangeRefine(chip)} className="min-h-8 rounded-full border border-[var(--border-illustration)] bg-[var(--card)] px-2.5 py-1 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">
              {chip}
            </button>
          ))}
        </div>
        <button type="submit" disabled={isRefining || refineText.trim().length < 3} className="w-full min-h-11 rounded-lg border border-[var(--primary)] bg-transparent text-[var(--foreground)] py-2 px-3 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[var(--accent)] disabled:opacity-45 cursor-pointer">
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {isRefining ? "Re-running trio…" : "Apply change"}
        </button>
      </form>
    </aside>
  );
}

/** Audited State C workspace with WAI-ARIA tabs, lazy-loaded views, PDF/WhatsApp export, and Refine box. */
export function ResultsView({
  input, plan, review, auditTrail, rounds, issuesFixed, feed, ticks, changedIds,
  passedRules = [], handoffs = [], diffs = [], timingsMs, isRefining,
  onToggleTick, onRefine, onReset,
}: {
  input: EventInput; plan: Plan; review: Review; auditTrail: AuditTrailEntry[];
  rounds: number; issuesFixed: number; feed: FeedEvent[]; ticks: Record<string, boolean>;
  changedIds: string[]; passedRules?: string[]; handoffs?: string[]; diffs?: RevisionDiff[];
  timingsMs?: { mastermind: number; workhorse: number; devil: number; total: number };
  isRefining: boolean; onToggleTick: (id: string) => void; onRefine: (changeRequest: string) => void; onReset: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("schedule");
  const [copied, setCopied] = useState(false);
  const [refineText, setRefineText] = useState("");
  const [jumpHighlight, setJumpHighlight] = useState<string | null>(null);

  const totalBudget = useMemo(() => plan.budget.reduce((sum, b) => sum + b.amount, 0), [plan.budget]);
  const costPerGuest = Math.round(totalBudget / Math.max(1, input.guests));
  const completedCount = useMemo(() => plan.checklist.filter((c) => ticks[c.id]).length, [plan.checklist, ticks]);
  const changedSet = useMemo(() => {
    const next = new Set(changedIds);
    if (jumpHighlight) next.add(jumpHighlight);
    return next;
  }, [changedIds, jumpHighlight]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsappSummary({ input, plan, review }));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const offsets: Record<string, number> = { ArrowRight: (idx + 1) % 4, ArrowLeft: (idx + 3) % 4, Home: 0, End: 3 };
    const nextIdx = offsets[e.key];
    if (nextIdx === undefined) return;
    e.preventDefault();
    const nextKey = TAB_KEYS[nextIdx]!;
    setTab(nextKey);
    document.getElementById(`tab-${nextKey}`)?.focus();
  };

  const handleJumpToTarget = (target: string) => {
    const [section, id] = target.split(".");
    let nextTab: TabKey = "schedule";
    if (section === "budget") nextTab = "budget";
    else if (section === "checklist") nextTab = "checklist";

    setTab(nextTab);
    setJumpHighlight(target);
    setTimeout(() => {
      if (id) {
        document.getElementById(`item-${nextTab}-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
    setTimeout(() => setJumpHighlight(null), 3000);
  };

  return (
    <>
      <div className="no-print p-4 sm:p-6 bg-[var(--card)] space-y-5 animate-scale-in">
        <VerdictBanner input={input} review={review} issuesFixed={issuesFixed} rounds={rounds} onReset={onReset} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Total budget", value: formatInr(totalBudget) },
            { label: "Cost per guest", value: formatInr(costPerGuest) },
            { label: "Schedule length", value: `${plan.schedule.length} slots · ${input.durationHours}h` },
            { label: "Checklist progress", value: `${completedCount}/${plan.checklist.length} done` },
          ].map((tile) => (
            <div key={tile.label} className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-4">
              <p className="text-xs text-[var(--muted-foreground)]">{tile.label}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--foreground)] tabular-nums">{tile.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 min-[900px]:grid-cols-[1fr_296px] gap-5 items-start">
          <div className="space-y-4 min-w-0">
            <div role="tablist" aria-label="Event plan outputs" className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-1 flex gap-1 overflow-x-auto">
              {[
                { id: "schedule" as const, label: `Schedule (${plan.schedule.length})` },
                { id: "budget" as const, label: `Budget split (${plan.budget.length})` },
                { id: "checklist" as const, label: `Checklist (${plan.checklist.length})` },
                { id: "review" as const, label: `Review (${auditTrail.length + review.risks.length})` },
              ].map((item, idx) => (
                <button key={item.id} id={`tab-${item.id}`} role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1} type="button" onClick={() => setTab(item.id)} onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex-1 min-h-11 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${tab === item.id ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)]/60"}`}>
                  {item.label}
                </button>
              ))}
            </div>

            <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
              {tab === "schedule" && <ScheduleTab schedule={plan.schedule} startTime={input.startTime} changedSet={changedSet} passedRules={passedRules} />}
              {tab === "budget" && <BudgetTab budget={plan.budget} totalBudget={totalBudget} changedSet={changedSet} passedRules={passedRules} />}
              {tab === "checklist" && <ChecklistTab checklist={plan.checklist} ticks={ticks} completedCount={completedCount} changedSet={changedSet} passedRules={passedRules} onToggleTick={onToggleTick} />}
              {tab === "review" && <ReviewTab review={review} auditTrail={auditTrail} feed={feed} passedRules={passedRules} handoffs={handoffs} diffs={diffs} timingsMs={timingsMs} onJumpToTarget={handleJumpToTarget} />}
            </div>
          </div>

          <ExportAndRefineSidebar
            copied={copied}
            refineText={refineText}
            isRefining={isRefining}
            onCopy={handleCopy}
            onChangeRefine={setRefineText}
            onSubmitRefine={() => {
              if (!refineText.trim() || isRefining) return;
              onRefine(refineText.trim());
              setRefineText("");
            }}
          />
        </div>
      </div>

      <PrintPlanSheet input={input} plan={plan} totalBudget={totalBudget} costPerGuest={costPerGuest} ticks={ticks} />
    </>
  );
}
