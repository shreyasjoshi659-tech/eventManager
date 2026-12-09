import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventForm } from "@/components/EventForm";
import { ResultsView } from "@/components/ResultsView";
import { LivePlanningView } from "@/components/LivePlanningView";
import { CheckedBadge } from "@/components/results/CheckedBadge";
import { getPresets } from "@/lib/presets";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";

describe("EventForm extra validation, custom event type, and optional controls", () => {
  it("supports custom 'Other' event type, guest +/-5 steppers, budget formatting, and error states", async () => {
    const user = userEvent.setup();
    const initial = getPresets()[0]!.input;
    const onChange = vi.fn();
    const onSubmit = vi.fn();

    const { rerender } = render(
      <EventForm value={initial} onChange={onChange} onSubmit={onSubmit} />
    );

    // Click +/- guest steppers
    await user.click(screen.getByRole("button", { name: /Increase number of guests/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ guests: 155 }));
    await user.click(screen.getByRole("button", { name: /Decrease number of guests/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ guests: 145 }));

    // Select "Other" radio to reveal custom event input
    await user.click(screen.getByRole("radio", { name: "Other" }));
    const customInput = screen.getByLabelText(/Custom event type/i);
    expect(customInput).toBeInTheDocument();
    await user.type(customInput, "R");
    expect(onChange).toHaveBeenCalled();

    // Update city, startTime, duration, notes
    fireEvent.change(screen.getByLabelText(/City/i), { target: { value: "Pune" } });
    fireEvent.change(screen.getByLabelText(/Start time/i), { target: { value: "11:00" } });
    fireEvent.change(screen.getByLabelText(/Duration/i), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText(/Constraints/i), { target: { value: "Stage lighting" } });

    // Submit with invalid fields shows alert errors
    rerender(
      <EventForm
        value={{ ...initial, eventType: "x", budget: 100, guests: 2, date: "2020-01-01" }}
        onChange={onChange}
        onSubmit={onSubmit}
      />
    );
    const form = screen.getByRole("button", { name: /Assemble the trio/i }).closest("form")!;
    fireEvent.submit(form);
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(4);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("ResultsView export, quick-refine chips, and CheckedBadge", () => {
  it("supports Copy as text, Download PDF, quick-refine chips, Review feed drawer, and CheckedBadge", async () => {
    const user = userEvent.setup();
    const preset = getPresets()[0]!;
    const plan = {
      budget: buildBalancedBudget(preset.input),
      schedule: buildBalancedSchedule({ ...preset.input, durationHours: 48 }),
      checklist: buildBalancedChecklist(preset.input),
    };
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const printMock = vi.spyOn(window, "print").mockImplementation(() => {});
    const onRefine = vi.fn();

    render(
      <>
        <CheckedBadge rules={["Exact INR budget sum (±₹1)", "Chronological non-overlapping slots"]} />
        <ResultsView
          input={preset.input}
          plan={plan}
          review={{ verdict: "NEEDS_REVISION", summary: "Tight", issues: [], risks: [{ risk: "Rain", mitigation: "Tent" }] }}
          auditTrail={[
            {
              round: 1,
              severity: "low",
              category: "forgotten_items",
              target: "schedule.S1",
              problem: "Buffer check",
              fix: "Extend 10m",
              status: "tip",
            },
          ]}
          rounds={2}
          issuesFixed={0}
          feed={[
            {
              id: "f1",
              timestamp: "10:00:01",
              type: "agent_done",
              agent: "mastermind",
              round: 0,
              summary: "Mastermind planned 6 tasks",
              details: ["Assumed campus venue"],
              durationMs: 120,
              handoff: "Mastermind → Workhorse",
            },
          ]}
          ticks={{}}
          changedIds={["B1"]}
          passedRules={["Exact INR budget sum (±₹1)", "Chronological non-overlapping slots"]}
          handoffs={["Mastermind → Workhorse"]}
          diffs={[{ round: 1, target: "schedule.S1", before: "10:00", after: "10:15" }]}
          timingsMs={{ mastermind: 100, workhorse: 200, devil: 100, total: 400 }}
          isRefining={false}
          onToggleTick={() => {}}
          onRefine={onRefine}
          onReset={() => {}}
        />
      </>
    );

    await user.click(screen.getByRole("button", { name: /Download PDF/i }));
    expect(printMock).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Copy as text/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });

    await user.click(screen.getByRole("button", { name: /Add a photo booth/i }));
    await user.click(screen.getByRole("button", { name: /Apply change/i }));
    expect(onRefine).toHaveBeenCalledWith("Add a photo booth");

    // Jump to Review tab and open full live agent trace
    await user.click(screen.getByRole("tab", { name: /Review/i }));
    await waitFor(() => {
      expect(screen.getByText(/Why this plan is ready to use/i)).toBeInTheDocument();
    });
    const traceBtn = screen.queryByRole("button", { name: /agent log|trace/i });
    if (traceBtn) await user.click(traceBtn);

    printMock.mockRestore();
  });

  it("LivePlanningView renders error retry and cancel callbacks cleanly", async () => {
    const user = userEvent.setup();
    const initial = getPresets()[0]!.input;
    const onCancel = vi.fn();
    const onRetry = vi.fn();
    const { rerender } = render(
      <LivePlanningView
        input={initial}
        statuses={{ mastermind: "done", workhorse: "thinking", devil: "idle" }}
        round={1}
        activeStep={1}
        feed={[
          {
            id: "r1",
            timestamp: "10:00:02",
            type: "rules_checked",
            round: 1,
            passedRules: ["Rule A"],
            failures: [],
          },
        ]}
        errorMessage="Rate limit hit"
        onCancel={onCancel}
        onRetry={onRetry}
      />
    );
    await user.click(screen.getByRole("button", { name: /Retry run/i }));
    expect(onRetry).toHaveBeenCalled();

    rerender(
      <LivePlanningView
        input={initial}
        statuses={{ mastermind: "done", workhorse: "thinking", devil: "idle" }}
        round={1}
        activeStep={1}
        feed={[]}
        errorMessage={null}
        onCancel={onCancel}
        onRetry={onRetry}
      />
    );
    await user.click(screen.getByRole("button", { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});
