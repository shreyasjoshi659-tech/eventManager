# Antigravity To-Do: Raise the H2S Evaluation Score — Agent Trio

Current score: **76.54 / 100** → Target: **98+ overall**

| Metric | Now | Target | Priority |
| --- | --- | --- | --- |
| Testing | 30 | 98+ | **P0, biggest gain** |
| Security | 75 | 98+ | **P0** |
| Problem Statement Alignment | 79 | 98+ | **P0** |
| Efficiency | 80 | 98+ | P1 |
| Code Quality | 84 | 98+ | P1 |
| Accessibility | 93 | 100 | P1 |

A 98+ average leaves almost no slack: every metric has to land at 97–100. Do every box below, including the **98+ push** blocks at the end of each section.

The grader reads the repo, so **make every improvement visible**: test files, config files, scripts in `package.json`, a clear README and CI. Work top to bottom. After each section, run `npm run lint && npm run typecheck && npm test && npm run build`, and commit only when all four pass.

---

## P0. Testing (30 → 98+)

Setup
- [ ] Install `vitest`, `@vitest/coverage-v8`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`, `msw`.
- [ ] Add `vitest.config.ts` (jsdom env, setup file, coverage thresholds: **lines 95, statements 95, functions 95, branches 90** (CI fails below)).
- [ ] Add scripts: `"test"`, `"test:watch"`, `"test:coverage"`, `"test:e2e"`, `"typecheck": "tsc --noEmit"`.
- [ ] Put tests in `__tests__/` folders next to the code, or in `/tests/unit`, `/tests/integration` and `/tests/e2e`.

Unit tests (`lib/`)
- [ ] `rules.ts`: one test per rule, each with pass and fail cases (budget sum ±₹1, negative line, contingency 5–10%, overlap, out-of-order slots, fits start + duration, cost has a budget line, vendor has a checklist task, due dates on or before the event and not in the past, per-guest food band).
- [ ] `schemas.ts`: valid input passes; every out-of-range field fails; extra keys fail (`.strict()`); oversized strings fail.
- [ ] Helpers: currency formatting (`en-IN`), time formatting, date maths (event date minus N days, clamped to today).
- [ ] Prompt builder: user fields are wrapped in `<user_event_data>`, control characters are stripped, lengths are capped.
- [ ] Each agent module with Gemini mocked: valid JSON is parsed; malformed JSON retries once and then throws a typed error.

Integration tests (orchestrator + API)
- [ ] Orchestrator with mocked agents: the happy path approves on round 0; one send-back is fixed in round 1; a persistent failure stops after 2 rounds and leaves open risks; no more than 6 model calls.
- [ ] Event order emitted: `agent_start` → `agent_done` → `rules_checked` → `send_back` → … → `final`.
- [ ] `/api/plan` returns 400 on bad input, 405 on GET, 415 on the wrong content type, 403 on a foreign Origin, 429 after the rate limit, and closes the stream on abort.
- [ ] `/api/refine`: the change is applied, the plan is re-validated and the rule checks re-run.

Component tests (React Testing Library)
- [ ] EventForm: validation messages, budget-per-guest hint, presets fill the fields, submit is disabled while the form is invalid.
- [ ] AgentRail / TurnCard / SendBackCard: correct status pill and severity chips.
- [ ] Results tabs: switching tabs, arrow-key navigation, checklist tick updates progress and persists to localStorage.
- [ ] Malicious text (`<script>`, `<img onerror>`) renders as plain text.

E2E (Playwright, `MOCK_AGENTS=1`)
- [ ] Preset → plan → live feed shows a send-back → approved → all four tabs render.
- [ ] Refine "cut budget to ₹50,000" updates the totals.
- [ ] Mobile viewport (390 px): no horizontal scroll, the flow completes.
- [ ] Axe accessibility scan with `@axe-core/playwright` on all three states finds 0 violations.

Make it visible
- [ ] CI workflow `.github/workflows/ci.yml`: install → lint → typecheck → unit + integration with coverage → build → e2e.
- [ ] Coverage badge and "Testing" section in the README (how to run, what is covered, current coverage %).

98+ push (Testing)
- [ ] Mutation testing with Stryker (`@stryker-mutator/core` + vitest runner) on `lib/rules` and `lib/schemas`; mutation score ≥ 85%, report committed in `reports/`.
- [ ] Property-based tests with `fast-check`: for any valid input, the final plan's budget sums exactly to the budget and no slots overlap.
- [ ] Snapshot-free: assert on behaviour and text, not snapshots.
- [ ] Test every error branch: Gemini timeout, network error, 429 from Gemini, invalid JSON twice, user cancel, localStorage throwing.
- [ ] Contract tests: every SSE event payload validated against a Zod schema shared by server and client.
- [ ] Visual regression: Playwright `toHaveScreenshot` for the three states at 390 px and 1280 px.
- [ ] A `TESTING.md` with the test pyramid, counts per layer, coverage table and how to run each suite; publish the coverage HTML report as a CI artifact.
- [ ] Aim for 150+ meaningful tests; every exported function has at least one test.

## P0. Security (75 → 98+)

Apply every item in `SECURITY-REQUIREMENTS.md` and run `ANTIGRAVITY-SECURITY-AUDIT.md`. The minimum the grader can see:
- [ ] No secrets in the repo; `.env.example` only; the key is used only in `server-only` modules.
- [ ] Strict Zod validation on every API body and every model response.
- [ ] Security headers in `next.config.ts` (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy); `poweredByHeader: false`.
- [ ] Rate limiting (10 plans/IP/hour), body size limit, Origin check, POST-only routes, generic error bodies.
- [ ] Prompt-injection guard in all three system prompts.
- [ ] No `dangerouslySetInnerHTML`; ESLint `react/no-danger: error`.
- [ ] `npm audit --omit=dev` with 0 high and 0 critical; Next.js on the latest patched 15.x.
- [ ] Non-root Dockerfile, no secrets in the image.
- [ ] Add `SECURITY.md` listing these controls and how to report issues.
- [ ] Security tests T1–T18 from the audit file live in the test suite.

98+ push (Security)
- [ ] CodeQL workflow (`.github/workflows/codeql.yml`) plus Dependabot (`.github/dependabot.yml`) for npm and GitHub Actions.
- [ ] Secret scanning in CI with `gitleaks`; fail on any finding.
- [ ] `eslint-plugin-security` and `eslint-plugin-no-unsanitized` enabled with zero warnings.
- [ ] Nonce-based CSP via `middleware.ts` (no `unsafe-inline` for scripts); check securityheaders.com gives A+, and record it in the README.
- [ ] `npm audit` with 0 vulnerabilities at any level (not only high/critical); pin exact versions.
- [ ] Rate limit backed by a store that works across instances (Upstash Redis or Firestore), or Cloud Run max instances 1, documented.
- [ ] Gemini safety settings set explicitly; output moderation check on free-text fields.
- [ ] Threat model section in `SECURITY.md` (assets, threats, mitigations, mapped to tests).

## P0. Problem Statement Alignment (79 → 98+)

The grader checks the brief word for word. Make each requirement unmistakable in the UI, the code and the README.
- [ ] **Inputs:** event type, date, budget and number of guests are labelled with exactly those words.
- [ ] **Three agents with the exact names:** `Mastermind`, `Workhorse`, `Devil's Advocate`, used in the code (files `mastermind.ts`, `workhorse.ts`, `devilsAdvocate.ts`), the UI and the README.
- [ ] **Mastermind "breaks the task into steps and assigns them":** show each task with an id and "Assigned to: Workhorse".
- [ ] **Workhorse "completes each step":** output items are tagged with the task id they complete; show "Completed T1…T6".
- [ ] **Devil's Advocate "checks for mistakes and risks, and sends work back to be fixed":** a visible send-back card with the issues, a round counter and the fixed version afterwards.
- [ ] **Outputs named exactly:** "Schedule", "Budget split", "Checklist".
- [ ] **"Practical, checked and ready to use":** a "Checked ✓" badge on each output listing the rules it passed; export/copy works; checklist ticks persist.
- [ ] **Event types from the brief work well:** college fest, workshop and birthday party each have a tuned template and a preset.
- [ ] **Catch the brief's named problems explicitly:** overspending, clashing timings and forgotten items, each with its own rule and an issue label that uses those exact words.
- [ ] **Deployed:** live URL in the README and on the page footer.
- [ ] README opens with a "Problem statement → how we solve it" table mapping each line of the brief to a feature and a file.

98+ push (Alignment)
- [ ] Support the brief's exact examples end to end, with tests: "college fest", "workshop", "birthday party".
- [ ] Show the agents as a team: a visible hand-off log ("Mastermind → assigned T3 to Workhorse", "Devil's Advocate → returned B4 to Workhorse").
- [ ] Each Devil's Advocate issue links to the exact item it flags; clicking it scrolls to and highlights that item.
- [ ] Before/after diff view for each revision round, showing what was fixed.
- [ ] A "Why this plan is ready to use" summary: rules passed, issues fixed, risks with mitigations.
- [ ] Demo video link (60–90 s) and screenshots in the README.
- [ ] `docs/PROBLEM-ALIGNMENT.md`: every sentence of the brief → feature → file → test that proves it.

## P1. Efficiency (80 → 98+)

- [ ] Use the Flash model; set `maxOutputTokens` per agent; temperature as in the PRD.
- [ ] Send Devil's Advocate only the draft and the failures, not the full history; on revision, Workhorse receives only the flagged items plus the current plan.
- [ ] Skip the Devil's Advocate LLM call on round 2 when all rule checks pass and round 1 had only rule-type issues.
- [ ] Cache identical inputs (hash of EventInput → plan) in memory for 10 minutes.
- [ ] Reuse one Gemini client (module singleton); stream SSE immediately; no polling.
- [ ] Frontend: Server Components by default and `"use client"` only where needed; lazy-load Recharts and the results tabs with `next/dynamic`; `next/font` for fonts; no unused dependencies.
- [ ] `React.memo` / `useMemo` for the feed list and the budget totals; avoid re-rendering the whole feed on each event.
- [ ] Lighthouse 100 for Performance, Accessibility, Best Practices and SEO (mobile and desktop); add the score to the README.
- [ ] Bundle check with `@next/bundle-analyzer`; first-load JS under 150 KB.

98+ push (Efficiency)
- [ ] Run Workhorse's three outputs (schedule, budget, checklist) in parallel Gemini calls, then merge; cuts total time by about a third.
- [ ] Use Gemini `responseSchema` (native structured output) so JSON never needs a retry.
- [ ] Stream partial agent summaries as soon as each call returns; first card in under 2 s.
- [ ] Measure and log timings per agent; show total run time in the Review tab; target full plan under 20 s.
- [ ] Edge or streaming route with `export const runtime = 'nodejs'` and no cold-start bloat; Cloud Run min instances 1 during judging.
- [ ] Core Web Vitals: LCP < 1.5 s, CLS 0, INP < 100 ms; record them in the README.
- [ ] Memoise the rule checks; process O(n) once per draft.

## P1. Code Quality (84 → 98+)

- [ ] TypeScript `strict: true`, `noUncheckedIndexedAccess: true`; no `any` (ESLint `@typescript-eslint/no-explicit-any: error`).
- [ ] ESLint (`next/core-web-vitals`, `@typescript-eslint/recommended`, `jsx-a11y`) and Prettier, with `lint` and `format` scripts.
- [ ] Husky + lint-staged pre-commit hook (lint, format, typecheck).
- [ ] Clear structure: `app/`, `components/`, `lib/agents/`, `lib/rules/`, `lib/schemas/`, `lib/utils/`, `tests/`; one component per file; no file over ~250 lines.
- [ ] Shared types in `lib/types.ts`, inferred from the Zod schemas (`z.infer`).
- [ ] Constants (limits, rounds, timeouts, food bands) in `lib/config.ts`, not hard-coded.
- [ ] Typed errors (`AgentError`, `ValidationError`, `RateLimitError`) and one error handler.
- [ ] JSDoc on every exported function in `lib/`.
- [ ] Remove dead code, console logs and commented-out blocks.
- [ ] README: overview, architecture diagram, setup, env vars, scripts, testing, security, deployment, and the team.

98+ push (Code Quality)
- [ ] Zero ESLint warnings (`--max-warnings 0` in CI), zero TypeScript errors, zero `// @ts-ignore`.
- [ ] Cyclomatic complexity cap (`complexity: ["error", 10]`) and max function length 60 lines.
- [ ] SonarCloud or `eslint-plugin-sonarjs` with no code smells above minor; duplication under 3%.
- [ ] Conventional commits and a `CHANGELOG.md`; small, well-named commits.
- [ ] `CONTRIBUTING.md`, `LICENSE` (MIT), `.editorconfig`, `.nvmrc`.
- [ ] Architecture decision records in `docs/adr/` (why multi-agent, why SSE, why rule checks before the critic).
- [ ] Every component has typed props and a one-line comment saying what it does.

## P1. Accessibility (93 → 100)

- [ ] Fix every issue from axe and from the Lighthouse Accessibility audit (target 100).
- [ ] Every input has a `<label>`; errors are linked with `aria-describedby`; `aria-invalid` on invalid fields.
- [ ] Event-type chips use `role="radiogroup"` / `role="radio"` with arrow-key support.
- [ ] Tabs follow the WAI-ARIA pattern (`role="tablist"`, `aria-controls`, roving `tabindex`).
- [ ] Live feed is in `aria-live="polite"`; the approval is announced.
- [ ] Skip-to-content link; visible focus on everything; 44 px touch targets.
- [ ] Colour contrast AA everywhere (check amber text and muted grey).
- [ ] Charts have a text alternative (the budget table) and `aria-label`.
- [ ] `prefers-reduced-motion` respected; `lang="en"` on `<html>`.

98+ push (Accessibility)
- [ ] Lighthouse Accessibility 100 and axe 0 violations on every state and both viewports, enforced in CI.
- [ ] Manual screen reader pass (NVDA or TalkBack): the whole flow is usable and agent turns are announced.
- [ ] Full keyboard-only pass recorded in `docs/ACCESSIBILITY.md` with results.
- [ ] Works at 200% zoom and 320 px width with no lost content.
- [ ] Forced-colours / high-contrast mode supported (`@media (forced-colors: active)`).
- [ ] Status never shown by colour alone (icons and text on every status and severity).

---

## Final checklist before re-submitting

- [ ] `npm run lint`, `typecheck`, `test:coverage` (≥ 95% lines, ≥ 90% branches), `test:e2e` and `build` all pass.
- [ ] CI is green on the main branch.
- [ ] `npm audit` shows 0 vulnerabilities; CodeQL and gitleaks clean.
- [ ] Lighthouse 100/100/100/100; axe 0 violations; securityheaders.com A+.
- [ ] Mutation score ≥ 85%; coverage ≥ 95%.
- [ ] README updated (problem mapping, testing, security, live URL).
- [ ] Deployed build tested on a phone.
- [ ] All work merged to the branch the submission points to.
