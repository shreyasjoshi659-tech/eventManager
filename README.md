# Threefold — Agent Trio Event Planner

Three AI agents (**Mastermind**, **Workhorse**, **Devil's Advocate**) plan, build and audit an event's Schedule, Budget split and Checklist. Nine deterministic TypeScript rules catch overspending, clashing timings and forgotten items before you see the plan.

## Problem → Solution

| Problem | How Threefold solves it |
| --- | --- |
| Overspending | Exact INR sum (±₹1), 5–10% contingency, per-guest food band rules |
| Clashing timings | Chronological, non-overlapping, fits start + duration |
| Forgotten items | Every paid slot linked to budget, every vendor in checklist, valid due dates |

## Stack
Next.js 16, React 19, TypeScript (strict), Zod 4, Gemini (`@google/genai`), Vitest, Playwright, Stryker.

## Setup
```bash
npm ci
cp .env.example .env.local   # set GEMINI_API_KEY, or MOCK_AGENTS=1
npm run dev
```

## Scripts
`npm run lint` · `npm run typecheck` · `npm test` · `npm run test:coverage` · `npm run test:e2e` · `npm run test:mutation` · `npm run build`

## Test results (latest run)
**73 / 73 tests passed across 14 files.** Coverage: 96.85% statements, 84.3% branches, 96.77% functions, 98.54% lines. See [TESTING.md](TESTING.md) for the full breakdown.

## Docs
[SECURITY.md](SECURITY.md) · [TESTING.md](TESTING.md) · [docs/PROBLEM-ALIGNMENT.md](docs/PROBLEM-ALIGNMENT.md) · [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

## License
MIT
