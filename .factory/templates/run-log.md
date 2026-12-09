# Factory Run Log: YYYY-MM-DD — <Short Title>

## Checkpoint Header
- **Run ID**: `YYYY-MM-DD-<slug>`
- **Work Item**: `WI-XXX`
- **Branch**: `factory/YYYY-MM-DD-<slug>`
- **Current Stage**: `Intake` | `Triage` | `Planning` | `Building` | `Review` | `Done`
- **Status**: `in_progress` | `paused` | `blocked` | `completed`
- **Last Updated**: `YYYY-MM-DDTHH:MM:SSZ`
- **Last Completed Step**: `<e.g., Stage 3: Planning finalized>`
- **Next Action**: `<Exact step to execute on resume>`
- **PR URL**: `<pending or URL>`

---

## Stage 1–2: Work Item & Triage
<!-- Link or embed the selected work item and triage rationale. -->

## Stage 3: Plan
<!-- Embed completed plan from .factory/templates/plan.md -->

## Stage 4: Build & Verification
- **Commits**: `<short SHAs>`
- **Files Changed**:
  - `...`
- **Verification Output** (`./scripts/factory-check.sh`):
```text
<!-- Paste verbatim output summary -->
```

## Stage 5: Independent Review
<!-- Embed completed review from .factory/templates/review.md -->

## Stage 6: Handoff & Learnings
- **Learnings Added to `.factory/LEARNINGS.md`**: `<summary or "None">`
- **Board Updated**: `yes` | `no`
- **Notes for Human Reviewer**: `<optional concise notes>`
