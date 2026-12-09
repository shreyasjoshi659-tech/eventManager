# Agent Trio — AI Event Planner PRD

Dec 9, 2026 · @Shreyas

## Overview

**Agent Trio** is a web app that turns four inputs (event type, date, budget, guest count) into a schedule, a budget split and a checklist. Three AI agents plan, build and audit the result, and the user watches it happen live. The Devil's Advocate rejects bad work and sends it back before the user ever sees it.

**Problem.** Planning an event by hand is slow. Overspending, clashing timings and forgotten items show up too late. A single AI drafts fast but does not catch its own mistakes.

**Solution.** A visible three-agent loop: *Mastermind* plans the steps, *Workhorse* does them, *Devil's Advocate* checks them with both an LLM review and hard-coded rule checks. Failed work goes back to Workhorse with specific fixes, up to 2 rounds.

**Hackathon:** PromptWars x Syntax Squad (H2S). Build and deploy a working AI Event Planner web app.

### Goals

| Goal | Success measure |
| --- | --- |
| A plan that is practical | Budget lines sum exactly to the user's budget; no overlapping schedule slots; checklist covers every schedule item |
| A plan that is checked | Every plan shows a review log: issues found, fixes made, final verdict |
| The teamwork is visible | Judges can see each agent's turn as it happens, including at least one send-back in the demo |
| Fast enough to demo | Full plan in under 45 seconds on the Flash model |
| Deployed | Public URL, works on a phone and a laptop |

**The one line the demo must land:** three agents argue so the user does not have to.

## Users and user stories

The primary user is a student or first-time organiser in India planning a small-to-mid event (20 to 500 guests) on a fixed budget in rupees.

| Persona | Typical event | What they need most |
| --- | --- | --- |
| College club coordinator | Tech fest, cultural night, workshop | A timed schedule and a budget the faculty advisor will approve |
| Workshop host | 1-day hands-on workshop, 40 people | Session timings, venue and catering costs, a prep checklist |
| Friend or family member | Birthday party, 25 guests | A quick plan that does not overspend and does not forget the cake |

### User stories

1. As an organiser, I enter event type, date, budget and guest count, and get a full plan in one click.
2. As an organiser, I watch the three agents work so I trust how the plan was made.
3. As an organiser, I see what the Devil's Advocate caught and how it was fixed.
4. As an organiser, I tick off checklist items and the progress saves in my browser.
5. As an organiser, I ask for a change ("cut the budget by 20%", "start at 10 am") and the trio re-plans only what is affected.
6. As an organiser, I download or share the final plan.

## Scope

The MVP is the full input-to-checked-plan loop with a live agent feed. Everything else is stretch.

| Priority | Feature |
| --- | --- |
| P0, must ship | Input form with the 4 required fields + 3 optional ones (city, start time, duration) |
| P0, must ship | Mastermind, Workhorse, Devil's Advocate loop with up to 2 revision rounds |
| P0, must ship | Live agent feed (streamed), showing each agent's turn and every send-back |
| P0, must ship | Results: schedule timeline, budget split with chart, grouped checklist |
| P0, must ship | Review log: issues found, fixes applied, final verdict and risk notes |
| P0, must ship | Deployed public URL, responsive layout |
| P1, should ship | Refine box: plain-language changes that re-run the loop on the current plan |
| P1, should ship | Checklist ticks and last plan saved in localStorage |
| P1, should ship | Export: print-friendly view (Save as PDF) and copy-as-text |
| P1, should ship | 4 sample presets (Tech fest, Workshop, Birthday, Farewell) for a one-click demo |
| P2, stretch | Shareable read-only link (plan stored in Firestore) |
| P2, stretch | Add to Google Calendar (.ics download) |
| P2, stretch | Hindi output toggle |

**Out of scope:** user accounts, payments, real vendor booking, live vendor prices, multi-day events beyond 3 days.

## The three agents

Each agent is a separate Gemini call with its own system prompt and its own JSON output schema. The server runs them in a fixed loop and streams every turn to the browser.

```
Event brief ──► Mastermind ──► Workhorse ──► Rule checks (code)
                (tasks)        (draft)  ▲         │
                                        │         ▼
                    yes: send back ─────┘   Devil's Advocate
                    with fixes                    │
                          ▲                       ▼
                          └──── Issues left AND round < 2? ──no──► Approved plan ──► User
After round 2, any open issues ship as visible risks.
```

Code-based rule checks run before the critic, so hard errors like overspending are always caught; the critic adds judgement on top.

|  | Mastermind | Workhorse | Devil's Advocate |
| --- | --- | --- | --- |
| Role | Planner and assigner | Builder | Critic and gatekeeper |
| Input | Event brief (the 4 fields + optional fields) | Brief + Mastermind's task list (+ fix list on revision) | Brief + Workhorse's full draft + rule-check results |
| Output | 5 to 8 tasks, each with an id, owner (always Workhorse), goal and acceptance criteria; plus planning assumptions | Draft plan: schedule, budget split, checklist, each tagged with the task id it fulfils | Verdict (APPROVED or REVISE), a list of issues with severity, the field each issue points to and the exact fix; plus risk notes for the user |
| Temperature | 0.4 | 0.7 | 0.2 |
|  |  |  |  |

### Loop rules

1. Mastermind runs once per plan (and once per refine request).
2. Workhorse builds the first draft from all tasks.
3. Devil's Advocate reviews. It gets the results of the deterministic rule checks (below) so it cannot miss hard errors.
4. If the verdict is REVISE and any issue is high or medium severity, the issues go back to Workhorse, which returns a corrected draft. Only the flagged parts change.
5. Maximum 2 revision rounds. After round 2 the plan ships with any remaining issues shown as open risks, never hidden.
6. Low-severity issues never trigger a revision; they show as tips.

### Deterministic rule checks (run in code, before Devil's Advocate)

These make the critic reliable rather than lucky. Each failure becomes a high-severity issue.

- Budget lines sum to the total budget, within ₹1.
- No budget line is negative; a contingency line of 5 to 10% exists.
- Schedule slots do not overlap and are in time order.
- The schedule fits the stated start time and duration.
- Every schedule item with a cost has a matching budget line.
- Every vendor or purchase in the budget has at least one checklist task.
- Checklist due dates are on or before the event date and not in the past.
- Per-guest food spend is within a sane band for the event type (configurable table).

## Functional requirements

### FR1. Event input

| Field | Type | Rules |
| --- | --- | --- |
| Event type | Chips + free text | Presets: College fest, Workshop, Birthday party, Farewell, Meetup, Other (free text, max 60 chars) |
| Date | Date picker | Required; today or later; shows "in N days" under the field |
| Budget | Number, ₹ | Required; ₹1,000 to ₹50,00,000; Indian digit grouping as you type |
| Guests | Number + stepper | Required; 5 to 2,000 |
| City | Text | Optional; default "India" (used for cost realism) |
| Start time | Time | Optional; default 10:00 |
| Duration | Select | Optional; 2 h, 4 h, 6 h, full day (8 h), 2 days, 3 days; default by event type |
| Notes | Textarea | Optional; max 300 chars ("vegetarian food", "outdoor", "no DJ") |

- Inline validation, no submit until the 4 required fields are valid.
- Shows budget per guest live under the budget field ("₹450 per guest").
- Preset cards fill the form in one click.

### FR2. Live agent run

- On submit, the page moves to the Planning view; the form collapses into a summary bar.
- A three-lane agent rail shows each agent's status: idle, thinking, done, sent back.
- A feed shows each turn as a card: agent avatar, a one-line summary ("Split ₹60,000 across 7 lines"), timestamp and an expandable detail.
- A send-back is shown as a distinct rose card listing each issue and an arrow back to Workhorse, with "Round 1 of 2".
- A progress stepper on top: Plan, Build, Review, (Revise), Approved.
- Cancel button stops the run.

### FR3. Results:

- **Schedule tab:** vertical timeline; each slot has time range, title, owner role (e.g. "Volunteers"), location and a note.
- **Budget tab:** donut chart + table of category, amount, % and a one-line rationale; total row; contingency highlighted.
- **Checklist tab:** grouped by timeframe (2+ weeks before, 1 week before, Day before, Event day, After); each item has a checkbox, owner and due date; progress bar.
- **Review tab:** the audit trail — each issue, severity, which round caught it and how it was fixed; plus open risks with a mitigation each.

### FR4. Refine

- A text box under the results: "Ask the trio for a change".
- Sends the current plan + the request; Mastermind makes a change list, Workhorse edits, Devil's Advocate re-checks.
- Changed rows are highlighted for 3 seconds.

### FR5. Save and export

- Last plan and checklist ticks persist in localStorage; a "Start new plan" button clears them.
- "Download PDF" opens a print stylesheet (schedule, budget table, checklist on clean pages).
- "Copy as text" copies a WhatsApp-friendly plain text summary.

### FR6. Errors and empty states

- Gemini error or timeout (60 s): friendly card with Retry; partial agent feed stays visible.
- Invalid JSON from a model: one automatic retry with the schema error appended, then the error card.
- Impossible inputs (e.g. ₹2,000 for 500 guests): Mastermind still plans, and Devil's Advocate's top risk says the budget is too low with a realistic minimum.

## Website design spec

The site is clean and light: warm off-white paper, white cards, near-black text, thin borders and lots of space. Colour is reserved for the three agents, so the eye always knows who is talking. No gradients, no glassmorphism, no dark mode in v1.

### Visual tokens

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | #FAFAF7 | Page background |
| `--surface` | #FFFFFF | Cards, form, tabs |
| `--surface-2` | #F4F3EF | Inputs, table header, hover |
| `--ink` | #18181B | Headings, body text, primary button fill |
| `--muted` | #6B6B70 | Secondary text, labels |
| `--border` | #E7E5E0 | Card and input borders (1 px) |
| `--mastermind` | #4F46E5 on tint #EEF0FF | Mastermind avatar, lane, cards |
| `--workhorse` | #D97706 on tint #FEF5E7 | Workhorse avatar, lane, cards |
| `--devil` | #E11D48 on tint #FFF0F3 | Devil's Advocate avatar, lane, send-back cards |
| `--ok` | #16A34A on tint #EDFAF1 | Approved banner, ticked items |
| Radius | 12 px cards, 10 px inputs and buttons, 999 px chips |  |
| Shadow | 0 1px 2px rgba(24,24,27,.04), 0 4px 16px rgba(24,24,27,.04) | Cards only |
| Spacing | 4 px grid; section gaps 64 to 96 px |  |

### Typography

- UI and body: **Geist** (Google Fonts), 15 px base, line height 1.6.
- Display: **Instrument Serif**, used only for the hero headline and the verdict banner; one word in italic for character.
- Numbers, times, money: **Geist Mono** with tabular figures.
- Scale: 56 / 36 / 24 / 18 / 15 / 13 px. Headings weight 600, letter-spacing -0.02em.

### Page structure (single page, three states)

1. **Header** (64 px, sticky, white with bottom border): wordmark "Agent Trio" with three small coloured dots; links: How it works, Sample plans; a "Plan an event" button.
2. **State A: Hero + form.** Left column: eyebrow "PromptWars x Syntax Squad", headline "Plan your event with a team of *three* AI agents", one-line sub, the three agent avatars with roles. Right column: the input card (FR1) with a full-width black "Assemble the trio" button. Below: 4 preset cards, then a 3-step "How it works" strip (Plan, Build, Challenge) and a short footer.
3. **State B: Planning.** Summary bar of inputs on top. Left (320 px): agent rail — three stacked agent cards with live status pills and a round counter. Right: progress stepper, then the live feed of turn cards. Send-back cards are rose-tinted with a return arrow icon.
4. **State C: Results.** Verdict banner (green tint, serif headline, "3 issues caught, 3 fixed, 1 revision"). Four stat tiles: Total budget, Cost per guest, Schedule length, Checklist items. Tabs: Schedule, Budget, Checklist, Review. Right sidebar on desktop: Download PDF, Copy as text, Refine box. The agent feed stays available in a collapsible "How this plan was made" drawer.

### Components

- **Agent avatar:** 36 px circle in the agent's tint with a 1-letter monogram (M, W, D) in the agent colour; status dot bottom-right.
- **Status pill:** Idle (grey), Thinking (agent colour, pulsing dot), Done (green check), Sent back (rose, arrow icon).
- **Turn card:** white card, 3 px left border in the agent colour, avatar + name + mono timestamp, a bold summary line, an expandable detail list.
- **Send-back card:** rose tint, "Sent back to Workhorse · Round 1 of 2", issues as rows with a severity chip (High, Medium, Low) and the proposed fix.
- **Timeline row:** mono time on the left, a dot on a thin vertical line, title + meta on the right.
- **Budget donut:** 8 muted categorical colours, contingency always in striped grey; legend doubles as the table.
- **Checklist item:** 20 px rounded checkbox; ticked items fade to 50% and strike through.

### Motion

- Turn cards fade and slide up 8 px over 200 ms as they stream in.
- Thinking state: three-dot typing indicator in the agent colour.
- Approved: banner scales from 0.98 to 1 with a soft green flash. Respect prefers-reduced-motion.

### Responsive and accessibility

- Below 900 px: hero stacks (form first after the headline); agent rail becomes a horizontal 3-chip bar; results sidebar moves under the tabs.
- All text meets WCAG AA contrast on its background; agent colour is never the only signal (name and monogram always shown).
- Full keyboard path through form, tabs and checklist; the live feed is an `aria-live="polite"` region.

## Technical architecture

One Next.js app holds the UI and the agent orchestrator; the browser opens one streaming request per plan and receives agent events as they happen.

```
Browser (form, live feed, results)
   │  POST brief            ▲ SSE agent events
   ▼                        │
┌─ Next.js app on Cloud Run ───────────────────────┐
│  /api/plan (SSE)                                 │
│     └─► Orchestrator (loop, max 2 rounds) ─► rules.ts (hard checks)
│            ├─► Mastermind ─┐                     │
│            ├─► Workhorse  ─┼──────────────────────┼──► Gemini API (JSON output)
│            └─► Devil's Advocate ┘                │
└──────────────────────────────────────────────────┘
```

The API key never leaves the server; the browser only sees the event stream.

### Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 (App Router), TypeScript | UI and API routes in one deploy |
| Styling | Tailwind CSS v4 + CSS variables for the tokens above | Fast, consistent light theme |
| UI bits | lucide-react icons, Recharts (donut), Framer Motion (card entry) | Small, well known |
| AI | Google Gemini via `@google/genai`; model from env `GEMINI_MODEL` (default: the current Flash model) | Fast, cheap, native JSON schema output |
| Validation | Zod schemas for every agent output | Rejects malformed JSON, drives the retry |
| Streaming | Server-Sent Events from `POST /api/plan` (ReadableStream) | Live agent feed without websockets |
| Storage | localStorage (v1); Firestore for share links (P2) | No login needed |
| Deploy | Google Cloud Run (Dockerfile) or Firebase App Hosting; `GEMINI_API_KEY` as a secret | Google stack for PromptWars |

### Folder layout

```
/app
  page.tsx                 # single page, state A/B/C
  api/plan/route.ts        # SSE orchestrator
  api/refine/route.ts      # SSE refine loop
/components                # Header, EventForm, PresetCards, AgentRail, TurnCard,
                           # SendBackCard, Stepper, VerdictBanner, StatTiles,
                           # ScheduleTimeline, BudgetDonut, Checklist, ReviewLog
/lib/agents
  mastermind.ts  workhorse.ts  devil.ts   # prompt + schema + call
  orchestrator.ts                         # loop, max 2 rounds, emits events
  rules.ts                                # deterministic checks
  gemini.ts                               # client, JSON mode, 1 retry
/lib/schemas.ts            # Zod: EventInput, TaskList, Plan, Review
```

### Data schemas

```json
// EventInput
{ "eventType": "College fest", "date": "2027-01-24", "budget": 60000,
  "guests": 150, "city": "Bengaluru", "startTime": "10:00",
  "durationHours": 8, "notes": "vegetarian food" }

// TaskList (Mastermind)
{ "assumptions": ["Campus venue is free"],
  "tasks": [ { "id": "T1", "title": "Draft run-of-show", "assignee": "workhorse",
               "goal": "...", "acceptance": ["No overlaps", "Fits 10:00-18:00"] } ] }

// Plan (Workhorse)
{ "schedule": [ { "id": "S1", "start": "10:00", "end": "10:30", "title": "Registration",
                  "owner": "Volunteers", "location": "Main gate", "note": "", "taskId": "T1" } ],
  "budget": [ { "id": "B1", "category": "Food & drinks", "amount": 22500,
                "rationale": "₹150 x 150 guests, veg lunch + tea", "taskId": "T2" } ],
  "checklist": [ { "id": "C1", "text": "Book caterer", "phase": "2w_before",
                   "dueDate": "2027-01-10", "owner": "Food lead", "taskId": "T3" } ] }

// Review (Devil's Advocate)
{ "verdict": "REVISE",
  "issues": [ { "id": "I1", "severity": "high", "target": "budget.B4",
                "problem": "Lines total ₹63,200, over budget by ₹3,200",
                "fix": "Cut decor to ₹4,800" } ],
  "risks": [ { "risk": "Outdoor stage, rain in January is rare but possible",
               "mitigation": "Book a backup hall slot" } ] }
```

### Stream events (SSE)

| Event | Payload | UI effect |
| --- | --- | --- |
| `agent_start` | `{ agent, round }` | Lane status becomes Thinking |
| `agent_done` | `{ agent, round, summary, data }` | Turn card added, lane Done |
| `rules_checked` | `{ passed, failures[] }` | Small check card in the feed |
| `send_back` | `{ round, issues[] }` | Rose send-back card, Workhorse lane Thinking |
| `final` | `{ plan, review, rounds, issuesFixed }` | Switch to Results state |
| `error` | `{ message, retryable }` | Error card with Retry |

### Agent prompts (system prompts, short form)

**Mastermind:** "You are Mastermind, the lead planner of a three-agent event team in India. Break the event into 5 to 8 concrete tasks for Workhorse covering schedule, budget and checklist. Give each task acceptance criteria that a critic can check. State your assumptions. Use INR. Output JSON only, matching the schema."

**Workhorse:** "You are Workhorse. Complete every task you are given and produce the full plan. Budget lines must sum exactly to the total and include a 5 to 10% contingency. Schedule slots must not overlap. Every cost needs a checklist task. Use realistic Indian prices for the city. If you receive issues from Devil's Advocate, fix each one and change nothing else. Output JSON only."

**Devil's Advocate:** "You are Devil's Advocate. Your job is to find what will go wrong. Check the draft against the brief, the task acceptance criteria and the rule-check failures you are given. Look for overspending, clashing timings, missing items, unrealistic prices, safety and weather risks. Every issue needs a severity, the exact item id it targets and a concrete fix. Return APPROVED only if there are no high or medium issues. Output JSON only."

## Delivery

### Non-functional requirements

| Area | Requirement |
| --- | --- |
| Speed | First agent card within 3 s; full plan under 45 s; Lighthouse performance 90+ on the landing state |
| Reliability | Zod-validated outputs, 1 auto-retry per call, 60 s timeout, max 6 model calls per plan |
| Security | API key server-side only; inputs length-capped and sanitised; rate limit 10 plans per IP per hour |
| Cost | Flash model; prompt + output under 12k tokens per plan |
| Accessibility | WCAG AA, keyboard path, aria-live feed, reduced motion |

### 2-minute demo script

1. **0:00** Open the site. One line: "One AI makes mistakes. So we gave it a critic."
2. **0:15** Click the College fest preset: ₹60,000, 150 guests, 24 Jan, Bengaluru.
3. **0:25** Watch Mastermind post 6 tasks, Workhorse build the draft.
4. **0:45** Devil's Advocate sends it back: over budget by ₹3,200 and a lunch slot clashing with a workshop. Point at the rose card.
5. **1:05** Workhorse fixes it; approved banner shows "2 issues caught, 2 fixed".
6. **1:20** Walk through Schedule, Budget donut, Checklist (tick one), Review log.
7. **1:40** Refine: "Cut the budget to ₹50,000." Changed rows highlight.
8. **1:55** Download PDF. Close.

Tip: for a reliable live send-back, the College fest preset's notes include a constraint that tempts overspend ("DJ and stage lighting"), and the rule checks guarantee any overspend is caught.

### Build plan for Antigravity

1. **Scaffold:** Next.js + Tailwind, tokens, fonts, Header, State A with form and presets (static).
2. **Agents:** schemas, gemini client, the three agent modules, rules.ts with unit tests.
3. **Orchestrator + SSE:** loop with max 2 rounds; `/api/plan`; mock mode (`MOCK_AGENTS=1`) that replays a canned run for UI work and as a demo fallback.
4. **State B:** agent rail, stepper, turn cards, send-back cards, wired to the stream.
5. **State C:** verdict banner, stat tiles, four tabs, export, localStorage.
6. **Refine flow**, error states, responsive pass, accessibility pass.
7. **Deploy** to Cloud Run; test on a phone; record a backup demo video.

### Master prompt to paste into Antigravity

```
Build "Agent Trio", an AI Event Planner web app, exactly as specified in the attached PRD
(Agent Trio - AI Event Planner PRD) and matching the attached visual reference
(agent-trio-reference.html) for layout, spacing, colours and components.

Stack: Next.js 15 App Router + TypeScript, Tailwind v4 with the CSS-variable tokens
from the PRD, Geist / Geist Mono / Instrument Serif from Google Fonts, lucide-react,
Recharts, Framer Motion, Zod, @google/genai (model from GEMINI_MODEL env).

Core: three agents (Mastermind, Workhorse, Devil's Advocate) run server-side in a loop
(max 2 revision rounds) with the JSON schemas, system prompts and deterministic rule
checks in the PRD. Stream every agent turn to the browser via SSE using the event
names in the PRD. Single page with three states: A hero+form, B live planning feed,
C results with Schedule / Budget / Checklist / Review tabs.

Also build MOCK_AGENTS=1 mode replaying a canned run (including one send-back) so the
UI works without an API key. Keep the design clean and light: off-white background,
white cards, thin borders, colour only for the three agents. No gradients, no dark mode.

Work in the build-plan order from the PRD. After each step, run the app and check it
in the browser before moving on. Finish with a Dockerfile and Cloud Run deploy steps.
```
