## Summary
<!-- 1–3 sentences describing what this PR changes and why. -->

- **Work Item**: `WI-XXX` (or GitHub Issue `#...`)
- **Run Log**: `.factory/runs/YYYY-MM-DD-<slug>.md`
- **Category**: `bug` | `improvement` | `feature`

## Context Trail
- **Problem / Goal**: <!-- Concise problem statement -->
- **Approach**: <!-- Why this minimal implementation was chosen -->
- **Files Touched**:
  - `...`

## Verification Evidence
Paste the verbatim summary from `./scripts/factory-check.sh`:

```text
<!-- ./scripts/factory-check.sh output -->
```

## Independent Review
- **Reviewer Session / Agent**: `<separate session or human reviewer>`
- **Verdict**: `APPROVE` | `PENDING`
- **Review Notes**: <!-- Link to review section in run log or brief summary -->

## Safety & Scope Checklist
- [ ] Targets `master` from a `factory/YYYY-MM-DD-<slug>` (or feature) branch
- [ ] Focused on 1 cohesive change (no drive-by refactors or bloat)
- [ ] Tests added/updated for the change
- [ ] `./scripts/factory-check.sh` passes with no new failures
- [ ] No secrets, `.env` files, or build artifacts committed
- [ ] `.factory/LEARNINGS.md` and `.factory/BOARD.md` updated if applicable
