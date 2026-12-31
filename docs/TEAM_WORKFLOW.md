[TEAM_WORKFLOW.md](https://github.com/user-attachments/files/37048515/TEAM_WORKFLOW.md)
# Off-Thread | Four contributors, one working demonstration

Use this as the working agreement for humans and coding tools. [Agent instructions](../AGENTS.md) govern execution. [Contracts](CONTRACT.md) govern meaning. [Verification](TESTING.md) governs test evidence. The proposed roles below grant no GitHub permission.

## 1. What the team ships together

A student reads three comments, predicts in a specified unit, reveals the observed distribution, changes order without losing rows, and explains one assumption that affects the result. Keep that path reproducible even when a candidate model, extension or service is unavailable.

One issue owns one outcome. Its assigned owner coordinates the diff. Its reviewer checks a failure case outside the implementation author's reasoning. Record status once in the issue or PR. The private daily log links there. Never assume an AI transcript is a task registry.

## 2. First integration assignments\n\nUse this proposed allocation for the first integrated exercise. Confirm people, paths and existing local implementations before assigning issues. These directories are proposed write boundaries. No directories are reserved by GitHub.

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



## 3. Change ownership by boundary

| Area | Writer responsibility | Independent check |
|---|---|---|
| A · integration and AI | Target, label join, inference boundary, revision binding | B independently recounts outcomes. D checks preview fields. |
| B · analysis and research | Ranking, exactness, sensitivity, baseline evaluation | A checks integration. C confirms membership and indexing. |
| C · capture and normalization | Exporter, IDs, provenance, missingness | A checks conversion. D checks coverage disclosure. |
| D · experience | Guess units, interaction, accessibility, explanation | C checks exposed data. A verifies the actual session. |

These are starting responsibilities. Confirm names at assignment time. If A and B work on a common algorithm, one owns production logic and the other an independent oracle in a separate path. Exchange expected semantics before code. Do not derive the reference result by calling the optimized helper. Rotate review if the designated reviewer authored a material part of the solution.

Shared files include the engine, lockfiles, contracts, CI and root instructions. Assign one writer until a named handoff. Parallel agents use separate worktrees and nonoverlapping allowed paths. Read-only review is safe to run concurrently when permitted.

## 4. Claim a task

```text
Task ID / issue / user-visible outcome
Owner / independent reviewer / affected consumer
Base branch / fork SHA / prerequisite PRs
Allowed paths / protected paths
Input example / units / expected output
Counterexample / failure behavior
Smallest verification / rollback
Remote actions authorized for this task
```

Search by behavior, not just filename. Two independently implemented replay widgets can conflict even in different directories. For undocumented local work, ask the owner for a short path list and status without requesting private code or data.

## Local ownership check

Start with the assigned issues. Export only simultaneous active claims into a local JSON array outside the checkout. Replace role letters with confirmed handles. This is an example for a single integration branch.

```json
[{"id":"OT-004","owner":"A","reviewer":"D","outcome":"offline replay","paths":["demo","tools","docs/TEAM_WORKFLOW.md","docs/DEMO.md","docs/README.md"]}]
```

From the repository root run `node tools/team-check.js ../claims.json OT-004 BASE_SHA` with the agreed full 40-character SHA. Use the branch fork point. Paths are repository-relative files or directories without trailing slashes. The checker includes committed, staged, unstaged and untracked non-ignored paths. It rejects overlapping claims, matching outcome names and self-review. It cannot detect paraphrases, missing claims or unreported work. Confirm those in review. This local check does not enforce GitHub permissions.

The CLI rejects empty changes and bases outside HEAD ancestry. A stale ancestor can still pass. Confirm the fork SHA and active issues at review time. Use a trusted registry outside the PR. Review changes to the checker, contracts and workflow separately with an affected consumer. Once handles are confirmed, propose ownership for demo/engine.js (integration and ranking), demo/app.js (experience), tools/ (maintainer) and each extension (capture). No automatic reviewer assignment is active.


## 5. Build a compatible vertical slice

1. A and C freeze a small synthetic fixture, identity map and expected omissions. B calculates the counts without calling production code. D starts with the restricted preview and an invalid-input case.
2. Keep a valid old consumer working during migration. For incompatible semantics, publish a versioned proposal and one valid and invalid fixture before implementing the new writer.
3. Each contributor tests their changed boundary and one adjacent consumer. Preserve producer losses as explicit limitations. A green test in an isolated branch cannot establish end-to-end compatibility.
4. A nonauthor replays the combined [walkthrough](FIRST_INTEGRATION.md). Verify counts, units, label binding, restoration and rejection of stale inputs. Report untested surfaces.
5. After approval, the designated maintainer integrates in dependency order. Repeat the smallest high-value acceptance check on the actual resulting main revision.

## 6. Branch and PR protocol

Use feat/, fix/, test/, research/, docs/ or perf/ with a short outcome. Keep commits independently understandable. Draft status signals work available for review. It is not approval. A local patch is not a remote change.

| State | Evidence needed to advance |
|---|---|
| Proposed | Outcome, owner, consumer and counterexample |
| Claimed | Confirmed fork point, paths and no active overlap |
| Implemented locally | Diff and targeted evidence at an identified tree |
| Draft | Correct base, disclosure, reproduction and limitations |
| Reviewable | Current verification, identified reviewer, no unresolved high-impact defect |
| Integrated | Actual resulting main SHA and combined acceptance evidence |
| Released | Rehearsed submission paths, access, disclosure and current official requirements |

A tool may prepare a PR body without posting it. Push, PR creation, review requests, changing status, retargeting, merging, deleting branches and deploying are distinct external effects. Use the scope already authorized for the task.

### Stack and aggregate decision

At the reference snapshot, [#23](https://github.com/neo6bs988-dev/Off-Thread/pull/23) is an aggregate candidate. [#24](https://github.com/neo6bs988-dev/Off-Thread/pull/24) and [#25](https://github.com/neo6bs988-dev/Off-Thread/pull/25) target its branch. Re-fetch current heads before using this relationship. Neither sibling proves compatibility with the other.

```mermaid
flowchart TD
    A["Pin main and active heads"] --> B["Compare content and ancestry"]
    B --> C{"Which landing plan is approved?"}
    C -->|Aggregate| D["Audit included and missing changes"]
    C -->|Individual| E["Order parents before children"]
    D --> F["Build isolated combined tree"]
    E --> F
    F --> G{"Consumer checks pass?"}
    G -->|No| H["Return conflict to owner"]
    G -->|Yes| I["Review exact candidate"]
```

**Aggregate route.** Map each included source head to content in the candidate. Compare all changes since its original base, including docs, approvals, licenses, CI, resolved conflicts and integration-only files. If a constituent advanced, list the missing commits. Preserve author credit. After landing, coordinate superseded PR status with owners.

**Individual route.** Reconstruct effective dependencies, land parents first, then re-evaluate each child against the new base. Recover aggregate-only fixes with an explicit owner. Verify that a squash merge has not caused already-landed work to appear as a new diff. Do not independently merge the aggregate as well.

**Both routes.** Keep parent branches available until dependent PRs are accounted for. Verify equivalent files and behavior, not only commit reachability. If neither route can be verified, preserve the last good demo. No blanket approval follows from this document.

### Review commands

Use verified, locally available refs from the intended checkout. Replace placeholders before executing.

```sh
git status --short --branch
git rev-parse HEAD
git diff --check
git diff --cached --check
git diff --cached --name-status
git merge-base BASE_REF HEAD
git diff --stat BASE_REF...HEAD
git diff --name-status CANDIDATE_A CANDIDATE_B
```

The three-dot comparison is useful for proposed changes since divergence. The last command compares final trees. Neither proves identical behavior. Inspect untracked files separately. Exclude private claims and data from staging.

## 7. Review the claims, not just the code

| Change | Reviewer asks | Evidence |
|---|---|---|
| Adapter | Are exclusions and identity losses explicit? | Count reconciliation and difficult fixture |
| Metric | Could both implementations share the same bug? | Independent hand calculation or oracle |
| ML | Can development data or labels leak? | Split manifest, model record and adverse slice |
| UI | Can the user infer answers before prediction? | Keyboard and accessibility walkthrough |
| Infrastructure | Does the check run on the relevant base? | Event, tested SHA, permissions and result |
| Public statement | Is the result scoped to its actual population and unit? | Reproduction command and counterexample |

Record AI assistance and what a human verified. Collect no hidden reasoning traces. A second pass by the author is self-review.

## 8. Conflicts, rollback and handoff

- **P0** — private disclosure, missing rows, invalid scoring, answer leakage, wrong units, destructive overwrite or broken submission. Pause the affected path, preserve a safe reproducer and notify the responsible owner privately when sensitive.
- **P1** — missing adjacent checks, unacceptable performance, unresolved dependency or unsupported claim. Resolve before promoting the affected capability.
- **P2** — polish or optional extension. Defer when the critical path is at risk.

If main regresses, identify the last passing revision and smallest failed boundary. Prepare a targeted correction or reviewed revert, account for children, and recheck the original failure plus adjacent behavior. Never rewrite shared history or discard user work as a convenience.

```text
Task / owner / branch / tested SHA / actual base
What now works / affected files / interface units
Producer -> input -> output -> consumer
Command / observed result / skipped scope
Current failure or dependency / owner needed
Next smallest authorized action / recovery path
```

Use this for the existing issue or PR when authorized. Otherwise return it as a draft. Keep private Google Docs, team chat and local paths out of public artifacts.

## 9. Judge rehearsal and release freeze

Recheck [official judging](https://www.cosmohacks.com/judging.html) and [release](RELEASE.md). Confirm required materials separately. Use the same exact build for rehearsal and demonstration.

| Presenter | Show in a short rehearsal | Recovery |
|---|---|---|
| D | Prediction, reveal and keyboard replay | Reset to a verified synthetic exercise |
| C | What was observed and omitted | Show the approved fixture, no live accounts |
| B | One measurement and a losing case | Recount the prefix from visible IDs |
| A | One consequential judgment and a limitation | Explicitly identify any simulated edit |

Freeze optional work when there is insufficient time for another independent rehearsal. If the lab fails, use the verified offline exercise and state which capabilities are unavailable. A backup recording must correspond to the identified revision and be labeled as recorded.
