"use client";

import { ArrowRight, Check, CircleHelp, X } from "lucide-react";
import { useState } from "react";
import { DiamondDot, Reveal } from "@/components/VertexPrimitives";
import type { PresetSample } from "@/lib/presets";

const ORGANISER_STORIES = [
  {
    quote:
      "Devil's Advocate caught a ₹4,200 stage-lighting overspend and clashing lunch slot before our faculty review.",
    name: "Aarav Kulkarni",
    role: "Cultural Secretary · Bengaluru Fest",
  },
  {
    quote:
      "Typing 'Cut the budget to ₹50,000' rebalanced our Budget split while keeping the 8% contingency buffer.",
    name: "Neha Sharma",
    role: "Host · Pune AI Workshop",
  },
  {
    quote:
      "Deterministic rules prevent forgotten items—every vendor line gets an owner and valid deadline.",
    name: "Rohan Iyer",
    role: "Operations Lead · 300-Guest Hackathon",
  },
  {
    quote:
      "Used the Birthday party preset for 25 guests in Mumbai—had a WhatsApp summary in 20 seconds.",
    name: "Priya Menon",
    role: "Organiser · Mumbai",
  },
];

const MATRIX_ROWS = [
  {
    category: "Financial & Budget split Integrity",
    subtitle: "Catches overspending before you commit vendor deposits",
    items: [
      {
        name: "Exact INR budget sum (±₹1)",
        tip: "Sums all Budget split lines and rejects drafts over or under budget.",
        singleAi: "Drifts 8–20%",
        threefold: "Guaranteed (±₹1)",
      },
      {
        name: "Mandatory 5%–10% contingency",
        tip: "Reserves an emergency buffer for last-minute power or headcount shifts.",
        singleAi: "Often omitted",
        threefold: "Enforced in code",
      },
      {
        name: "Per-guest food spend sanity band",
        tip: "Checks catering per guest against Indian event-type bands.",
        singleAi: "Unchecked",
        threefold: "Calibrated",
      },
    ],
  },
  {
    category: "Schedule & Checklist Completeness",
    subtitle: "Catches clashing timings and forgotten items",
    items: [
      {
        name: "Zero clashing timings",
        tip: "Verifies chronological order, zero overlaps, and startTime + duration fit.",
        singleAi: "Frequent clashes",
        threefold: "0 overlaps",
      },
      {
        name: "No forgotten items (3-way link)",
        tip: "Every paid slot links to budget, and every budget vendor links to a checklist task.",
        singleAi: "Orphaned costs",
        threefold: "100% linked",
      },
    ],
  },
];

function ScaleAndPresetsBlock({ presets, onSelectPreset }: { presets: PresetSample[]; onSelectPreset: (p: PresetSample) => void }) {
  return (
    <section className="py-16 md:py-24 px-4 sm:px-8 border-t border-[var(--border)]">
      <div className="mx-auto max-w-5xl space-y-12">
        <Reveal className="space-y-3 max-w-2xl">
          <h2 className="font-serif text-3xl sm:text-4xl leading-tight tracking-tight text-[var(--foreground)]">Built for Indian event budgets</h2>
          <p className="text-base text-[var(--muted-foreground)]">College fests, workshops, and birthday parties with verifiable rupee math.</p>
        </Reveal>
        <Reveal className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] rounded-2xl overflow-hidden bg-[var(--card)] divide-x divide-y lg:divide-y-0 divide-[var(--border)]">
          {[
            { value: "9", label: "Deterministic rule checks" },
            { value: "≤ 2", label: "Workhorse revision rounds" },
            { value: "±₹1", label: "Max budget sum tolerance" },
            { value: "4", label: "One-click event presets" },
          ].map((stat) => (
            <div key={stat.label} className="p-6 space-y-1">
              <p className="font-mono text-3xl sm:text-4xl font-semibold text-[var(--foreground)] tabular-nums">{stat.value}</p>
              <p className="text-xs text-[var(--muted-foreground)]">{stat.label}</p>
            </div>
          ))}
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {presets.map((preset, idx) => (
            <Reveal key={preset.id} delayMs={idx * 60} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-illustration)] transition-colors">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">{preset.label}</h3>
                  <span className="font-mono text-xs text-[var(--mastermind)] tabular-nums">{preset.badge}</span>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{preset.tagline}</p>
              </div>
              <button type="button" onClick={() => onSelectPreset(preset)} className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-[var(--foreground)] hover:underline cursor-pointer">
                Load into Studio <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Scale metrics, 4 preset cards, stories marquee, and Single-AI vs Threefold rule matrix. */
export function MetricsAndMatrixSection({
  presets,
  onSelectPreset,
}: {
  presets: PresetSample[];
  onSelectPreset: (preset: PresetSample) => void;
}) {
  const [openTip, setOpenTip] = useState<string | null>(null);

  return (
    <>
      <ScaleAndPresetsBlock presets={presets} onSelectPreset={onSelectPreset} />

      <section id="testimonials" className="scroll-mt-20 py-16 md:py-24 border-t border-[var(--border)]">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 space-y-3 mb-10">
          <Reveal>
            <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-[var(--foreground)]">
              Hear from organisers planning smarter.
            </h2>
          </Reveal>
        </div>

        <div className="overflow-hidden mask-x-fade">
          <div className="flex w-max gap-4 animate-scroll-left px-4">
            {[...ORGANISER_STORIES, ...ORGANISER_STORIES].map((item, idx) => (
              <article
                key={idx}
                className="w-[320px] sm:w-[360px] shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-col justify-between gap-4"
              >
                <p className="text-sm text-[var(--foreground)] leading-relaxed">
                  “{item.quote}”
                </p>
                <div className="flex items-center gap-3 pt-2 border-t border-[var(--border)]">
                  <div className="h-8 w-8 rounded-full bg-[var(--secondary)] border border-[var(--border-illustration)] flex items-center justify-center font-mono text-xs font-semibold">
                    {item.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--foreground)] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] truncate">
                      {item.role}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="rules" className="scroll-mt-20 py-16 md:py-24 px-4 sm:px-8 border-t border-[var(--border)]">
        <div className="mx-auto max-w-5xl space-y-10">
          <Reveal className="space-y-3 max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-[var(--foreground)]">
              Single-prompt AI vs. Threefold Trio
            </h2>
            <p className="text-base text-[var(--muted-foreground)]">
              Every deterministic rule enforced before your Schedule, Budget split, and Checklist ship.
            </p>
          </Reveal>

          <div className="space-y-8">
            {MATRIX_ROWS.map((cat) => (
              <Reveal
                key={cat.category}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-[1.5fr_0.75fr_0.75fr] border-b border-[var(--border)] bg-[var(--illustration)] px-5 py-4 gap-2 items-center">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">
                      {cat.category}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)]">{cat.subtitle}</p>
                  </div>
                  <div className="hidden md:block text-xs font-mono uppercase text-[var(--muted-foreground)]">
                    Single AI
                  </div>
                  <div className="hidden md:flex items-center gap-1.5 text-xs font-mono uppercase text-[var(--ok)] font-semibold">
                    <DiamondDot color="var(--ok)" />
                    Threefold
                  </div>
                </div>

                <div className="divide-y divide-[var(--border)]">
                  {cat.items.map((row) => {
                    const isTipOpen = openTip === row.name;
                    return (
                      <div key={row.name} className="px-5 py-3.5 space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-[1.5fr_0.75fr_0.75fr] gap-2 items-center text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-[var(--foreground)] font-medium">
                              {row.name}
                            </span>
                            <button
                              type="button"
                              aria-label={`Explain ${row.name}`}
                              aria-expanded={isTipOpen}
                              onClick={() => setOpenTip(isTipOpen ? null : row.name)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer"
                            >
                              <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                            <X className="h-3.5 w-3.5 text-[var(--devil)] shrink-0" aria-hidden="true" />
                            <span>{row.singleAi}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-[var(--ok)]">
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{row.threefold}</span>
                          </div>
                        </div>
                        {isTipOpen && (
                          <p className="text-xs text-[var(--muted-foreground)] bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-lg px-3 py-2 animate-fade-in">
                            {row.tip}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
