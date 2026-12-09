"use client";

import {
  CalendarClock,
  ChevronDown,
  IndianRupee,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { DiamondDot, Reveal } from "@/components/VertexPrimitives";

const FAQ_GROUPS = [
  {
    id: "general",
    label: "General",
    items: [
      {
        q: "How is Threefold different from asking a single AI chatbot?",
        a: "Mastermind plans tasks, Workhorse builds the Schedule, Budget split, and Checklist, and Devil's Advocate audits every draft against deterministic TypeScript rules—sending errors back up to 2 rounds.",
      },
      {
        q: "Which event types and scales are supported?",
        a: "Tuned for Indian college fests, workshops, birthday parties, farewells, and meetups from 5 to 2,000 guests and ₹1,000 to ₹50,00,000.",
      },
    ],
  },
  {
    id: "workflow",
    label: "Agent Loop",
    items: [
      {
        q: "What happens when Devil's Advocate sends work back?",
        a: "A rose send-back card displays every flagged issue and proposed fix, then Workhorse patches only the affected items and re-runs deterministic checks.",
      },
      {
        q: "Does it work without a Gemini API key?",
        a: "Yes. When GEMINI_API_KEY is unset (or MOCK_AGENTS=1), Threefold runs a realistic simulation including a Round 1 send-back and Round 2 approval.",
      },
    ],
  },
];

/** Categorized FAQ Accordion + Orbiting Capability Ring CTA. */
export function FaqAndOrbitSection({ onPlanClick }: { onPlanClick: () => void }) {
  const [activeCat, setActiveCat] = useState("general");
  const [openFaq, setOpenFaq] = useState<string>(FAQ_GROUPS[0]!.items[0]!.q);

  return (
    <>
      <section id="faq" className="scroll-mt-20 py-16 md:py-24 px-4 sm:px-8 border-t border-[var(--border)]">
        <div className="mx-auto max-w-5xl space-y-10">
          <Reveal className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-[var(--foreground)]">
              Frequently asked questions.
            </h2>
            <p className="text-base text-[var(--muted-foreground)]">
              Quick answers about Mastermind, Workhorse, and Devil’s Advocate.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-start">
            <nav aria-label="FAQ categories" className="flex md:flex-col gap-1.5 overflow-x-auto">
              {FAQ_GROUPS.map((group) => (
                <a
                  key={group.id}
                  href={`#faq-${group.id}`}
                  onClick={() => setActiveCat(group.id)}
                  className={`min-h-11 inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    activeCat === group.id
                      ? "bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border-illustration)]"
                      : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {group.label}
                </a>
              ))}
            </nav>

            <div className="space-y-8">
              {FAQ_GROUPS.map((group) => (
                <div key={group.id} id={`faq-${group.id}`} className="scroll-mt-24 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
                    {group.label}
                  </h3>
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                    {group.items.map((item) => {
                      const isOpen = openFaq === item.q;
                      return (
                        <div key={item.q} className="px-5 py-1">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenFaq(isOpen ? "" : item.q)}
                            className="w-full min-h-12 py-3 flex items-center justify-between gap-4 text-left text-sm font-medium text-[var(--foreground)] cursor-pointer"
                          >
                            <span>{item.q}</span>
                            <ChevronDown
                              className={`h-4 w-4 text-[var(--muted-foreground)] shrink-0 transition-transform duration-200 ${
                                isOpen ? "rotate-180" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          <div className="accordion-grid" data-open={isOpen ? "true" : "false"}>
                            <div className="accordion-inner">
                              <p className="pb-4 text-sm text-[var(--muted-foreground)] leading-relaxed">
                                {item.a}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden py-20 md:py-28 px-4 sm:px-8 border-t border-[var(--border)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
        >
          <div className="relative h-[420px] w-[420px] sm:h-[520px] sm:w-[520px] rounded-full border border-dashed border-[var(--border-illustration)] animate-orbit">
            {[
              { Icon: Sparkles, pos: "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2", color: "var(--mastermind)" },
              { Icon: Wrench, pos: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2", color: "var(--workhorse)" },
              { Icon: ShieldAlert, pos: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2", color: "var(--devil)" },
              { Icon: IndianRupee, pos: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2", color: "var(--ok)" },
              { Icon: CalendarClock, pos: "top-[15%] right-[15%]", color: "var(--foreground)" },
              { Icon: ListChecks, pos: "bottom-[15%] left-[15%]", color: "var(--foreground)" },
            ].map(({ Icon, pos, color }, i) => (
              <div
                key={i}
                className={`absolute ${pos} h-10 w-10 rounded-xl border border-[var(--border-illustration)] bg-[var(--card)] flex items-center justify-center animate-counter-orbit`}
              >
                <Icon className="h-4 w-4" style={{ color }} />
              </div>
            ))}
          </div>
        </div>

        <Reveal className="relative z-10 mx-auto max-w-2xl text-center space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-illustration)] bg-[var(--card)] px-3.5 py-1 text-xs text-[var(--muted-foreground)]">
            <DiamondDot color="var(--ok)" />
            Zero login · Checked Schedule, Budget split &amp; Checklist
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl leading-[1.08] tracking-tight text-[var(--foreground)]">
            Assemble your three-agent event council now
          </h2>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onPlanClick}
              className="min-h-11 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-6 py-2.5 text-sm font-medium hover:opacity-90 cursor-pointer"
            >
              Start planning for free
            </button>
            <a
              href="/wireframe"
              className="min-h-11 inline-flex items-center rounded-lg border border-[var(--border-illustration)] bg-[var(--card)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent)]"
            >
              Inspect Wireframe
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
