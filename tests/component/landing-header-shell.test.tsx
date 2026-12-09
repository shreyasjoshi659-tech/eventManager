import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Header } from "@/components/Header";
import { StudioShell } from "@/components/StudioShell";
import { VertexLandingSections } from "@/components/VertexLandingSections";
import { VertexBlackFooter } from "@/components/landing/VertexBlackFooter";
import { DiamondDot, Reveal, SectionDivider, ThreefoldKnotLogo } from "@/components/VertexPrimitives";
import { getPresets } from "@/lib/presets";
import { buildBalancedBudget, buildBalancedChecklist, buildBalancedSchedule } from "@/lib/agents/mockBuilders";

describe("VertexPrimitives, Header, StudioShell, Landing & Footer", () => {
  it("VertexPrimitives render dividers, diamond dot, logo, and reveal container", () => {
    const { container } = render(
      <>
        <SectionDivider />
        <DiamondDot color="#fff" pulse />
        <ThreefoldKnotLogo />
        <Reveal delayMs={50}>
          <span>Revealed Child</span>
        </Reveal>
      </>
    );
    expect(screen.getByText("Revealed Child")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("Header supports theme toggle, Ctrl+K modal search/empty state/selection, ESC close, and mobile menu", async () => {
    const user = userEvent.setup();
    const presets = getPresets();
    const onSelectPreset = vi.fn();
    const onPlanClick = vi.fn();
    const onRunDemo = vi.fn();

    render(
      <Header
        presets={presets}
        onSelectPreset={onSelectPreset}
        onPlanClick={onPlanClick}
        onRunDemo={onRunDemo}
      />
    );

    // Toggle theme dark -> light
    await user.click(screen.getByRole("button", { name: /Switch to light theme/i }));
    expect(document.documentElement.classList.contains("light")).toBe(true);

    // Open search modal via Ctrl+K
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const searchInput = await screen.findByPlaceholderText(/Jump to event preset/i);
    await user.type(searchInput, "zzz-no-match");
    expect(screen.getByText(/No matching presets/i)).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "Workshop");
    await user.click(screen.getByRole("button", { name: /Workshop/i }));
    expect(onSelectPreset).toHaveBeenCalledWith(expect.objectContaining({ id: "workshop" }));

    // Reopen and close via Escape
    await user.click(screen.getByRole("button", { name: /Quick search presets/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Mobile drawer toggle + demo + CTA
    await user.click(screen.getByRole("button", { name: /Toggle menu/i }));
    await user.click(screen.getByRole("button", { name: /Run 1-Click College Fest Demo/i }));
    expect(onRunDemo).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Get Started/i }));
    expect(onPlanClick).toHaveBeenCalled();
  });

  it("StudioShell renders State A peeking cards/switcher, State B planning view, and State C results view", async () => {
    const user = userEvent.setup();
    const presets = getPresets();
    const onSelectPreset = vi.fn();
    const input = presets[0]!.input;
    const plan = {
      budget: buildBalancedBudget(input),
      schedule: buildBalancedSchedule(input),
      checklist: buildBalancedChecklist(input),
    };

    const baseProps = {
      presets,
      activePresetIdx: 0,
      input,
      statuses: { mastermind: "idle" as const, workhorse: "idle" as const, devil: "idle" as const },
      round: 0,
      activeStep: 0,
      feed: [],
      errorMessage: null,
      plan,
      review: { verdict: "APPROVED" as const, summary: "All good", issues: [], risks: [] },
      auditTrail: [],
      rounds: 1,
      issuesFixed: 0,
      passedRules: [],
      handoffs: [],
      diffs: [],
      ticks: {},
      changedIds: [],
      isRefining: false,
      onSelectPreset,
      onChangeInput: () => {},
      onUserInteract: () => {},
      onStartPlan: () => {},
      onCancel: () => {},
      onToggleTick: () => {},
      onRefine: () => {},
      onReset: () => {},
    };

    const { rerender } = render(<StudioShell view="form" {...baseProps} />);
    await user.hover(screen.getByRole("group", { name: /Sample event preset switcher/i }));
    await user.click(screen.getByRole("button", { name: "Workshop" }));
    expect(onSelectPreset).toHaveBeenCalledWith(expect.objectContaining({ id: "workshop" }), 1);

    rerender(<StudioShell view="planning" {...baseProps} round={1} />);
    expect(screen.getByText(/STATE B · ROUND 1\/2/i)).toBeInTheDocument();

    rerender(<StudioShell view="results" {...baseProps} />);
    expect(screen.getByText(/STATE C · VERIFIED/i)).toBeInTheDocument();
  });

  it("VertexLandingSections and VertexBlackFooter handle interactive gatekeeper card, rule tips, FAQ accordions, and preset selection", async () => {
    const user = userEvent.setup();
    const presets = getPresets();
    const onSelectPreset = vi.fn();
    const onPlanClick = vi.fn();

    render(
      <>
        <VertexLandingSections
          presets={presets}
          onSelectPreset={onSelectPreset}
          onPlanClick={onPlanClick}
        />
        <VertexBlackFooter presets={presets} onSelectPreset={onSelectPreset} />
      </>
    );

    // Feature bento gatekeeper interactive buttons
    await user.click(screen.getByRole("button", { name: /^Send back$/i }));
    expect(screen.getByText(/send_back emitted to Workhorse/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Approve fix$/i }));
    expect(screen.getByText(/APPROVED after Round 1 fixes/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open Brief Studio/i }));
    expect(onPlanClick).toHaveBeenCalledTimes(1);

    // Rule comparison tooltip toggle
    const explainBtn = screen.getByRole("button", { name: /Explain Exact INR budget sum/i });
    await user.click(explainBtn);
    expect(screen.getByText(/Sums all Budget split lines/i)).toBeInTheDocument();
    await user.click(explainBtn);
    expect(screen.queryByText(/Sums all Budget split lines/i)).not.toBeInTheDocument();

    // FAQ accordion + category switch
    await user.click(screen.getByRole("link", { name: /Agent Loop/i }));
    await user.click(screen.getByRole("button", { name: /What happens when Devil's Advocate/i }));
    expect(screen.getByRole("button", { name: /What happens when Devil's Advocate/i })).toHaveAttribute("aria-expanded", "true");

    // Preset card Load into Studio + Footer preset button
    await user.click(screen.getAllByRole("button", { name: /Load into Studio/i })[0]!);
    await user.click(screen.getByRole("button", { name: /College fest \(₹60,000\)/i }));
    expect(onSelectPreset).toHaveBeenCalledTimes(2);
  });
});
