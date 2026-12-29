# Four-person integration workflow

Use this proposed allocation for the first integrated exercise. Confirm people, paths and existing local implementations before assigning issues. These directories are proposed write boundaries. No directories are reserved by GitHub.

| Task | Owner | Proposed path | Consumer | Reviewer |
| --- | --- | --- | --- | --- |
| OT-01 · coordinate labels and session | A | app/integration | B and D | D |
| OT-02 · measure and rank | B | core/ranking | A | A |
| OT-03 · normalize input | C | core/normalize | A | B |
| OT-04 · prediction and replay | D | app/ui | Students | C |

## Before writing

1. Share the location and status of unpublished local work without exposing private content. Search the checkout, open and closed issues and PRs for equivalent behavior. Search by user action as well as function name.
2. Claim one deliverable in one issue. Record base SHA, owner, reviewer, allowed paths, dependencies, input, expected result and one failure case. Use OT identifiers as task tags, separate from GitHub issue numbers.
3. If another task already owns a path or delivers the same result, join it as a reviewer or split the boundary before editing. Only one writer edits shared contracts, lockfiles or global configuration at a time.
4. Work on a short-lived branch from current main. Open a draft PR early. Use separate worktrees for simultaneous coding sessions. Do not let two tools edit one checkout concurrently.

## Integration

A coordinates contract changes. Agree on an example with affected consumers, support old readers during migration and remove the old format only after verification. Test the latest combined changes before merge. A green isolated test does not establish end-to-end behavior.

At the end of each work session, post the handoff below on the issue or PR. An internal daily log can link to the same record. Keep a single authoritative task status in GitHub.

```text
Task / owner / branch / tested SHA
Changed behavior and files
Producer -> input -> output -> consumer
Tests run / observed results / skipped checks
Open conflict or dependency / person needed
Next smallest action / rollback
```

If main breaks, pause dependent merges, identify the last passing commit, isolate the failing PR and coordinate a revert. Preserve user changes. Never rewrite shared history.

## Merge order

Before parallel work, A and C agree on the fixture and B independently checks the answers. D can build against the restricted preview in the contract. Merge the reviewed fixture first, then normalization and ranking, then session wiring and UI. Recheck overlapping paths against current main before each merge. A reviewer other than the author must reproduce the [walkthrough](FIRST_INTEGRATION.md) on the combined revision before closing the milestone.
