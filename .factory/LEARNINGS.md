# Repository Learnings & Conventions (`Web-5-Games-Row`)

> **Living Learning Infrastructure** — Every AI agent must read this file before Planning or Building, and append newly discovered conventions, quirks, or failure modes before moving a work item to `Done`.

---

## 1. Repository Architecture

- **Product**: *5 Games in a Row* — fan web app tracking Frank Ilett's (`@TheUnitedStrand`) viral haircut challenge (won't cut his hair until Manchester United wins 5 games in a row; challenge start date: `2024-10-05`).
- **Default Branch**: `master` (not `main`).
- **Backend** (`backend/`):
  - **Stack**: FastAPI + SQLAlchemy 2 + Pydantic v2 + SQLite (`5gamesrow.db` default) + Alembic.
  - **Entrypoint**: `backend/main.py` (default port `8002`; `API_BASE_URL` defaults to `http://localhost:8002/api/v1`).
  - **Layout**: `backend/app/{api,core,db,models,schemas,services,data}`, `backend/tests/`.
  - **Football Data Providers**: Multi-provider service (`api-football`, `openfootball`, `football-data.org`, `thesportsdb`, `demo`) with in-memory TTL cache and demo fallback.
- **Frontend** (`frontend/`):
  - **Stack**: Astro 4 static site (`output: 'static'`, `base: '/5-Games-Row'`) + React 18 islands (`client:load`) + TypeScript + CSS Modules (`*.module.css`) + Framer Motion + Lucide icons + Zustand (`src/stores/appStore.ts`) + TanStack Query.
  - **Pages**: `/`, `/standings`, `/simulator`, `/community`.
  - **Layout**: `frontend/src/{components,layouts,pages,stores,styles,utils,lib,types,__tests__}`.

---

## 2. Environment Bootstrap & Verification Commands

Run `./scripts/factory-check.sh` as the primary deterministic verification harness.

### First-Time Local / VM Dependency Bootstrap
```bash
# Backend virtualenv
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt

# Frontend dependencies
cd frontend && npm ci
```

### Exact Check Commands
| Check | Command | Notes |
|-------|---------|-------|
| Full Factory Harness | `./scripts/factory-check.sh` | Runs backend + frontend checks and prints a Markdown summary table. Use `--strict` to fail on skipped checks, `--strict-lint` to enforce style lints. |
| Backend Tests | `cd backend && .venv/bin/pytest tests/ -v` | Uses `backend/pytest.ini` (`pythonpath = .`, `asyncio_mode = auto`). |
| Backend Lint (Ruff) | `ruff check backend/app --ignore E501` | Config in `backend/pyproject.toml`. Currently has 525 pre-existing style issues (tracked in `WI-003`). |
| Frontend Typecheck | `cd frontend && npx tsc --noEmit` | Currently fails until `CommunityFeed.tsx:28` is fixed (`WI-001`). |
| Frontend Tests | `cd frontend && CI=true npm test -- --run` | **CRITICAL**: Plain `npm test` launches Vitest in interactive watch mode and will hang CI/agents unless `CI=true` or `--run` is passed. |
| Frontend Build | `cd frontend && npm run build` | Builds static Astro output to `frontend/dist/`. |
| Frontend Lint | `cd frontend && npm run lint` | Runs `eslint src --ext .ts,.tsx`. |

---

## 3. Known Pitfalls & Recurring Failure Modes

1. **Astro Island React Context Isolation**:
   - `frontend/src/layouts/Layout.astro` wraps `<slot />` in `<ReactQueryProvider client:load><ToastWrapper client:load>`.
   - In Astro, React Context does **not** cross sibling/nested `client:load` island boundaries. `Toast.tsx` currently falls back silently to a no-op, so toasts triggered from `DemoModeToggle` or other islands never render.
   - **Rule**: Use a shared Zustand store (not React Context) for cross-island UI state like toasts or provider selection (tracked in `WI-004`).

2. **Astro `base: '/5-Games-Row'` Path Mismatch**:
   - `frontend/astro.config.mjs` sets `base: '/5-Games-Row'`, so root-relative links like `/standings` or `/favicon.svg` break when deployed to GitHub Pages.
   - **Rule**: Always construct internal URLs and public asset paths relative to `import.meta.env.BASE_URL`. Never reference missing assets (`/og-image.png`, `/icon-192.png`) unless they exist in `frontend/public/`.

3. **Dangerous `frontend/package.json` Deploy Script**:
   - `"deploy": "gh-pages -d dist -b master"` currently targets `master` instead of `gh-pages`, which would overwrite the source branch if run!
   - **Rule**: Never run `npm run deploy` autonomously; fix the target branch to `gh-pages` in `WI-001`.

4. **Pre-existing Build & Test Drift (Tracked in `WI-001`)**:
   - `frontend/src/components/community/CommunityFeed.tsx:28` calls undefined `setError(...)` (causes TS/runtime failure).
   - `frontend/src/__tests__/components.test.tsx` & `integration.test.tsx` contain stale assertions (`require('../utils/api')` in ESM, missing `getNextMatch` mock, `/failed to load/i` vs `ErrorState`).
   - Backend `test_next_match_not_found` misses `get_last_manchester_united_match` fallback, and `test_service_initialization` has a stale provider allowlist missing `api-football` / `openfootball`.

5. **Backend Auth, Config & Route Traps (Tracked in `WI-003`)**:
   - `backend/app/core/security.py:get_current_user_required` raises `NotImplementedError` (breaking `notifications.py`), while `community.py` defines its own working dependency.
   - `/api/v1/notifications/notify*` currently lacks authentication.
   - `websocket.py` mounted under `/ws` produces a double prefix (`/api/v1/ws/ws/stats`).
   - `backend/app/core/settings.py` is dead code superseded by `backend/app/core/config.py`.
   - `backend/pytest.ini` mixes `[pytest]` and `[alembic]` sections.

6. **Duplicate Frontend API Clients**:
   - Active components import `frontend/src/utils/api.ts`, while `frontend/src/lib/api/client.ts` and `frontend/src/types/api.d.ts` also exist. Do not add a third client; keep changes consistent with `src/utils/api.ts` unless intentionally consolidating.

7. **Deterministic Rendering in React Components**:
   - Avoid `Math.random()` inside render/SVG paths (currently present in `HaircutSimulator.tsx`, causing flicker and hydration mismatches — tracked in `WI-007`). Always clean up `setInterval`/`setTimeout` in `useEffect` return callbacks.

---

## 4. Changelog of Learnings

- **2026-12-09**: Initialized from codebase audit (`master` @ `7732ff2`). Documented Astro island context isolation, `base: '/5-Games-Row'` mismatch, `npm test` watch-mode trap, `deploy` branch hazard, `CommunityFeed.tsx:28` bug, backend auth/WebSocket pitfalls, and 525 pre-existing ruff issues.
- **2026-12-09 (`WI-001`)**:
  - Backend requires `pydantic[email]` (`email-validator`) for `EmailStr` in `app/schemas/schemas.py` — pinned in `backend/requirements.txt`.
  - Backend API tests require SQLite tables initialized before `TestClient` requests; handled via session-autouse `backend/tests/conftest.py`.
  - Frontend Vitest requires `resolve.alias['@'] = ./src` in `frontend/vitest.config.ts` to resolve `@/lib/utils`.
  - Frontend tests use ESM imports (`import { api } from '../utils/api'` + `vi.mocked(api)`), TanStack Query v5 `gcTime` (not `cacheTime`), and custom DOM matchers registered in `frontend/src/__tests__/setup.ts`.
  - `frontend/package.json` now includes `test:run`, `typecheck`, and safe `deploy` targeting `gh-pages`.
