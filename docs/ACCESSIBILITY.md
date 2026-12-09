# Accessibility Audit & Verification (`WCAG 2.1 AA`)

Target: **100 / 100 Lighthouse Accessibility & 0 `@axe-core/playwright` Violations**

## Implemented Controls

- **Landmarks & Language**: `<html lang="en">`, skip-to-content link (`Skip to Event Brief Studio`), `<header>`, `<main>`, `<footer>`, proper heading hierarchy (`h1` → `h2` → `h3`).
- **Form Labelling & Errors**: Every input has an explicit `<label htmlFor=...>`. Validation errors use `role="alert"`, `aria-invalid`, and `aria-describedby` linking inputs to their hint and error messages.
- **WAI-ARIA Radiogroup & Tabs**:
  - Event-type chips use `role="radiogroup"` / `role="radio"` with `aria-checked` and `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` navigation.
  - Result tabs (`Schedule`, `Budget split`, `Checklist`, `Review`) implement `role="tablist"`, `role="tab"`, `aria-controls`, `role="tabpanel"`, `aria-labelledby`, roving `tabIndex`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation.
- **Live Regions**: Streamed agent turns and final verdict banner announce updates via `aria-live="polite"`.
- **Non-Color Indicators**: Every agent status (`Standby`, `Thinking`, `Verified`, `Sent back`) and issue severity (`high`, `medium`, `low`) pairs color with icons and explicit text labels.
- **Charts**: Budget SVG donut includes `role="img"` + descriptive `aria-label` alongside a complete accessible `<table>` equivalent.
- **Motion, Zoom & Contrast**:
  - `@media (prefers-reduced-motion: reduce)` disables animations and auto-cycling.
  - `@media (forced-colors: active)` preserves visible focus & selected borders in Windows High Contrast mode.
  - Minimum `44px` (`min-h-11` / `h-11`) touch targets on interactive form controls and buttons.
  - Responsive down to `320px` / `390px` with zero horizontal scroll overflow.

## Automated Verification

- **Component Keyboard & ARIA Tests**: `tests/component/ui.test.tsx`
- **Playwright `@axe-core/playwright` Scan (WCAG 2.0/2.1 A & AA)**: `tests/e2e/app.spec.ts` (verified across State A, State C, and `/wireframe` on Desktop `1280×800` and Mobile `390×844`).
