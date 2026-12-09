import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeAgentStep,
  consumeSseBody,
  parseSseChunk,
  readStored,
  routeSseEvent,
  STORAGE_PLAN_KEY,
  STORAGE_TICKS_KEY,
  type StreamUiActions,
} from "@/lib/hooks/sseClient";
import { useAgentStream } from "@/lib/hooks/useAgentStream";
import { getPresets } from "@/lib/presets";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";

function makeSseResponse(chunks: string[], ok = true, status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, { status, headers: { "Content-Type": "text/event-stream" } });
}

describe("sseClient helpers", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("readStored returns parsed JSON, null on missing key, and null on malformed JSON", () => {
    expect(readStored("missing")).toBeNull();
    localStorage.setItem("bad", "{not json");
    expect(readStored("bad")).toBeNull();
    localStorage.setItem("good", JSON.stringify({ ok: true }));
    expect(readStored<{ ok: boolean }>("good")).toEqual({ ok: true });
  });

  it("parseSseChunk extracts event name and JSON payload, or null when empty", () => {
    expect(parseSseChunk(": keepalive\n")).toBeNull();
    expect(parseSseChunk('event: agent_start\ndata: {"agent":"mastermind","round":0}')).toEqual({
      evName: "agent_start",
      data: { agent: "mastermind", round: 0 },
    });
    expect(parseSseChunk('data: {"ok":1}')).toEqual({
      evName: "message",
      data: { ok: 1 },
    });
  });

  it("computeAgentStep maps agents and rounds to timeline indices 0..3", () => {
    expect(computeAgentStep("mastermind", 0)).toBe(0);
    expect(computeAgentStep("workhorse", 0)).toBe(1);
    expect(computeAgentStep("devil", 0)).toBe(2);
    expect(computeAgentStep("workhorse", 1)).toBe(3);
  });

  it("consumeSseBody throws on non-ok or bodyless responses and streams split chunks", async () => {
    await expect(consumeSseBody(new Response(null, { status: 500 }), () => {})).rejects.toThrow(/500/);
    const okNoBody = new Response(null, { status: 200 });
    await expect(consumeSseBody(okNoBody, () => {})).rejects.toThrow();

    const received: Array<{ ev: string; data: Record<string, unknown> }> = [];
    const res = makeSseResponse([
      'event: agent_start\ndata: {"agent":"master',
      'mind","round":0}\n\nevent: error\ndata: {"message":"boom"}\n\n',
    ]);
    await consumeSseBody(res, (ev, data) => received.push({ ev, data }));
    expect(received).toHaveLength(2);
    expect(received[0]).toEqual({ ev: "agent_start", data: { agent: "mastermind", round: 0 } });
    expect(received[1]).toEqual({ ev: "error", data: { message: "boom" } });
  });

  it("routeSseEvent dispatches every SSE event type cleanly and ignores unknown events", () => {
    const pushFeed = vi.fn();
    const applyFinal = vi.fn();
    const setErrorMessage = vi.fn();
    const setRound = vi.fn();
    const setActiveStep = vi.fn();
    const setStatuses = vi.fn();
    const ui: StreamUiActions = { setRound, setActiveStep, setStatuses, pushFeed, applyFinal, setErrorMessage };

    routeSseEvent("agent_start", { agent: "mastermind" }, ui);
    expect(setRound).toHaveBeenCalledWith(0);
    expect(setActiveStep).toHaveBeenCalledWith(0);

    routeSseEvent("agent_done", { agent: "workhorse", round: 1, summary: "Drafted", durationMs: 42, handoff: "Done" }, ui);
    expect(pushFeed).toHaveBeenCalledWith(expect.objectContaining({ type: "agent_done", agent: "workhorse", durationMs: 42, handoff: "Done" }));

    routeSseEvent("rules_checked", { round: 1, passedRules: ["Rule A"], failures: [] }, ui);
    expect(pushFeed).toHaveBeenCalledWith(expect.objectContaining({ type: "rules_checked", passedRules: ["Rule A"] }));

    routeSseEvent("send_back", { issues: [] }, ui);
    expect(setActiveStep).toHaveBeenCalledWith(3);
    expect(pushFeed).toHaveBeenCalledWith(expect.objectContaining({ type: "send_back", round: 1 }));

    routeSseEvent("final", { rounds: 1 }, ui);
    expect(applyFinal).toHaveBeenCalledWith({ rounds: 1 });

    routeSseEvent("error", {}, ui);
    expect(setErrorMessage).toHaveBeenCalledWith("Planning failed");

    routeSseEvent("unknown_event", { x: 1 }, ui);
  });
});

describe("useAgentStream hook", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("hydrates saved results from localStorage and toggles/persists checklist ticks", () => {
    const preset = getPresets()[0]!;
    const plan = {
      budget: buildBalancedBudget(preset.input),
      schedule: buildBalancedSchedule(preset.input),
      checklist: buildBalancedChecklist(preset.input),
    };
    localStorage.setItem(
      STORAGE_PLAN_KEY,
      JSON.stringify({
        input: preset.input,
        plan,
        review: { verdict: "APPROVED", summary: "OK", issues: [], risks: [] },
        auditTrail: [],
        rounds: 1,
        issuesFixed: 0,
        passedRules: [],
        handoffs: [],
        diffs: [],
        feed: [],
      })
    );
    localStorage.setItem(STORAGE_TICKS_KEY, JSON.stringify({ C1: true }));

    const { result } = renderHook(() => useAgentStream(preset.input));
    expect(result.current.view).toBe("results");
    expect(result.current.ticks).toEqual({ C1: true });

    act(() => {
      result.current.toggleTick("C2");
    });
    expect(result.current.ticks).toEqual({ C1: true, C2: true });
    expect(JSON.parse(localStorage.getItem(STORAGE_TICKS_KEY) || "{}")).toEqual({ C1: true, C2: true });

    act(() => {
      result.current.resetAll();
    });
    expect(result.current.view).toBe("form");
    expect(result.current.plan).toBeNull();
    expect(localStorage.getItem(STORAGE_PLAN_KEY)).toBeNull();
  });

  it("streams /api/plan and /api/refine through to results and supports cancelRun", async () => {
    const preset = getPresets()[0]!;
    const plan = {
      budget: buildBalancedBudget(preset.input),
      schedule: buildBalancedSchedule(preset.input),
      checklist: buildBalancedChecklist(preset.input),
    };
    const finalPayload = {
      input: preset.input,
      plan,
      review: { verdict: "APPROVED", summary: "All good", issues: [], risks: [] },
      auditTrail: [],
      rounds: 1,
      issuesFixed: 0,
      passedRules: ["Rule 1"],
      handoffs: ["H1"],
      diffs: [],
      changedIds: ["B1"],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      makeSseResponse([
        'event: agent_start\ndata: {"agent":"mastermind","round":0}\n\n',
        'event: agent_done\ndata: {"agent":"mastermind","round":0,"summary":"Planned"}\n\n',
        `event: final\ndata: ${JSON.stringify(finalPayload)}\n\n`,
      ])
    );

    const { result } = renderHook(() => useAgentStream(preset.input));
    expect(result.current.view).toBe("form");

    // refinePlan is a no-op before a plan exists
    act(() => {
      result.current.refinePlan("Cut budget");
    });
    expect(globalThis.fetch).not.toHaveBeenCalled();

    act(() => {
      result.current.startPlan(preset.input);
    });

    await waitFor(() => {
      expect(result.current.view).toBe("results");
    });
    expect(result.current.plan?.budget).toHaveLength(5);
    expect(result.current.changedIds).toEqual(["B1"]);

    // Refine stream
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      makeSseResponse([
        `event: final\ndata: ${JSON.stringify({ ...finalPayload, changedIds: [] })}\n\n`,
      ])
    );
    act(() => {
      result.current.refinePlan("Start at 11:00 AM");
    });
    await waitFor(() => {
      expect(result.current.isRefining).toBe(false);
    });

    // Error stream + cancelRun
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Network down"));
    act(() => {
      result.current.startPlan();
    });
    await waitFor(() => {
      expect(result.current.errorMessage).toBe("Network down");
    });

    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(abortErr);
    act(() => {
      result.current.startPlan();
    });
    await waitFor(() => {
      expect(result.current.errorMessage).toBe("Cancelled by user.");
    });

    act(() => {
      result.current.cancelRun();
    });
    expect(result.current.view).toBe("form");
  });
});
