"use client";

import { ArrowLeft, Monitor, Smartphone, Tag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SectionDivider, ThreefoldKnotLogo } from "@/components/VertexPrimitives";

type WireState = "A" | "B" | "C";

function WireBox({
  label,
  annotation,
  showAnnotations,
  className = "",
  children,
}: {
  label: string;
  annotation?: string;
  showAnnotations: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative border border-dashed border-[#3a3a3a] bg-[#191919] rounded-xl p-3.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#ebebeb]">
          {label}
        </span>
        {showAnnotations && annotation && (
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#fafafa] text-[#171717] font-semibold">
            {annotation}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function WireStateA({ viewport, showAnnotations }: { viewport: "desktop" | "mobile"; showAnnotations: boolean }) {
  return (
    <>
      <WireBox label="Centered Editorial Serif Hero" annotation="Newsreader 64px + Stagger Reveal" showAnnotations={showAnnotations} className="text-center space-y-2">
        <div className="mx-auto w-56 rounded-full border border-[#2e2e2e] py-1 text-[11px] font-mono text-[#9b9b9b]">
          AI-native three-agent orchestration
        </div>
        <p className="font-serif text-2xl text-white">Orchestrate every event workflow with AI</p>
      </WireBox>
      <WireBox label="4-Layer 3D Stacked Preset Windows + Brief Studio" annotation="P0 Form + P1 Presets" showAnnotations={showAnnotations} className="space-y-3">
        <div className={`grid gap-3 pt-1 ${viewport === "mobile" ? "grid-cols-1" : "grid-cols-[1fr_1.2fr]"}`}>
          <div className="rounded-lg border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono text-[#9b9b9b]">
            <p className="text-white">LEFT PANE · FR1 Event Brief</p>
            <p>[Fest] [Workshop] [Birthday] [Farewell] [Other]</p>
            <p>[Date] [- Guests +] [₹ Budget → ₹/guest]</p>
            <div className="rounded bg-white text-black py-1.5 text-center font-semibold">Assemble the trio → POST /api/plan</div>
          </div>
          <div className="rounded-lg border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono text-[#9b9b9b]">
            <p className="text-white">RIGHT PANE · Pre-Flight Highlights</p>
            <div className="rounded border border-[#2e2e2e] p-2">Summary + Food Sanity Band + 8% Buffer</div>
          </div>
        </div>
      </WireBox>
      <SectionDivider />
    </>
  );
}

function WireStateB({ viewport, showAnnotations }: { viewport: "desktop" | "mobile"; showAnnotations: boolean }) {
  return (
    <WireBox label="Active Studio Window · State B (Live SSE Stream)" annotation="aria-live=polite + AbortController" showAnnotations={showAnnotations} className="space-y-3">
      <div className={`grid gap-3 ${viewport === "mobile" ? "grid-cols-1" : "grid-cols-[240px_1fr]"}`}>
        <div className="rounded border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono">
          <p className="text-[#9b9b9b]">AGENT RAIL · ROUND 1/2</p>
          <div className="border border-[#2e2e2e] rounded p-2">M · Mastermind [Verified]</div>
          <div className="border border-[#2e2e2e] rounded p-2">W · Workhorse [Thinking…]</div>
          <div className="border border-[#2e2e2e] rounded p-2 text-rose-400">D · Devil’s Advocate [Sent back]</div>
        </div>
        <div className="rounded border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono">
          <div className="border border-rose-500/40 bg-rose-500/10 rounded p-2.5 text-rose-300">
            SEND-BACK CARD (Round 1 of 2): Overspending + Clashing timings → Workhorse
          </div>
        </div>
      </div>
    </WireBox>
  );
}

function WireStateC({ viewport, showAnnotations }: { viewport: "desktop" | "mobile"; showAnnotations: boolean }) {
  return (
    <WireBox label="Active Studio Window · State C (Audited Plan + Refine)" annotation="P0 Outputs + P1 Export/Refine" showAnnotations={showAnnotations} className="space-y-3">
      <div className="flex items-center justify-between rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-mono">
        <span className="text-emerald-300">APPROVED · 2 issues caught, 2 fixed across 1 revision</span>
        <span className="border border-[#3a3a3a] px-2 py-0.5 rounded text-white">[Start new plan]</span>
      </div>
      <div className={`grid gap-3 ${viewport === "mobile" ? "grid-cols-1" : "grid-cols-[1fr_240px]"}`}>
        <div className="rounded border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono">
          <p>Tabs: [Schedule] [Budget split] [Checklist] [Review]</p>
        </div>
        <div className="rounded border border-[#2e2e2e] bg-[#141414] p-3 space-y-2 text-xs font-mono">
          <p>Export PDF · Copy text · Refine POST /api/refine</p>
        </div>
      </div>
    </WireBox>
  );
}

/** Interactive architectural wireframe blueprint for Threefold. */
export default function WireframePage() {
  const [wireState, setWireState] = useState<WireState>("A");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [showAnnotations, setShowAnnotations] = useState(true);

  return (
    <div className="min-h-screen bg-[#121212] text-[#ebebeb]">
      <header className="sticky top-0 z-30 border-b border-[#242424] bg-[#121212]/95 backdrop-blur-sm px-4 sm:px-6 py-3">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#2e2e2e] bg-[#191919] px-3 py-1.5 text-xs font-medium hover:bg-[#242424]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Live Studio
            </Link>
            <div className="flex items-center gap-2">
              <ThreefoldKnotLogo className="h-5 w-5" />
              <h1 className="text-sm font-semibold">Threefold · Architectural Wireframe</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#2e2e2e] p-0.5 bg-[#191919]">
              {([
                { id: "A", label: "State A: Stacked Studio" },
                { id: "B", label: "State B: Live SSE Loop" },
                { id: "C", label: "State C: Audited Plan" },
              ] as const).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setWireState(s.id)}
                  className={`min-h-9 px-2.5 py-1 text-xs rounded-md font-medium cursor-pointer ${
                    wireState === s.id ? "bg-[#fafafa] text-[#171717]" : "text-[#9b9b9b] hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-[#2e2e2e] p-0.5 bg-[#191919]">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`min-h-9 inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  viewport === "desktop" ? "bg-[#fafafa] text-[#171717]" : "text-[#9b9b9b]"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`min-h-9 inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  viewport === "mobile" ? "bg-[#fafafa] text-[#171717]" : "text-[#9b9b9b]"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Mobile
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAnnotations((v) => !v)}
              className={`min-h-9 inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                showAnnotations ? "border-[#fafafa] bg-[#fafafa] text-[#171717] font-medium" : "border-[#2e2e2e] bg-[#191919] text-[#9b9b9b]"
              }`}
            >
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              {showAnnotations ? "Specs On" : "Specs Off"}
            </button>
          </div>
        </div>
      </header>

      <main className="py-8 px-4 flex justify-center">
        <div className={`w-full transition-all duration-200 border-x border-[#242424] ${viewport === "mobile" ? "max-w-[390px]" : "max-w-5xl"}`}>
          <div className="mx-1.5 border-x border-[#242424] bg-[#121212] space-y-6 py-6 px-4 sm:px-6">
            {wireState === "A" && <WireStateA viewport={viewport} showAnnotations={showAnnotations} />}
            {wireState === "B" && <WireStateB viewport={viewport} showAnnotations={showAnnotations} />}
            {wireState === "C" && <WireStateC viewport={viewport} showAnnotations={showAnnotations} />}
          </div>
        </div>
      </main>
    </div>
  );
}
