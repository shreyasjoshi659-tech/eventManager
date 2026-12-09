# ADR 0001: Three-Agent Loop (Mastermind, Workhorse, Devil's Advocate)

## Status
Accepted

## Context
A single LLM prompt planning an event routinely misses arithmetic constraints (rupee line totals not matching budget), creates overlapping schedule slots, and omits checklist bookings for budgeted vendors.

## Decision
Decompose event generation into three distinct roles orchestrated server-side:
1. **Mastermind** (temperature `0.4`): Breaks the brief into 5–8 tasks assigned to Workhorse with explicit acceptance criteria.
2. **Workhorse** (temperature `0.7`): Produces the Schedule, Budget split, and Checklist tagged with `taskId`.
3. **Devil's Advocate** (temperature `0.2`): Audits the draft and sends blocking issues back to Workhorse for up to 2 revision rounds.

## Consequences
- Every plan includes an explicit audit trail, hand-off log, and before/after diffs.
- Capped at 2 revision rounds and 6 model calls per plan to keep latency under 20s and costs predictable.
