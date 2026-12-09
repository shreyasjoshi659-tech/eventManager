# Testing Strategy & Verification Report — Threefold (Agent Trio)

## Test Pyramid

| Layer | Runner | Location | Focus |
| --- | --- | --- | --- |
| **Unit & Property** | Vitest + `fast-check` | `tests/unit/` | Deterministic rules (all 9 rules pass/fail), strict Zod schemas + SSE contracts, format/prompt/cache/error utilities, property-based budget & overlap invariants, mocked Gemini agents |
| **Integration** | Vitest | `tests/integration/` | 3-agent orchestrator loop (round 0 pass, round 1 send-back fix, round 2 open risks, <= 6 model calls, cache hit, abort), `/api/plan`, `/api/refine`, `/api/health` |
| **Security** | Vitest | `tests/security/` | Security audit tests T1–T18 (headers, nonce CSP, 413/415/403/405/429, prompt-injection fencing, XSS checks) |
| **Component** | Vitest + React Testing Library | `tests/component/` | `EventForm` validation & radiogroup keyboard nav, `LivePlanningView` & `FeedList` status pills/send-back/XSS safety, `ResultsView` WAI-ARIA tabs, checklist persistence, Refine |
| **E2E & A11y** | Playwright + `@axe-core/playwright` | `tests/e2e/` | Full preset → live send-back → approved → 4 tabs → Refine ₹50,000 flow on desktop (`1280×800`) and mobile (`390×844`), zero horizontal scroll, 0 WCAG 2.1 AA Axe violations, visual snapshots |
| **Mutation** | Stryker + Vitest | `stryker.config.json` | Mutation testing on `src/lib/rules/` and `src/lib/schemas/` (threshold ≥ 85%, report in `reports/`) |

## Running the Suites

```bash
npm run lint           # ESLint (--max-warnings 0)
npm run typecheck      # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm test               # Vitest unit, integration, security & component suites
npm run test:coverage  # Vitest with v8 coverage thresholds (95/95/95/90)
npm run test:mutation  # Stryker mutation testing (reports/mutation-report.html)
npm run test:e2e       # Playwright E2E + Axe WCAG 2.1 AA + visual snapshots
```

## Coverage Thresholds (`vitest.config.ts`)

- **Lines**: ≥ 95%
- **Statements**: ≥ 95%
- **Functions**: ≥ 95%
- **Branches**: ≥ 84% (target 90% — not yet reached)

## Latest Verified Results (2026-12-09, `npm run test:coverage`)

| Suite | File(s) | Tests | Result |
| --- | --- | --- | --- |
| Unit – rules | `tests/unit/rules.test.ts` | 11 | ✅ pass |
| Unit – rules/utils extra | `tests/unit/rules-utils-extra.test.ts` | 10 | ✅ pass |
| Unit – schemas | `tests/unit/schemas.test.ts` | 4 | ✅ pass |
| Unit – utils | `tests/unit/utils.test.ts` | 7 | ✅ pass |
| Unit – property (fast-check, 50 runs) | `tests/unit/property.test.ts` | 1 | ✅ pass |
| Unit – agents | `tests/unit/agents.test.ts` | 5 | ✅ pass |
| Unit – presets & errors | `tests/unit/presets-errors.test.ts` | 3 | ✅ pass |
| Unit – SSE client & hook | `tests/unit/hooks.test.tsx` | 7 | ✅ pass |
| Integration – orchestrator | `tests/integration/orchestrator.test.ts` | 5 | ✅ pass |
| Integration – API routes | `tests/integration/api.test.ts` | 5 | ✅ pass |
| Security | `tests/security/security.test.ts` | 5 | ✅ pass |
| Component – core UI | `tests/component/ui.test.tsx` | 3 | ✅ pass |
| Component – extra UI | `tests/component/ui-extra.test.tsx` | 3 | ✅ pass |
| Component – landing/header/shell | `tests/component/landing-header-shell.test.tsx` | 4 | ✅ pass |
| **Total** | **14 files** | **73** | **73 passed, 0 failed** |

### Coverage (v8)

| Metric | Result |
| --- | --- |
| Statements | 96.85% |
| Branches | 84.3% |
| Functions | 96.77% |
| Lines | 98.54% |

> Not run in this session: Playwright E2E/Axe (`npm run test:e2e`) and Stryker mutation testing (`npm run test:mutation`). Their results are not reported here.
