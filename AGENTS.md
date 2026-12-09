# AI Agent Guide (`Web-5-Games-Row`)

This repository operates as an **AI Software Factory**. Before planning, editing, or reviewing code, read the core factory documents:

1. **Lifecycle & Guardrails**: [`.factory/FACTORY.md`](.factory/FACTORY.md) — 6-stage workflow (`Intake -> Triage -> Planning -> Building -> Review -> Done`), branch rules (`factory/YYYY-MM-DD-<slug>`), max 1 focused change per daily run, mandatory independent Review, and checkpointing rules.
2. **Work Board**: [`.factory/BOARD.md`](.factory/BOARD.md) — Current intake backlog, in-progress items, completed work, and rejected proposals. Always check for an active/paused run in `.factory/runs/` before starting new work.
3. **Learnings & Conventions**: [`.factory/LEARNINGS.md`](.factory/LEARNINGS.md) — Repository architecture, exact test/build commands, environment quirks, and known failure modes. Update this file whenever you discover a new convention or pitfall.
4. **Verification Harness**: [`scripts/factory-check.sh`](scripts/factory-check.sh) — Deterministic backend + frontend verification script. Run `./scripts/factory-check.sh` before finishing any Building or Review stage and paste its summary into your run log and PR.

## Non-Negotiable Rules
- **Never** commit or push directly to `master`. Always work on a `factory/YYYY-MM-DD-<slug>` branch and open a PR using `.github/PULL_REQUEST_TEMPLATE.md`.
- **Never** self-approve your own code—Review must happen in a separate agent session.
- **No nonsense / no bloat**: Keep every change small, focused, tested, and directly valuable to the *5 Games in a Row* tracker.
