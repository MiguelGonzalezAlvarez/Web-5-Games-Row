# AI Software Factory Specification (`Web-5-Games-Row`)

This repository implements an **AI Software Factory** modeled on the [Mastra AI Software Factory](https://mastra.ai/articles/what-is-ai-software-factory) architecture. It turns autonomous daily maintenance and feature development into a predictable, auditable, human-governed engineering pipeline.

---

## 1. The Four Core Pillars

1. **Goal-Driven Orchestration**
   - Every factory run targets a single, high-value, verifiable outcome—never open-ended tinkering.
   - Orchestration decomposes work into discrete stages with explicit inputs, outputs, and exit criteria so each step has focused context.

2. **Staged Automation**
   - All work flows through six deterministic stages:
     `Intake -> Triage -> Planning -> Building -> Review -> Done` (or `Rejected`).
   - Context follows the task via structured markdown artifacts (`.factory/templates/`), eliminating tribal knowledge and context drift across sessions.

3. **Learning Infrastructure**
   - Persistent operational memory lives in [`.factory/LEARNINGS.md`](./LEARNINGS.md).
   - Every agent **reads** `LEARNINGS.md` before planning or coding, and **updates** it whenever a new convention, quirk, or failure mode is discovered.

4. **Human Workflow Redesign**
   - Humans govern the factory at high leverage points: prioritizing `.factory/BOARD.md`, filing intake items via `.github/ISSUE_TEMPLATE/factory-intake.md`, and reviewing/merging PRs formatted with `.github/PULL_REQUEST_TEMPLATE.md`.
   - Every PR carries the full context trail (Work Item -> Plan -> Verification Evidence -> Independent Review) so human review takes minutes, not hours.

---

## 2. The 6-Stage Lifecycle

```text
Intake ──► Triage ──► Planning ──► Building ──► Review ──► Done
              │
              └──► Rejected
```

### Stage 1: Intake
- **Goal**: Capture candidate bugs, reliability improvements, tech debt fixes, and focused UX/product features.
- **Sources**: GitHub Issues (`factory-intake`), human additions to `.factory/BOARD.md`, or periodic codebase audits.
- **Artifact**: Work item following `.factory/templates/work-item.md` listed under `## Intake` in `.factory/BOARD.md`.
- **Exit Gate**: Item has a clear problem statement, category (`bug` | `improvement` | `feature`), and observable acceptance criteria.

### Stage 2: Triage ("No Nonsense / No Bloat" Gate)
- **Goal**: Select **at most 1** highest-value item for the current run and reject low-value or bloated proposals.
- **Triage Criteria (all must pass)**:
  - **Real Value**: Fixes a concrete bug, prevents a failure mode, or visibly improves the *5 Games in a Row* user experience.
  - **No Bloat**: Does not introduce unnecessary frameworks, speculative abstractions, or heavy dependencies.
  - **Bounded Scope**: Completable cleanly in a single focused PR (typically 1–6 files touched, easy to review in <10 minutes).
  - **Verifiable**: Acceptance criteria can be proven via automated tests, `scripts/factory-check.sh`, or deterministic reproduction.
- **Exit Gate**: Selected item moves to `Planning` on `.factory/BOARD.md`; rejected items move to `Rejected` with a 1-line rationale.

### Stage 3: Planning
- **Goal**: Produce a concrete, minimal implementation plan before editing code.
- **Required Reading**: `.factory/LEARNINGS.md` + relevant source and test files.
- **Artifact**: Plan section recorded in the active run log `.factory/runs/YYYY-MM-DD-<slug>.md` (based on `.factory/templates/plan.md`).
- **Exit Gate**: Plan lists exact files to create/modify, edge cases, test strategy, and rollback/safety notes. Item moves to `Building`.

### Stage 4: Building
- **Goal**: Implement the planned change cleanly on an isolated branch and verify it deterministically.
- **Branch Rule**: Always branch from up-to-date `master` using `factory/YYYY-MM-DD-<slug>`.
- **Verification**: Run `./scripts/factory-check.sh` and any targeted tests. Fix all failures introduced by the change.
- **Artifact**: Working commits on the feature branch + pasted verification report in `.factory/runs/YYYY-MM-DD-<slug>.md`.
- **Exit Gate**: All relevant checks pass, diff stays strictly within the plan, and item moves to `Review`.

### Stage 5: Review (Dual Independent Verification Gates)
- **Goal**: Catch defects, regressions, scope creep, and product bloat *before* merging into `master`.
- **Independence Rule**: Both review gates **MUST** be performed in **separate agent sessions** distinct from the authoring session. Self-review never satisfies either gate.
- **Stage 5A — Technical Independent Review**:
  1. Read the work item, plan, `.factory/LEARNINGS.md`, and the full `git diff master...HEAD`.
  2. Independently run `./scripts/factory-check.sh --strict` (must exit `0` with `0` failed and `0` skipped).
  3. Verify acceptance criteria, test quality, security, and zero regressions using `.factory/templates/review.md`.
  4. Verdict: `APPROVED` or `CHANGES_REQUESTED` (returns to `Building`, max 2 cycles).
- **Stage 5B — Final Product & Anti-Bloat Gatekeeper (Required for Auto-Merge)**:
  1. Runs **after** Stage 5A `APPROVED` and **after** the PR is opened and GitHub CI checks are green (no failing checks).
  2. A separate final reviewer agent inspects the PR diff, description, and project trajectory (`.factory/BOARD.md` + `README.md`) to answer:
     - *Direction*: Does this genuinely move *5 Games in a Row* in the right direction?
     - *Anti-Bloat*: Is there any garbage, dead code, over-engineering, cosmetic churn, or unnecessary complexity?
     - *Completeness*: Are all local (`./scripts/factory-check.sh --strict`) and GitHub PR checks green with zero merge conflicts?
  3. Verdict:
     - `MERGE_APPROVED`: Authorized for autonomous squash-merge into `master`.
     - `HOLD_FOR_HUMAN`: Do **NOT** merge; leave the PR open with the gatekeeper's rationale for human decision.

### Stage 6: Done (Conditional Auto-Merge & Learning Capture)
- **Goal**: Safely land verified, gatekeeper-approved changes into `master` via PR and capture learnings.
- **Actions**:
  1. Push `factory/YYYY-MM-DD-<slug>` and open a PR against `master` using `.github/PULL_REQUEST_TEMPLATE.md` (linking the run log, pasting `./scripts/factory-check.sh --strict` output, and Stage 5A verdict).
  2. Verify GitHub PR checks (`gh pr checks`) have no failures and the PR is cleanly mergeable.
  3. Run **Stage 5B (Final Product & Anti-Bloat Gatekeeper)** and record its verdict in the PR comments and run log.
  4. **Auto-Merge Rule**:
     - If **ALL** conditions hold (`./scripts/factory-check.sh --strict` PASS with 0 failed/0 skipped + Stage 5A `APPROVED` + GitHub CI checks green + Stage 5B `MERGE_APPROVED`), merge via `gh pr merge <num> --squash --delete-branch` (never push directly to `master`).
     - If **ANY** condition fails or Stage 5B returns `HOLD_FOR_HUMAN`, leave the PR open for human review.
  5. Record newly discovered patterns or pitfalls in `.factory/LEARNINGS.md`, update `.factory/BOARD.md` (`Done` if merged, `Review` if held), and finalize `.factory/runs/YYYY-MM-DD-<slug>.md`.

---

## 3. Autonomy & Safety Guardrails

| Guardrail | Rule |
|-----------|------|
| **Default Branch Protection** | **NEVER** commit directly to `master` or push broken/unverified code to `master`. All factory work happens on `factory/YYYY-MM-DD-<slug>` branches and merges via PR. |
| **Daily Scope Cap** | Maximum **1 focused change** per daily run. Do not bundle unrelated refactors or drive-by formatting changes. |
| **No Nonsense / No Bloat** | Reject cosmetic churn, unused abstractions, unrequested dependency upgrades, or features that dilute the Manchester United 5-Games-in-a-Row challenge tracker. |
| **Mandatory Independent Review** | Every change must pass a separate reviewer agent session using `.factory/templates/review.md` before a PR is marked ready. |
| **Deterministic Verification** | `./scripts/factory-check.sh` must be executed and its verbatim summary included in the run log and PR description. Never silence or skip failing tests to force a pass. |
| **Secrets & Credentials** | Never commit `.env` files, API keys, tokens, or credentials. Use `.env.example` placeholders only. |
| **Destructive Actions** | Never force-push, rewrite shared git history, drop production data, or run `npm run deploy` (which pushes to `gh-pages`/`master`) autonomously. |

---

## 4. Quota-Resilience & Checkpointing

Autonomous runs may pause due to model quota limits, rate limits, or session timeouts. To guarantee zero lost work and safe resumption:

1. **One Run Log per Attempt**: Create `.factory/runs/YYYY-MM-DD-<slug>.md` (from `.factory/templates/run-log.md`) as soon as an item enters `Planning`.
2. **Checkpoint After Every Stage**: Update the run log's `Current Stage`, `Status` (`in_progress` | `paused` | `blocked` | `completed`), `Branch`, `Last Completed Step`, and `Next Action` before moving to the next stage or whenever pausing.
3. **Resume Before Starting New Work**: At the start of any factory run, inspect `.factory/runs/` and `.factory/BOARD.md` for an `in_progress` or `paused` run:
   - If one exists, **resume it** on its existing `factory/YYYY-MM-DD-<slug>` branch from `Next Action`.
   - Do **not** start a second concurrent daily item until the paused run is either `completed` or explicitly moved back to `Intake`/`Rejected`.
4. **Atomic Commits**: Commit verified intermediate progress to the feature branch (`WIP:` commits are acceptable while paused, squashed or cleaned up before Review) so no edits are lost between sessions.

---

## 5. Quick Reference

- **Work Board**: [`.factory/BOARD.md`](./BOARD.md)
- **Learnings**: [`.factory/LEARNINGS.md`](./LEARNINGS.md)
- **Templates**: [`.factory/templates/`](./templates/)
- **Run Logs**: [`.factory/runs/`](./runs/)
- **Verification Harness**: [`scripts/factory-check.sh`](../scripts/factory-check.sh)
- **Agent Entrypoint**: [`AGENTS.md`](../AGENTS.md)
