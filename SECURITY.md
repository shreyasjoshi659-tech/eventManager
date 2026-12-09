# Security Policy & Threat Model — Threefold (Agent Trio)

## Security Controls Implemented

1. **Server-Only Secret Isolation**: `GEMINI_API_KEY` is read strictly inside `src/lib/agents/gemini.ts`, guarded by `import "server-only"`. No secrets or `.env` files are committed (`.env.example` only).
2. **Nonce-Based Content Security Policy**: `src/middleware.ts` generates a per-request cryptographic nonce (`script-src 'self' 'nonce-...'`), disables `unsafe-inline` for scripts, sets `frame-ancestors 'none'`, `object-src 'none'`, and `base-uri 'self'`.
3. **Security Headers (`next.config.ts`)**: `poweredByHeader: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
4. **API Route Hardening (`/api/plan`, `/api/refine`)**:
   - `405 Method Not Allowed` on `GET`
   - `415 Unsupported Media Type` on non-`application/json` `Content-Type`
   - `403 Forbidden` on cross-origin `Origin` header mismatch (`assertSameOrigin`)
   - `413 Payload Too Large` on bodies exceeding `64 KB` (`readJsonBodyWithLimit`)
   - `429 Too Many Requests` sliding-window rate limiter (`10` plans/IP/hour; configured for Cloud Run `max-instances=1` or Redis drop-in via `RateLimitStore`)
   - `400 Bad Request` via strict Zod `.strict()` schemas rejecting unknown keys and oversized strings
5. **Prompt-Injection & Output Moderation**:
   - All user fields are stripped of ASCII control chars, capped in length, stripped of XML delimiters, and wrapped inside `<user_event_data>...</user_event_data>` (`src/lib/utils/prompt.ts`).
   - Explicit `HarmBlockThreshold.BLOCK_LOW_AND_ABOVE` safety settings on Gemini requests (`src/lib/agents/gemini.ts`).
   - `containsUnsafeMarkup()` checks model outputs before schema parsing; React renders all strings as plain text with ESLint `react/no-danger: error`, `eslint-plugin-security`, and `eslint-plugin-no-unsanitized`.
6. **Container & Supply Chain**: Non-root `nextjs` user in `Dockerfile`; `npm audit --omit=dev` verified at 0 vulnerabilities; `.github/workflows/codeql.yml`, `.github/workflows/ci.yml` (with `gitleaks`), and `.github/dependabot.yml` configured.

## Threat Model

| Asset | Threat | Mitigation | Verification |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Client exposure or git leak | `server-only` import, `.gitignore`, `gitleaks` CI | `tests/security/security.test.ts` + CI |
| Gemini Prompts | Prompt injection via `notes`/`eventType` | Control-char stripping + `<user_event_data>` XML fence | `tests/unit/utils.test.ts`, `T15–T18` |
| API Compute / Quota | Abuse / DoS / large payloads | 10 req/IP/hr rate limit, 64 KB cap, 60 s timeout, max 6 calls | `tests/integration/api.test.ts`, `T8–T10` |
| Browser DOM | XSS via malicious model/user text | Nonce CSP, zero `dangerouslySetInnerHTML`, React escaping | `tests/component/ui.test.tsx`, `T6–T7` |
| Cross-Site Requests | CSRF / Clickjacking | Same-Origin validation (`403`), `X-Frame-Options: DENY`, `frame-ancestors 'none'` | `tests/security/security.test.ts`, `T11–T14` |

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on `shreyasjoshi659-tech/eventManager`.
