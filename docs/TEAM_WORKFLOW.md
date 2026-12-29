# Four-person integration workflow

Use this proposed allocation for the first integrated exercise. Confirm people, paths and existing local implementations before assigning issues. These directories are proposed write boundaries. No directories are reserved by GitHub.

| Task | Owner | Proposed path | Consumer | Reviewer |
| --- | --- | --- | --- | --- |
| OT-004 · integrate session | A | demo/engine.js | B and D | D |
| OT-203 · verify ranking | B | demo/engine.test.js | A | A |
| OT-101 · normalize input | C | core/normalize | A | B |
| OT-302 · prediction and replay | D | demo/app.js, demo/index.html, demo/style.css | Students | C |

The older OT-01 through OT-04 tags are retired. Use the three-digit work item IDs above. A and B must coordinate any implementation change to the shared engine. Keep one writer until the handoff.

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

## Local ownership check

Start with the assigned issues. Export only simultaneous active claims into a local JSON array outside the checkout. Replace role letters with confirmed handles. This is an example for a single integration branch.

```json
[{"id":"OT-004","owner":"A","reviewer":"D","outcome":"offline replay","paths":["demo","tools","docs/TEAM_WORKFLOW.md","docs/DEMO.md","docs/README.md"]}]
```

From the repository root run `node tools/team-check.js ../claims.json OT-004 BASE_SHA` with the agreed full 40-character SHA. Use the branch fork point. Paths are repository-relative files or directories without trailing slashes. The checker includes committed, staged, unstaged and untracked non-ignored paths. It rejects overlapping claims, matching outcome names and self-review. It cannot detect paraphrases, missing claims or unreported work. Confirm those in review. This local check does not enforce GitHub permissions.

The CLI rejects empty changes and bases outside HEAD ancestry. A stale ancestor can still pass. Confirm the fork SHA and active issues at review time. Use a trusted registry outside the PR. Review changes to the checker, contracts and workflow separately with an affected consumer. Once handles are confirmed, propose ownership for demo/engine.js (integration and ranking), demo/app.js (experience), tools/ (maintainer) and each extension (capture). No automatic reviewer assignment is active.
