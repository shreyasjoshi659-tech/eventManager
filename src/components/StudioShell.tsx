"use client";

import { Briefcase, Cake, GraduationCap, Music4, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { EventForm } from "@/components/EventForm";
import { LivePlanningView } from "@/components/LivePlanningView";
import { ResultsView } from "@/components/ResultsView";
import { DiamondDot } from "@/components/VertexPrimitives";
import type { ViewState } from "@/lib/hooks/useAgentStream";
import type { PresetSample } from "@/lib/presets";
import type {
  AgentRole,
  AuditTrailEntry,
  EventInput,
  FeedEvent,
  Plan,
  Review,
  RevisionDiff,
} from "@/lib/types";
import type { AgentStatus } from "@/components/AgentAvatar";

const PRESET_ACCENTS: Record<string, { color: string; Icon: typeof Music4 }> = {
  "college-fest": { color: "#FB7185", Icon: Music4 },
  workshop: { color: "#60A5FA", Icon: Briefcase },
  "birthday-party": { color: "#34D399", Icon: Cake },
  farewell: { color: "#F59E0B", Icon: GraduationCap },
};

function resolveWindowMeta(
  view: ViewState,
  round: number,
  activeAccent: string
): { dot: string; subtitle: string; badge: string } {
  if (view === "results") {
    return {
      dot: "var(--ok)",
      subtitle: "Audited Plan & Refine Workspace",
      badge: "STATE C · VERIFIED",
    };
  }
  if (view === "planning") {
    return {
      dot: "var(--workhorse)",
      subtitle: "Live 3-Agent SSE Stream",
      badge: `STATE B · ROUND ${round}/2`,
    };
  }
  return {
    dot: activeAccent,
    subtitle: "Brief & Pre-Flight Studio",
    badge: "STATE A · BRIEF",
  };
}

function PeekingPresetTabs({
  backPresets,
  hovered,
  onSelectPreset,
}: {
  backPresets: { preset: PresetSample; idx: number; depth: number }[];
  hovered: boolean;
  onSelectPreset: (preset: PresetSample, idx: number) => void;
}) {
  return (
    <div aria-label="Peeking sample event presets" className="hidden md:block">
      {backPresets.map(({ preset, idx, depth }) => {
        const accent = PRESET_ACCENTS[preset.id]?.color ?? "#60A5FA";
        const translateY = -depth * (hovered ? 40 : 36);
        const scale = 1 - depth * 0.026;
        const opacity = 1 - depth * 0.11;

        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset, idx)}
            style={{
              transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
              opacity,
              zIndex: 10 - depth,
              transition: "transform 420ms var(--ease-out-expo), opacity 320ms var(--ease-out-quart)",
            }}
            className="absolute inset-x-0 top-0 h-20 origin-top rounded-t-2xl border border-[var(--border-illustration)] bg-[var(--card)] px-5 py-3 text-left hover:border-[var(--ring)] cursor-pointer shadow-lg"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs truncate">
                <DiamondDot color={accent} />
                <span className="font-semibold text-[var(--foreground)]">{preset.label}</span>
                <span className="text-[var(--muted-foreground)]">·</span>
                <span className="text-[var(--muted-foreground)] truncate">{preset.tagline}</span>
              </div>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">{preset.badge}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function PresetPillSwitcher({
  presets,
  view,
  activePresetIdx,
  activeEventType,
  onSelectPreset,
}: {
  presets: PresetSample[];
  view: ViewState;
  activePresetIdx: number;
  activeEventType: string;
  onSelectPreset: (preset: PresetSample, idx: number) => void;
}) {
  return (
    <div className="no-print mt-6 flex justify-center">
      <div
        role="group"
        aria-label="Sample event preset switcher"
        className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-illustration)] bg-[var(--card)]/95 p-1.5 shadow-xl"
      >
        {presets.map((preset, idx) => {
          const meta = PRESET_ACCENTS[preset.id];
          const Icon = meta?.Icon ?? Sparkles;
          const isSelected =
            view === "form" && activePresetIdx === idx && activeEventType === preset.input.eventType;

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPreset(preset, idx)}
              className={`min-h-10 inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-medium border transition-all cursor-pointer ${
                isSelected
                  ? "bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border-illustration)] shadow-sm"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]/50"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StudioActivePane(props: {
  view: ViewState;
  input: EventInput;
  statuses: Record<AgentRole, AgentStatus>;
  round: number;
  activeStep: number;
  feed: FeedEvent[];
  errorMessage: string | null;
  plan: Plan | null;
  review: Review | null;
  auditTrail: AuditTrailEntry[];
  rounds: number;
  issuesFixed: number;
  passedRules: string[];
  handoffs: string[];
  diffs: RevisionDiff[];
  timingsMs?: { mastermind: number; workhorse: number; devil: number; total: number };
  ticks: Record<string, boolean>;
  changedIds: string[];
  isRefining: boolean;
  onChangeInput: (next: EventInput) => void;
  onUserInteract: () => void;
  onStartPlan: () => void;
  onCancel: () => void;
  onToggleTick: (id: string) => void;
  onRefine: (changeRequest: string) => void;
  onReset: () => void;
}) {
  if (props.view === "planning") {
    return (
      <LivePlanningView
        input={props.input}
        statuses={props.statuses}
        round={props.round}
        activeStep={props.activeStep}
        feed={props.feed}
        errorMessage={props.errorMessage}
        onCancel={props.onCancel}
        onRetry={props.onStartPlan}
      />
    );
  }
  if (props.view === "results" && props.plan && props.review) {
    return (
      <ResultsView
        input={props.input}
        plan={props.plan}
        review={props.review}
        auditTrail={props.auditTrail}
        rounds={props.rounds}
        issuesFixed={props.issuesFixed}
        feed={props.feed}
        ticks={props.ticks}
        changedIds={props.changedIds}
        passedRules={props.passedRules}
        handoffs={props.handoffs}
        diffs={props.diffs}
        timingsMs={props.timingsMs}
        isRefining={props.isRefining}
        onToggleTick={props.onToggleTick}
        onRefine={props.onRefine}
        onReset={props.onReset}
      />
    );
  }
  return (
    <EventForm
      value={props.input}
      onChange={props.onChangeInput}
      onUserInteract={props.onUserInteract}
      onSubmit={props.onStartPlan}
    />
  );
}

/** 4-Layer 3D Stacked Event Studio Window + Floating Bottom Pill Switcher. */
export function StudioShell({
  presets,
  activePresetIdx,
  view,
  input,
  statuses,
  round,
  activeStep,
  feed,
  errorMessage,
  plan,
  review,
  auditTrail,
  rounds,
  issuesFixed,
  passedRules,
  handoffs,
  diffs,
  timingsMs,
  ticks,
  changedIds,
  isRefining,
  onSelectPreset,
  onChangeInput,
  onUserInteract,
  onStartPlan,
  onCancel,
  onToggleTick,
  onRefine,
  onReset,
}: {
  presets: PresetSample[];
  activePresetIdx: number;
  view: ViewState;
  input: EventInput;
  statuses: Record<AgentRole, AgentStatus>;
  round: number;
  activeStep: number;
  feed: FeedEvent[];
  errorMessage: string | null;
  plan: Plan | null;
  review: Review | null;
  auditTrail: AuditTrailEntry[];
  rounds: number;
  issuesFixed: number;
  passedRules: string[];
  handoffs: string[];
  diffs: RevisionDiff[];
  timingsMs?: { mastermind: number; workhorse: number; devil: number; total: number };
  ticks: Record<string, boolean>;
  changedIds: string[];
  isRefining: boolean;
  onSelectPreset: (preset: PresetSample, idx: number) => void;
  onChangeInput: (next: EventInput) => void;
  onUserInteract: () => void;
  onStartPlan: () => void;
  onCancel: () => void;
  onToggleTick: (id: string) => void;
  onRefine: (changeRequest: string) => void;
  onReset: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const backPresets = useMemo(() => {
    const list: { preset: PresetSample; idx: number; depth: number }[] = [];
    for (let offset = 3; offset >= 1; offset--) {
      const idx = (activePresetIdx + offset) % presets.length;
      const preset = presets[idx];
      if (preset) list.push({ preset, idx, depth: offset });
    }
    return list;
  }, [activePresetIdx, presets]);

  const activePreset = presets[activePresetIdx] ?? presets[0]!;
  const activeAccent = PRESET_ACCENTS[activePreset.id]?.color ?? "var(--mastermind)";
  const winMeta = resolveWindowMeta(view, round, activeAccent);

  return (
    <div
      id="studio"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="scroll-mt-20 mx-auto max-w-5xl mt-14 md:mt-36 relative"
    >
      {view === "form" && (
        <PeekingPresetTabs backPresets={backPresets} hovered={hovered} onSelectPreset={onSelectPreset} />
      )}

      <div className="relative z-20 rounded-2xl border border-[var(--border-illustration)] bg-[var(--card)] shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-illustration)] bg-[var(--illustration)] px-4 sm:px-5 py-3">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <DiamondDot color={winMeta.dot} pulse={view === "planning"} />
            <span className="font-semibold text-[var(--foreground)] truncate">
              {input.eventType || "Custom Event"}
            </span>
            <span className="text-[var(--muted-foreground)]">·</span>
            <span className="text-[var(--muted-foreground)] truncate">
              {winMeta.subtitle}
            </span>
          </div>

          <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
            {winMeta.badge}
          </span>
        </div>

        <StudioActivePane
          view={view}
          input={input}
          statuses={statuses}
          round={round}
          activeStep={activeStep}
          feed={feed}
          errorMessage={errorMessage}
          plan={plan}
          review={review}
          auditTrail={auditTrail}
          rounds={rounds}
          issuesFixed={issuesFixed}
          passedRules={passedRules}
          handoffs={handoffs}
          diffs={diffs}
          timingsMs={timingsMs}
          ticks={ticks}
          changedIds={changedIds}
          isRefining={isRefining}
          onChangeInput={onChangeInput}
          onUserInteract={onUserInteract}
          onStartPlan={onStartPlan}
          onCancel={onCancel}
          onToggleTick={onToggleTick}
          onRefine={onRefine}
          onReset={onReset}
        />
      </div>

      <PresetPillSwitcher
        presets={presets}
        view={view}
        activePresetIdx={activePresetIdx}
        activeEventType={input.eventType}
        onSelectPreset={onSelectPreset}
      />
    </div>
  );
}
