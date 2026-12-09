# AI Software Factory Work Board

> Governed by [`.factory/FACTORY.md`](./FACTORY.md).
> **WIP Limit**: At most **1** active item across `Planning` / `Building` / `Review` per daily run.
> Always check `.factory/runs/` for a paused run before pulling a new item from `Intake`.

---

## Intake

Prioritized backlog seeded from the initial codebase audit (ordered by priority & impact):

### WI-001 `[bug]` `[P0]` Repair Test Suites, Build-Breaking Errors & Deploy Script
- **Area**: `fullstack`
- **Value**: Establishes reliable green quality gates (`pytest`, `vitest --run`, `tsc`, `eslint`, `astro build`).
- **Scope**:
  - Fix undefined `setError(...)` in `frontend/src/components/community/CommunityFeed.tsx:28`.
  - Fix `frontend/package.json` `"deploy"` script (targets `gh-pages` branch, NOT `master`, to prevent overwriting `master`), and add `"test:run"` and `"typecheck"` npm scripts.
  - Repair stale backend tests (`test_api.py`, `test_api_integration.py`, `test_services.py` — e.g., `test_next_match_not_found` fallback, `test_service_initialization` provider allowlist) and frontend tests (`components.test.tsx`, `integration.test.tsx` — ESM `require(...)`, missing `getNextMatch` mock, `ErrorState` assertion).
  - *(Note: `.github/workflows/ci-cd.yml` `master` branch trigger was already fixed during factory setup.)*
- **Acceptance Criteria**:
  - Backend `pytest tests/ -v`, frontend `npm test -- --run`, `npx tsc --noEmit`, and `npm run build` all pass cleanly.
  - `frontend/package.json` `deploy` no longer targets `master`.

### WI-002 `[bug]` `[P0]` Fix Astro Base-Path Navigation, Active Nav State & Missing Assets
- **Area**: `frontend`
- **Value**: Fixes broken links and 404 assets under `base: '/5-Games-Row'` and gives users clear active-page orientation.
- **Scope**:
  - Prefix all internal links and static asset URLs in `frontend/src/layouts/Layout.astro` with `import.meta.env.BASE_URL` (`/`, `/standings`, `/simulator`, `/community`, `/favicon.svg`, `/manifest.json`).
  - Add `aria-current="page"` and active nav styling for the current route.
  - Remove or supply missing `/og-image.png` and `/icon-192.png` references.
- **Acceptance Criteria**:
  - All 4 pages navigate cleanly under `/5-Games-Row`, active nav item is highlighted with `aria-current="page"`, and zero 404 asset references remain.

### WI-003 `[bug]` `[P1]` Fix Backend Auth/Security, WebSocket Prefix & Ruff Lint Debt
- **Area**: `backend`
- **Value**: Fixes crashing `/notifications` endpoints, secures unauthenticated broadcast routes, removes dead config code, and makes `ruff` CI green.
- **Scope**:
  - Consolidate `get_current_user` / `get_current_user_required` in `backend/app/core/security.py` (replacing `NotImplementedError` used by `notifications.py`).
  - Require authentication on `/api/v1/notifications/notify*` routes.
  - Remove dead `backend/app/core/settings.py` (superseded by `config.py`).
  - Fix `/api/v1/ws/ws/*` double prefix (preserving compatibility or updating clients/tests together).
  - Clean `ruff check backend/app --ignore E501` issues (525 pre-existing issues, mostly auto-fixable whitespace/imports).
- **Acceptance Criteria**:
  - Notification subscribe/unsubscribe work with JWT; unauthenticated `/notify` returns `401`; `ruff check backend/app --ignore E501` exits `0`.

### WI-004 `[improvement]` `[P1]` Fix Cross-Island Toast Notifications via Shared Zustand Store
- **Area**: `frontend`
- **Value**: Makes provider-switch feedback and user action toasts actually visible across Astro islands (currently silently dropped due to Astro island React Context isolation).
- **Scope**:
  - Replace React Context in `frontend/src/components/ui/Toast/Toast.tsx` with a small Zustand store (already installed) so `DemoModeToggle`, `MatchPredictor`, and `CommunityFeed` can dispatch toasts rendered by `ToastWrapper`.
- **Acceptance Criteria**:
  - Switching providers or triggering actions visibly renders dismissible toasts across islands; unit test verifies cross-component toast dispatch.

### WI-005 `[feature]` `[P1]` Live Next-Match Countdown & Challenge Share Card in `HaircutCounter`
- **Area**: `frontend`
- **Value**: Core domain delight for the haircut challenge — live `Dd Hh Mm Ss` kickoff countdown plus one-click "Share Challenge Status" copying a formatted `#TheUnitedStrand #5GamesInARow` summary with days + streak.
- **Scope**:
  - Enhance `HaircutCounter.tsx` with a live countdown timer driven by `next_match_date` (handling past/live kickoff gracefully) and a Copy/Share button with Toast confirmation.
- **Acceptance Criteria**:
  - Countdown ticks every second for future `next_match_date`; share button copies accurate status text and triggers confirmation toast; covered by Vitest tests.

### WI-006 `[feature]` `[P1]` Persistent Match Predictions & Haircut-Impact Indicator in `MatchPredictor`
- **Area**: `frontend`
- **Value**: Turns `MatchPredictor` from ephemeral state into a sticky tracker showing whether the predicted score extends or resets Frank's 5-game streak.
- **Scope**:
  - Persist predictions per `match_id` in `localStorage` (with optional backend sync when authenticated).
  - Display `"Extends streak to X/5"` vs `"Resets streak to 0/5 — Back to Day 1!"` badge accounting for MU home/away side.
  - Allow editing/resetting predictions and viewing past prediction history.
- **Acceptance Criteria**:
  - Reloading preserves prediction per `match_id`; badge accurately reflects MU win/draw/loss for both home and away fixtures; unit-tested.

### WI-007 `[improvement]` `[P2]` Upgrade `HaircutSimulator` with Live Challenge Days, Milestones & Deterministic Hair Rendering
- **Area**: `frontend`
- **Value**: Eliminates SVG render flicker (`Math.random()`), fixes `setInterval` leak on unmount, and syncs the simulator to real `days_since_start` (instead of hardcoded `500` / max `600`).
- **Scope**:
  - Sync to live `days_since_start` (fallback to computed days since `2024-10-05`) and dynamically raise slider max above current day.
  - Replace `Math.random()` with deterministic strand opacity; clean up animation interval on unmount.
  - Add clickable milestone presets (`Day 0 — Oct 5, 2024`, `Day 100`, `Day 365`, `Today`).
- **Acceptance Criteria**:
  - Zero flicker/hydration mismatch, dynamic "Today" preset matches live challenge days, interval cleans up on unmount; unit-tested.

### WI-008 `[feature]` `[P2]` Premier League Table Search/Filter & Challenge Context Banner on `LeagueTable` / `ManchesterMatches`
- **Area**: `frontend`
- **Value**: Lets fans filter match history (`All` / `Wins` / `Draws` / `Losses` / `Upcoming`) and see MU's form, points gap to top 4, and streak-breaking match at a glance.
- **Scope**:
  - Add result-filter pills + W/D/L summary bar to `ManchesterMatches.tsx`.
  - Add team search input + MU quick-summary strip (position, form, GD) to `LeagueTable.tsx`.
- **Acceptance Criteria**:
  - Filter pills and team search work instantaneously client-side with accessible keyboard/ARIA controls; covered by Vitest tests.

---

## Triage

*(Empty — pull top candidate from `Intake` at the start of the next factory run.)*

---

## Planning

*(Empty)*

---

## Building

*(Empty)*

---

## Review

*(Empty)*

---

## Done

- **WI-000 `[infra]` Bootstrap AI Software Factory** — Added `.factory/` specification, templates, board, learnings, checkpointed `runs/` directory, `scripts/factory-check.sh`, GitHub PR/Issue templates, `AGENTS.md`, and `master` CI trigger in `.github/workflows/ci-cd.yml`.

---

## Rejected

*(No rejected items yet. Record rejected proposals here with a 1-line rationale per `.factory/FACTORY.md`.)*
