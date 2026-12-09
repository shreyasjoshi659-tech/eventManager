# ADR 0003: Deterministic Code Rule Checks Before Devil's Advocate

## Status
Accepted

## Context
LLMs are probabilistic and cannot be trusted to reliably sum multi-line INR budgets or compute minute-interval schedule overlaps in every run.

## Decision
Execute `runDeterministicRuleChecks()` in TypeScript (`src/lib/rules/index.ts`) before Devil's Advocate runs, converting every deterministic failure into a mandatory `high`-severity issue that Devil's Advocate cannot suppress.

## Consequences
- Hard math/timing errors (`overspending`, `clashing_timings`, `forgotten_items`) are caught 100% deterministically.
- On revision rounds where all deterministic rules pass and Round 1 had only rule-type failures, the orchestrator skips the redundant Devil's Advocate LLM call to save latency and tokens.
