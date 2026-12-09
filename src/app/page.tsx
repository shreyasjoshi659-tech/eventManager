"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { StudioShell } from "@/components/StudioShell";
import {
  VertexBlackFooter,
  VertexLandingSections,
} from "@/components/VertexLandingSections";
import { useAgentStream } from "@/lib/hooks/useAgentStream";
import { getPresets, PresetSample } from "@/lib/presets";

/** Threefold landing + 3-state Agent Trio orchestration studio. */
export default function HomePage() {
  const presets = useMemo(() => getPresets(), []);
  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [userLocked, setUserLocked] = useState(false);

  const stream = useAgentStream(presets[0]!.input);

  useEffect(() => {
    if (stream.view !== "form" || userLocked) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = setInterval(() => {
      setActivePresetIdx((prev) => {
        const next = (prev + 1) % presets.length;
        stream.setInput(presets[next]!.input);
        return next;
      });
    }, 5500);

    return () => clearInterval(timer);
  }, [stream.view, userLocked, presets, stream]);

  const scrollToStudio = () => {
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectPreset = (preset: PresetSample, idx?: number) => {
    const resolved = idx ?? presets.findIndex((p) => p.id === preset.id);
    if (resolved >= 0) setActivePresetIdx(resolved);
    setUserLocked(true);
    stream.setInput(preset.input);
    if (stream.view !== "form") stream.setView("form");
    scrollToStudio();
  };

  const runLiveDemo = () => {
    setActivePresetIdx(0);
    setUserLocked(true);
    scrollToStudio();
    stream.startPlan(presets[0]!.input);
  };

  return (
    <div id="top" className="flex min-h-svh flex-col">
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--primary)] focus:text-[var(--primary-foreground)] focus:px-4 focus:py-2 focus:text-sm"
      >
        Skip to Event Brief Studio
      </a>

      <Header
        presets={presets}
        onSelectPreset={(p) => selectPreset(p)}
        onPlanClick={scrollToStudio}
        onRunDemo={runLiveDemo}
      />

      <main className="flex-1">
        <div className="mx-auto max-w-[1280px] border-x border-[var(--border)]">
          <div className="mx-1 sm:mx-1.5 lg:mx-2 border-x border-[var(--border)]">
            <section className="relative z-20 w-full bg-[var(--background)] pt-16 sm:pt-24 md:pt-28 pb-16 px-4 sm:px-8">
              <div className="mx-auto max-w-3xl text-center space-y-6">
                <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-[var(--border-illustration)] bg-[var(--card)] px-3.5 py-1 text-xs font-medium text-[var(--muted-foreground)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--foreground)]" aria-hidden="true" />
                  <span>AI-native three-agent event orchestration</span>
                </div>

                <h1 className="animate-fade-in-up delay-75 font-serif text-4xl sm:text-6xl md:text-[64px] font-medium leading-[1.04] tracking-[-0.025em] text-[var(--foreground)]">
                  Orchestrate every event workflow with AI
                </h1>

                <p className="animate-fade-in-up delay-150 mx-auto max-w-2xl text-base sm:text-lg text-[var(--muted-foreground)] leading-relaxed">
                  Enter event type, date, budget, and number of guests. Mastermind
                  plans, Workhorse builds your Schedule, Budget split, and
                  Checklist, and Devil’s Advocate audits every rupee automatically.
                </p>

                <div className="animate-fade-in-up delay-225 pt-1 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={scrollToStudio}
                    className="min-h-11 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-6 py-2.5 text-sm font-medium hover:opacity-90 cursor-pointer"
                  >
                    Plan your event
                  </button>
                  <button
                    type="button"
                    onClick={runLiveDemo}
                    className="min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--card)] text-[var(--foreground)] px-6 py-2.5 text-sm font-medium hover:bg-[var(--accent)] cursor-pointer"
                  >
                    Watch live 3-agent demo
                  </button>
                </div>

                <p className="animate-fade-in delay-300 text-xs text-[var(--muted-foreground)]">
                  Powered by{" "}
                  <a href="#rules" className="underline underline-offset-4 hover:text-[var(--foreground)]">
                    9 deterministic guardrails
                  </a>{" "}
                  · PromptWars × Syntax Squad
                </p>
              </div>

              <StudioShell
                presets={presets}
                activePresetIdx={activePresetIdx}
                view={stream.view}
                input={stream.input}
                statuses={stream.statuses}
                round={stream.round}
                activeStep={stream.activeStep}
                feed={stream.feed}
                errorMessage={stream.errorMessage}
                plan={stream.plan}
                review={stream.review}
                auditTrail={stream.auditTrail}
                rounds={stream.rounds}
                issuesFixed={stream.issuesFixed}
                passedRules={stream.passedRules}
                handoffs={stream.handoffs}
                diffs={stream.diffs}
                timingsMs={stream.timingsMs}
                ticks={stream.ticks}
                changedIds={stream.changedIds}
                isRefining={stream.isRefining}
                onSelectPreset={selectPreset}
                onChangeInput={stream.setInput}
                onUserInteract={() => setUserLocked(true)}
                onStartPlan={() => stream.startPlan()}
                onCancel={stream.cancelRun}
                onToggleTick={stream.toggleTick}
                onRefine={stream.refinePlan}
                onReset={stream.resetAll}
              />
            </section>

            <VertexLandingSections
              presets={presets}
              onSelectPreset={(p) => selectPreset(p)}
              onPlanClick={scrollToStudio}
            />
          </div>
        </div>
      </main>

      <VertexBlackFooter
        presets={presets}
        onSelectPreset={(p) => selectPreset(p)}
      />
    </div>
  );
}
