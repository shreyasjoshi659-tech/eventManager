# Contributing to Threefold (Agent Trio)

Thank you for contributing! Every pull request must pass our full quality gate before merging.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Quality Checks

Run all checks before committing:

```bash
npm run lint          # ESLint with --max-warnings 0 (security, a11y, sonarjs, complexity <= 10)
npm run typecheck     # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm run test:coverage # Vitest suite with >= 95% line/statement/function & >= 90% branch thresholds
npm run build         # Next.js production build
npm run test:e2e      # Playwright + Axe WCAG 2.1 AA checks
```

## Commit Style

Use Conventional Commits:
- `feat:` new feature
- `fix:` bug fix
- `test:` test additions or updates
- `docs:` documentation updates
- `chore:` tooling, CI, or dependency maintenance
