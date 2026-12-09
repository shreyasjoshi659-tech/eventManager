# Changelog

All notable changes to **Threefold (Agent Trio)** are documented in this file.

## [0.2.0] - 2026-12-09
### Added
- Strict Zod `.strict()` schemas and shared SSE event contracts in `src/lib/schemas/index.ts`.
- Modular deterministic rules engine (`src/lib/rules/index.ts`) tagging `overspending`, `clashing_timings`, and `forgotten_items` plus `Checked ✓` badges.
- Efficiency upgrades: 10-minute `EventInput` SHA-256 plan cache, singleton Gemini client, `maxOutputTokens` caps, Devil's Advocate round-2 skip optimization, and lazy-loaded results tabs (`next/dynamic`).
- Security hardening: nonce-based CSP (`src/middleware.ts`), `next.config.ts` security headers (`poweredByHeader: false`), same-origin checks, `405`/`415`/`413`/`429` API enforcement, and `<user_event_data>` prompt-injection guards.
- Full test pyramid: Vitest unit/integration/component/security/property-based (`fast-check`) tests, Playwright + `@axe-core/playwright` E2E tests, Stryker mutation config, and GitHub Actions CI + CodeQL + Dependabot.

## [0.1.0] - 2026-12-09
### Added
- Initial Threefold (Agent Trio) implementation with P0 + P1 features, dark architectural UI, and interactive `/wireframe` blueprint.
