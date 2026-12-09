"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentStatus } from "@/components/AgentAvatar";
import {
  consumeSseBody,
  readStored,
  routeSseEvent,
  STORAGE_PLAN_KEY,
  STORAGE_TICKS_KEY,
  type StoredState,
} from "@/lib/hooks/sseClient";
import type { AgentRole, EventInput, FeedEvent, Plan, Review } from "@/lib/types";

export type ViewState = "form" | "planning" | "results";
type ResultSlice = Omit<StoredState, "input" | "feed">;

const EMPTY_RESULT: ResultSlice = {
  plan: null as unknown as Plan,
  review: null as unknown as Review,
  auditTrail: [],
  rounds: 0,
  issuesFixed: 0,
  passedRules: [],
  handoffs: [],
  diffs: [],
  timingsMs: undefined,
};

function toResultSlice(saved: StoredState | null): ResultSlice | null {
  if (!saved) return null;
  return {
    plan: saved.plan,
    review: saved.review,
    auditTrail: saved.auditTrail,
    rounds: saved.rounds,
    issuesFixed: saved.issuesFixed,
    passedRules: saved.passedRules,
    handoffs: saved.handoffs,
    diffs: saved.diffs,
    timingsMs: saved.timingsMs,
  };
}

function buildStoredFromFinal(data: Record<string, unknown>, localFeed: FeedEvent[]): StoredState {
  return {
    input: data.input as EventInput,
    plan: data.plan as Plan,
    review: data.review as Review,
    auditTrail: (data.auditTrail ?? []) as StoredState["auditTrail"],
    rounds: Number(data.rounds ?? 0),
    issuesFixed: Number(data.issuesFixed ?? 0),
    passedRules: (data.passedRules ?? []) as string[],
    handoffs: (data.handoffs ?? []) as string[],
    diffs: (data.diffs ?? []) as StoredState["diffs"],
    timingsMs: data.timingsMs as StoredState["timingsMs"],
    feed: localFeed,
  };
}

function getInitialSnapshot(initialInput: EventInput) {
  const saved = readStored<StoredState>(STORAGE_PLAN_KEY);
  return {
    view: (saved?.plan ? "results" : "form") as ViewState,
    input: saved?.input ?? initialInput,
    feed: saved?.feed ?? [],
    result: toResultSlice(saved),
    ticks: readStored<Record<string, boolean>>(STORAGE_TICKS_KEY) ?? {},
  };
}

/** Manages the Threefold SSE stream, localStorage persistence, and State A/B/C transitions. */
export function useAgentStream(initialInput: EventInput) {
  const [init] = useState(() => getInitialSnapshot(initialInput));
  const [view, setView] = useState<ViewState>(init.view);
  const [input, setInput] = useState<EventInput>(init.input);
  const [statuses, setStatuses] = useState<Record<AgentRole, AgentStatus>>({ mastermind: "idle", workhorse: "idle", devil: "idle" });
  const [round, setRound] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [feed, setFeed] = useState<FeedEvent[]>(init.feed);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ResultSlice | null>(init.result);
  const [ticks, setTicks] = useState<Record<string, boolean>>(init.ticks);
  const [changedIds, setChangedIds] = useState<string[]>([]);
  const [isRefining, setIsRefining] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const toggleTick = useCallback((id: string) => {
    setTicks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try { localStorage.setItem(STORAGE_TICKS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    abortRef.current?.abort();
    try { localStorage.removeItem(STORAGE_PLAN_KEY); localStorage.removeItem(STORAGE_TICKS_KEY); } catch { /* ignore */ }
    setResult(null); setFeed([]); setTicks({}); setChangedIds([]); setErrorMessage(null); setView("form");
  }, []);

  const cancelRun = useCallback(() => { abortRef.current?.abort(); setView("form"); }, []);

  const streamEndpoint = useCallback(async (url: string, payload: unknown, isRefine: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (!isRefine) { setView("planning"); setFeed([]); } else setIsRefining(true);
    setErrorMessage(null); setRound(0); setActiveStep(0);
    setStatuses({ mastermind: "idle", workhorse: "idle", devil: "idle" });
    const localFeed: FeedEvent[] = isRefine ? [...feed] : [];

    const applyFinal = (data: Record<string, unknown>) => {
      setActiveStep(4);
      const nextStored = buildStoredFromFinal(data, localFeed);
      const updated = (data.changedIds ?? []) as string[];
      setInput(nextStored.input); setResult(nextStored); setChangedIds(updated); setView("results");
      if (updated.length > 0) setTimeout(() => setChangedIds([]), 3200);
      try { localStorage.setItem(STORAGE_PLAN_KEY, JSON.stringify(nextStored)); } catch { /* ignore */ }
    };

    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: controller.signal });
      await consumeSseBody(res, (evName, data) => routeSseEvent(evName, data, { setRound, setActiveStep, setStatuses, setErrorMessage, applyFinal, pushFeed: (e) => { localFeed.push(e); setFeed([...localFeed]); } }));
    } catch (err) {
      setErrorMessage((err as Error).name === "AbortError" ? "Cancelled by user." : (err as Error).message);
    } finally { setIsRefining(false); }
  }, [feed]);

  const startPlan = useCallback((override?: EventInput) => {
    const target = override ?? input;
    if (override) setInput(override);
    setTicks({});
    try { localStorage.removeItem(STORAGE_TICKS_KEY); } catch { /* ignore */ }
    void streamEndpoint("/api/plan", target, false);
  }, [input, streamEndpoint]);

  const refinePlan = useCallback((changeRequest: string) => {
    if (!result?.plan) return;
    void streamEndpoint("/api/refine", { input, currentPlan: result.plan, changeRequest }, true);
  }, [input, result, streamEndpoint]);

  const activeResult = result ?? EMPTY_RESULT;
  return {
    view, setView, input, setInput, statuses, round, activeStep, feed, errorMessage,
    plan: result ? activeResult.plan : null, review: result ? activeResult.review : null,
    auditTrail: activeResult.auditTrail, rounds: activeResult.rounds, issuesFixed: activeResult.issuesFixed,
    passedRules: activeResult.passedRules, handoffs: activeResult.handoffs, diffs: activeResult.diffs,
    timingsMs: activeResult.timingsMs, ticks, changedIds, isRefining,
    toggleTick, resetAll, cancelRun, startPlan, refinePlan,
  };
}
