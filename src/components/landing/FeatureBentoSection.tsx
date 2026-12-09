"use client";

import { ArrowRight, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { DiamondDot, Reveal } from "@/components/VertexPrimitives";

const PARTNER_COMMUNITIES = [
  "PromptWars",
  "Syntax Squad",
  "Hack2Skill",
  "CampusPulse",
  "DevSabha",
  "DesignGuild",
  "MakerFest",
  "CulturalCouncil",
  "FounderCircle",
  "AlumniNight",
];

const DETERMINISTIC_RULES_MARQUEE = [
  "Exact INR budget sum (±₹1)",
  "5% to 10% contingency reserve mandatory",
  "Zero clashing timings or overlaps",
  "Chronological run-of-show order",
  "Schedule fits stated start + duration",
  "Every paid slot linked to budget",
  "Every vendor purchase in checklist",
  "Checklist due dates >= today & <= event",
  "Per-guest food spend within sanity band",
];

function PartnerCommunitiesGrid() {
  return (
    <section aria-label="Built for organiser communities" className="py-14 md:py-20 px-4 sm:px-8">
      <Reveal className="mx-auto max-w-5xl space-y-8">
        <p className="text-center text-xs font-mono uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
          Built for campus clubs, hackathons &amp; first-time organisers across India
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-l border-[var(--border)]">
          {PARTNER_COMMUNITIES.map((name) => (
            <div key={name} className="flex h-16 items-center justify-center border-r border-b border-[var(--border)] px-3 text-sm font-semibold tracking-tight text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--card)] transition-colors">
              {name}
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function GatekeeperPreviewCard() {
  const [gateDemoVerdict, setGateDemoVerdict] = useState<"pending" | "revised" | "approved">("pending");
  return (
    <Reveal delayMs={90} className="lg:col-span-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 flex flex-col justify-between gap-6">
      <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-4 space-y-3">
        <div>
          <p className="text-xs font-semibold text-[var(--foreground)]">Workhorse Draft v1 (Round 1 of 2)</p>
          <p className="text-xs font-mono text-[var(--devil)] mt-0.5">Overspending: +₹3,000 · Clashing timings: S2/S3</p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button type="button" onClick={() => setGateDemoVerdict("revised")} className={`min-h-10 flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${gateDemoVerdict === "revised" ? "bg-[var(--devil-tint)] text-[var(--devil)] border-[var(--devil-border)]" : "border-[var(--border-illustration)] bg-[var(--card)] text-[var(--foreground)]"}`}>Send back</button>
          <button type="button" onClick={() => setGateDemoVerdict("approved")} className={`min-h-10 flex-1 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${gateDemoVerdict === "approved" ? "bg-[var(--ok)] text-black font-semibold" : "bg-[var(--primary)] text-[var(--primary-foreground)]"}`}>Approve fix</button>
        </div>
        <p className="text-[11px] font-mono text-[var(--muted-foreground)]">
          {gateDemoVerdict === "revised" && "→ send_back emitted to Workhorse"}
          {gateDemoVerdict === "approved" && "→ APPROVED after Round 1 fixes"}
          {gateDemoVerdict === "pending" && "Preview Devil's Advocate gate transitions"}
        </p>
      </div>
      <div>
        <h3 className="text-lg font-semibold text-[var(--foreground)]">Devil’s Advocate gatekeeper</h3>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">Sends flawed drafts back with exact target IDs and concrete fixes.</p>
      </div>
    </Reveal>
  );
}

/** Partner grid + 4-card Bento architecture showcasing Threefold's adversarial checks. */
export function FeatureBentoSection({ onPlanClick }: { onPlanClick: () => void }) {
  return (
    <>
      <PartnerCommunitiesGrid />

      <section id="features" className="scroll-mt-20 py-16 md:py-24 px-4 sm:px-8 border-t border-[var(--border)]">
        <div className="mx-auto max-w-5xl space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
                <DiamondDot color="var(--mastermind)" />
                Adversarial Architecture
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl md:text-[44px] leading-[1.08] tracking-tight text-[var(--foreground)]">
                Practical, checked, and ready to use
              </h2>
              <p className="text-base text-[var(--muted-foreground)]">
                Mastermind, Workhorse, and Devil’s Advocate catch overspending,
                clashing timings, and forgotten items before event day.
              </p>
            </div>
            <button
              type="button"
              onClick={onPlanClick}
              className="self-start md:self-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-medium hover:opacity-90 cursor-pointer shrink-0"
            >
              Open Brief Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Reveal className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 flex flex-col justify-between gap-6">
              <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span className="font-medium text-[var(--foreground)]">
                    Schedule · Bengaluru
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ok)]">
                    0 clashing timings
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    { time: "10:00–11:00", title: "Arrival, QR Check-in & Tea", accent: "var(--mastermind)" },
                    { time: "11:00–13:30", title: "Main Stage & Lighting Rig", accent: "var(--workhorse)" },
                    { time: "13:30–14:30", title: "Staggered Veg Buffet", accent: "var(--ok)" },
                  ].map((slot) => (
                    <div
                      key={slot.time}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DiamondDot color={slot.accent} />
                        <span className="font-medium text-[var(--foreground)] truncate">
                          {slot.title}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--muted-foreground)] shrink-0">
                        {slot.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                  Conflict-free Schedule choreography
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  Every slot is checked in minute-space against your start time and duration.
                </p>
              </div>
            </Reveal>

            <Reveal
              delayMs={90}
              className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 flex flex-col justify-between gap-6"
            >
              <div className="relative h-48 overflow-hidden rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] px-3.5 mask-y-fade">
                <div className="animate-marquee-y-up space-y-2 py-3">
                  {[...DETERMINISTIC_RULES_MARQUEE, ...DETERMINISTIC_RULES_MARQUEE].map(
                    (rule, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground)]"
                      >
                        <Check className="h-3.5 w-3.5 text-[var(--ok)] shrink-0" aria-hidden="true" />
                        <span className="truncate">{rule}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                  Deterministic guardrails in code
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  Hard checks run before Devil’s Advocate audits every rupee and vendor task.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal className="rounded-2xl border border-dashed border-[var(--border-illustration)] bg-[var(--card)]/50 px-6 py-8 md:px-10 text-center space-y-3">
            <p className="font-serif text-xl sm:text-2xl text-[var(--foreground)] max-w-3xl mx-auto leading-snug">
              “One AI drafts fast and misses overspending.{" "}
              <em className="italic">Three agents argue</em> in front of you so
              your plan is checked and ready to use.”
            </p>
            <p className="text-xs font-mono text-[var(--muted-foreground)]">
              Threefold · Mastermind + Workhorse + Devil’s Advocate
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Reveal className="lg:col-span-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 flex flex-col justify-between gap-6">
              <div className="rounded-xl border border-[var(--border-illustration)] bg-[var(--illustration)] p-4 space-y-3 text-xs">
                <div className="inline-flex items-center gap-2 rounded-lg bg-[var(--secondary)] border border-[var(--border)] px-3 py-1.5 text-[var(--foreground)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--mastermind)]" aria-hidden="true" />
                  “Cut the budget to ₹50,000”
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--foreground)]">
                      Rebalanced 5 lines · 8% buffer intact
                    </span>
                    <span className="font-mono text-[11px] text-[var(--workhorse)]">
                      ₹60,000 → ₹50,000
                    </span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                  Plain-English surgical refinement
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  Request changes in plain English; the trio updates only affected items.
                </p>
              </div>
            </Reveal>

            <GatekeeperPreviewCard />
          </div>
        </div>
      </section>
    </>
  );
}
