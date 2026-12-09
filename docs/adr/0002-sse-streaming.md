# ADR 0002: Server-Sent Events (SSE) for Live Agent Feed

## Status
Accepted

## Context
Multi-agent loops take several seconds to complete. Showing a blank spinner hides the core product value ("three agents argue so you don't have to").

## Decision
Stream typed lifecycle events (`agent_start`, `agent_done`, `rules_checked`, `send_back`, `final`, `error`) over standard HTTP Server-Sent Events (`POST /api/plan` and `POST /api/refine`) using Web `ReadableStream`.

## Consequences
- Zero WebSocket infrastructure required; works cleanly on Cloud Run and Node.js runtimes.
- Client `AbortController` cancels active streams cleanly without orphaned server loops.
