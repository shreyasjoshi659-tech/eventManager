import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventForm } from "@/components/EventForm";
import { FeedList } from "@/components/FeedList";
import { LivePlanningView } from "@/components/LivePlanningView";
import { ResultsView } from "@/components/ResultsView";
import {
  buildBalancedBudget,
  buildBalancedChecklist,
  buildBalancedSchedule,
} from "@/lib/agents/mockBuilders";
import type { EventInput, FeedEvent, Review } from "@/lib/types";

const baseInput: EventInput = {
  eventType: "College fest",
  date: "2027-01-24",
  budget: 60000,
  guests: 150,
  city: "Bengaluru",
  startTime: "10:00",
  durationHours: 8,
  notes: "DJ and stage lighting",
};

describe("React Testing Library component tests", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("EventForm shows live budget-per-guest, validates fields, supports radiogroup arrow keys, and blocks invalid submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    let current = { ...baseInput };

    const { rerender } = render(
      <EventForm
        value={current}
        onChange={(next) => {
          current = next;
          rerender(
            <EventForm value={current} onChange={(n) => { current = n; }} onSubmit={onSubmit} />
          );
        }}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText("₹400 per guest")).toBeInTheDocument();

    const festRadio = screen.getByRole("radio", { name: "College fest" });
    festRadio.focus();
    await user.keyboard("{ArrowRight}");
    expect(current.eventType).toBe("Workshop");

    // Invalid budget disables submit
    rerender(
      <EventForm
        value={{ ...baseInput, budget: 500 }}
        onChange={() => {}}
        onSubmit={onSubmit}
      />
    );
    expect(screen.getByRole("button", { name: /Assemble the trio/i })).toBeDisabled();
  });

  it("LivePlanningView and FeedList render status pills, expandable details, send-back severity chips, and plain-text XSS safety", async () => {
    const user = userEvent.setup();
    const feed: FeedEvent[] = [
      {
        id: "f1",
        timestamp: "10:00:01",
        type: "agent_done",
        agent: "mastermind",
        round: 0,
        summary: '<script>alert("xss")</script> Safe text',
        details: ["T1 (Assigned to: Workhorse): Draft timeline"],
      },
      {
        id: "f2",
        timestamp: "10:00:02",
        type: "rules_checked",
        round: 0,
        passedRules: [],
        failures: [
          {
            id: "R1",
            rule: "budget_sum_exact",
            label: "Exact INR budget sum (±₹1)",
            category: "overspending",
            target: "budget.B2",
            problem: "Overspending by ₹3,000",
            fix: "Cut B2",
            severity: "high",
          },
        ],
      },
      {
        id: "f3",
        timestamp: "10:00:03",
        type: "send_back",
        round: 1,
        issues: [
          {
            id: "I1",
            severity: "high",
            category: "overspending",
            target: "budget.B2",
            problem: '<img src=x onerror="alert(1)"> Over budget',
            fix: "Reduce decor",
            source: "rule",
          },
        ],
      },
    ];

    render(
      <LivePlanningView
        input={baseInput}
        statuses={{ mastermind: "done", workhorse: "thinking", devil: "sent_back" }}
        round={1}
        activeStep={3}
        feed={feed}
        errorMessage={null}
        onCancel={() => {}}
        onRetry={() => {}}
      />
    );

    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Thinking")).toBeInTheDocument();
    expect(screen.getByText("Sent back")).toBeInTheDocument();
    expect(screen.getByText(/Sent back to Workhorse · Round 1 of 2/)).toBeInTheDocument();
    // Script tag is rendered safely as plain text, not executed
    expect(screen.getByText(/<script>alert\("xss"\)<\/script>/)).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();

    await user.click(screen.getByRole("button", { name: /Inspect payload/i }));
    expect(screen.getByText(/Assigned to: Workhorse/)).toBeInTheDocument();

    render(<FeedList feed={feed} />);
  });

  it("ResultsView supports WAI-ARIA tab arrow navigation, checklist ticks, clickable audit links, and Refine submission", async () => {
    const user = userEvent.setup();
    const plan = {
      schedule: buildBalancedSchedule(baseInput),
      budget: buildBalancedBudget(baseInput),
      checklist: buildBalancedChecklist(baseInput),
    };
    const review: Review = {
      verdict: "APPROVED",
      issues: [],
      risks: [{ risk: "Rain", mitigation: "Backup hall" }],
    };
    const onToggleTick = vi.fn();
    const onRefine = vi.fn();

    render(
      <ResultsView
        input={baseInput}
        plan={plan}
        review={review}
        auditTrail={[
          {
            id: "A1",
            round: 1,
            severity: "high",
            category: "overspending",
            target: "budget.B2",
            problem: "Overspending fixed",
            fix: "Trimmed lighting",
            status: "fixed",
          },
        ]}
        rounds={1}
        issuesFixed={1}
        feed={[]}
        ticks={{ C1: true }}
        changedIds={[]}
        passedRules={["Exact INR budget sum (±₹1)"]}
        handoffs={["Mastermind → assigned T1..T6 to Workhorse"]}
        diffs={[{ round: 1, target: "budget.B2", before: "₹15,000", after: "₹12,000" }]}
        timingsMs={{ mastermind: 20, workhorse: 30, devil: 10, total: 60 }}
        isRefining={false}
        onToggleTick={onToggleTick}
        onRefine={onRefine}
        onReset={() => {}}
      />
    );

    const scheduleTab = screen.getByRole("tab", { name: /Schedule/i });
    scheduleTab.focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Budget split/i })).toHaveAttribute("aria-selected", "true");
    });
    await waitFor(() => {
      expect(screen.getByRole("img", { name: /Budget split donut chart/i })).toBeInTheDocument();
    });

    await user.keyboard("{ArrowRight}");
    await waitFor(() => {
      expect(screen.getByText(/Execution progress/)).toBeInTheDocument();
    });

    const firstCheckbox = screen.getAllByRole("checkbox")[0]!;
    await user.click(firstCheckbox);
    expect(onToggleTick).toHaveBeenCalled();

    screen.getByRole("tab", { name: /Checklist/i }).focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => {
      expect(screen.getByText(/Why this plan is ready to use/i)).toBeInTheDocument();
    });

    // Click issue target jumps to Budget tab
    await user.click(screen.getByRole("button", { name: /budget\.B2/i }));
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: /Budget split/i })).toHaveAttribute("aria-selected", "true");
    });

    // Refine box submission
    const refineBox = screen.getByLabelText(/Ask the trio for a change/i);
    await user.type(refineBox, "Cut the budget to ₹50,000");
    await user.click(screen.getByRole("button", { name: /Apply change/i }));
    expect(onRefine).toHaveBeenCalledWith("Cut the budget to ₹50,000");
  });
});
