# Problem Statement Alignment Matrix

Every requirement from the PromptWars × Syntax Squad brief mapped to UI, implementation files, and automated tests.

| Brief Requirement | Implementation / UI Evidence | Source File(s) | Proving Test(s) |
| --- | --- | --- | --- |
| **4 required inputs**: event type, date, budget, number of guests | Exact labels (`Event type`, `Date`, `Budget (₹)`, `Number of guests`), inline validation, INR grouping | `src/components/EventForm.tsx`, `src/lib/schemas/index.ts` | `tests/component/ui.test.tsx`, `tests/unit/schemas.test.ts` |
| **Three agents**: `Mastermind`, `Workhorse`, `Devil's Advocate` | Exact agent names, dedicated modules, 3-lane Agent Rail & hand-off log | `src/lib/agents/mastermind.ts`, `workhorse.ts`, `devilsAdvocate.ts` | `tests/unit/agents.test.ts`, `tests/integration/orchestrator.test.ts` |
| **Mastermind breaks task into steps and assigns them** | 5–8 tasks (`T1..T8`) labelled `"Assigned to: Workhorse"` | `src/lib/agents/mastermind.ts`, `src/lib/agents/orchestrator.ts` | `tests/unit/agents.test.ts`, `tests/component/ui.test.tsx` |
| **Workhorse completes each step** | Outputs tagged with `taskId` (`T1…T6`), `"Completed T1…T6"` summary | `src/components/results/ScheduleTab.tsx`, `BudgetTab.tsx`, `ChecklistTab.tsx` | `tests/integration/orchestrator.test.ts` |
| **Devil's Advocate checks for mistakes & sends work back** | Rose `SendBackCard` (`Round 1 of 2`), clickable issue links, Before/After diffs | `src/components/FeedList.tsx`, `src/components/results/ReviewTab.tsx` | `tests/integration/orchestrator.test.ts`, `tests/e2e/app.spec.ts` |
| **Outputs named Schedule, Budget split, Checklist** | Exact tab headings, SVG donut + table, grouped checklist with persistent ticks | `src/components/ResultsView.tsx`, `src/components/results/*` | `tests/component/ui.test.tsx`, `tests/e2e/app.spec.ts` |
| **Practical, checked & ready to use** | `"Checked ✓"` badges listing passed rules + `"Why this plan is ready to use"` | `src/components/results/CheckedBadge.tsx`, `src/lib/rules/index.ts` | `tests/unit/rules.test.ts`, `tests/unit/property.test.ts` |
| **Catches overspending, clashing timings, forgotten items** | Dedicated rule categories & explicit issue labels in `rules/index.ts` | `src/lib/rules/index.ts` | `tests/unit/rules.test.ts` |
| **Tuned presets: college fest, workshop, birthday party** | One-click preset cards + stacked hero tabs + calibrated food bands | `src/lib/presets.ts`, `src/components/StudioShell.tsx` | `tests/integration/orchestrator.test.ts` |
