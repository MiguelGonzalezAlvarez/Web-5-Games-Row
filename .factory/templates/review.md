# Independent Review: <WI-XXX> — <Short Title>

- **Work Item**: `WI-XXX`
- **Branch**: `factory/YYYY-MM-DD-<slug>`
- **Reviewer Agent**: `<separate-agent-session-id>` (MUST differ from Author Agent)
- **Date**: `YYYY-MM-DD`
- **Verdict**: `APPROVE` | `REQUEST_CHANGES`

## Checklist
- [ ] Diff matches the approved plan and stays strictly in scope (no bloat / no unrelated edits)
- [ ] No direct changes to `master`; branch naming follows `factory/YYYY-MM-DD-<slug>`
- [ ] Acceptance criteria from the work item are satisfied
- [ ] New or updated tests cover the change and edge cases
- [ ] `./scripts/factory-check.sh` independently executed and verified
- [ ] No secrets, debug leftovers, or broken configs introduced
- [ ] `.factory/LEARNINGS.md` updated if new quirks/conventions were uncovered

## Independent Verification Output
```text
<!-- Paste verbatim summary from running ./scripts/factory-check.sh -->
```

## Findings
<!-- List any blocking issues (must fix before merge) and non-blocking suggestions. Write "None" if clean. -->

### Blocking
- None

### Non-Blocking
- None

## Summary
<!-- 1–3 sentence final assessment. -->
