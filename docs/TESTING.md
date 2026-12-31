# Off-Thread | Testing and verification

**Decision.** Which claim can this exact revision support? Start with the smallest check that could disprove it. Expand to adjacent consumers when a shared boundary changes. Keep the complete verification workflow intact.

[Agent rules](../AGENTS.md) · [Contract](CONTRACT.md) · [Integration](FIRST_INTEGRATION.md) · [ML evaluation](ML_EVALUATION.md) · [Release](RELEASE.md)

## 1. Select the check before editing

Record the branch, HEAD, base, dirty paths, task owner and expected behavior. For a regression, capture the smallest failing example and expected result independently of the implementation. For an experiment freeze the comparator, metric, split and stopping rule. Run from the repository root. Match CI with Node 24 and Python 3.12.

| Changed surface | Local first pass | Widen when |
|---|---|---|
| Markdown or task templates | Inspect raw diff, check whitespace, run integrity | Changed commands, paths, numeric claims or snippets require focused reproduction |
| Replay input, labels or session | Engine tests and one consumer walkthrough | Conversion, order, denominators or shared results change |
| Ranking | Engine tests, Python reference and parity check | Search objective, category order or tie policy changes |
| Presentation | Relevant engine tests and browser steps in section 5 | Shared state, routing, focus or layout changes |
| Extension | Its two test files and relevant capture-context tests | A shared schema, permission, worker or export path changes |
| Team coordination | Team-check tests and a disposable ownership scenario | Branch-base or path handling changes |
| Model, prompt or review policy | Frozen public examples and adverse cases | A promotion claim requires the full approved evaluation protocol |
| CI or release candidate | Inspect workflow diff and run affected commands | Require complete CI on the actual integration revision |

Keep command, exit status, failed test names and a short decisive excerpt. Preserve large logs locally. Repeat an unchanged expensive run only to investigate nondeterminism, a changed environment or a new release revision.

## 2. Repository integrity

```sh
git status --short --branch
git rev-parse HEAD
git diff --check
git diff --cached --check
git ls-files -- docs/ML_EVALUATION.md
node tools/integrity.js
```

The file listing must actually contain the path. An empty listing can exit successfully. The [integrity checker](../tools/integrity.js) reads tracked filenames from the index and file contents from the working tree. Check untracked files explicitly. A new untracked target will not satisfy an internal link. In an authorized change, stage exactly the intended new file or verify on a clean checkout containing the commit. Do not stage unrelated work.

The checker covers required paths, JSON parsing, declared extension resources, issue metadata, simple local links, heading anchors and triple-backtick fences. In GitHub Actions it also checks prior test paths using the parent revision. Local success alone does not establish that parent check.

Review rendered tables, collapsible sections, equations and diagrams separately. A tab-delimited table, accidental attachment link or missing code fence pair may escape simple syntax checks. Paste raw Markdown into the editor. Never use rendered HTML as the source.

### If a verification workflow fails

1. Open the failing job for the exact SHA. Identify the first failed step and all skipped steps.
2. For a missing target, inspect path case, tracked status, branch availability and relative path from the referring document.
3. Restore the intended file from a reviewed source or correct the reference. Keep the assertion. Do not introduce an empty placeholder.
4. Repeat the smallest failing check. Then require the previously skipped stages on the corrected candidate. A run on the earlier SHA cannot certify the fix.

## 3. Local commands by surface

Choose the relevant lines. The final block describes the full workflow.

```sh
node --test demo/engine.test.js
node --test tools/team-check.test.js
node --test tests/capture-context.test.js
node --test instagram-capture-demo/tests/extractor-utils.test.js instagram-capture-demo/tests/schema.test.js
node --test reddit-capture-demo/tests/extractor-utils.test.js reddit-capture-demo/tests/schema.test.js
node --test youtube-capture-demo/tests/extractor-utils.test.js youtube-capture-demo/tests/schema.test.js
```

Use all three extension pairs when a shared assumption changes. Load the affected unpacked extension in an isolated browser profile with authorized test content. Inspect selection, cancellation, incomplete loading, local persistence, viewer rendering, sanitized export and deletion. Check downloaded copies separately. Helper tests cannot establish browser permission behavior.

The [workflow](../.github/workflows/ci.yml) checks pull requests across bases and pushes to main. The job is **Off-Thread verification**. Record the tested revision, event and base SHA. For stacked branches, repeat after the parent changes.

```sh
node tools/integrity.js
node --test
python -B benchmarks/ranking/benchmark.py
python -B benchmarks/ranking/compare.py
```

When a test is present only on a draft branch, inspect that branch before running it. Missing candidate files on main mean the candidate is unavailable there. Never claim that a nonexistent suite passed.

## 4. Numerical oracles

Use category order support, oppose, neutral, unresolved. Compute from immutable labels and ID sequences. At depth k, sum the absolute values of N times each prefix count minus k times its full count. Divide by 2Nk. Reject k outside 1 through N. Empty input has no depth.

| Case | Required observation |
|---|---|
| Lunch totals (6,3,1,2) | Overall support 1/2, resolved support 3/5, conditional range [1/2,2/3] |
| Guess 9 at N=12 | Absolute count error 3 |
| Depth three | Original 1/2, alternative 1/4, gain +1/4 |
| Full depth | Both distances exactly zero for every valid permutation |
| Empty | No prediction or division, null ratios and empty series |
| Only unresolved | Zero support overall, undefined resolved share, bounds [0,1] |
| Duplicate ID | Reject before aggregation |
| Identical text with distinct IDs | Retain both observations |
| Equal category deficits | Stable priority support, oppose, neutral, unresolved |
| Original wins | At totals (1,1,3,3) and k=5, (1,0,2,2) has TVD 1/8 and (1,1,2,1) has TVD 7/40 |

Add property checks as the touched surface requires. Renaming IDs bijectively preserves distances. Permuting within a stance preserves category series while changing the expected ID order. Repeating a run cannot mutate input. Permuting labels across categories can change tie outcomes. Use exact integer counts and IDs, never rounded percentages, for assertions.

### Reference benchmark

[Python reference](../benchmarks/ranking/benchmark.py) · [Cross-language check](../benchmarks/ranking/compare.py) · [Project results](../README.md#reproduce)

At N=12, 455 category compositions times 11 nonterminal depths give 5,005 comparisons. The fixed reference reports 4,939 greedy and 4,969 path-DP matches to the depth-specific lower bound. DP improves 30 depths and worsens zero for these settings. This observation gives no guarantee for other sizes or objectives. The independently best prefix at each depth need not form one feasible path.

The parity script compares replay IDs, tie behavior and distances with absolute tolerance 1e-12 and requires zero at the endpoint. Its 55,440 figure is the combinatorial order count for (6,3,1,2). Printing that count does not run 55,440 browser sessions. These checks measure ranking on supplied categories. Do not infer model accuracy, general fairness or student benefit.

If parity fails, retain the first composition and depth, expected and actual ID, deficit vector, tie order and unrounded values. Check indexing, category encoding, integer arithmetic and queue stability before editing the reference.

## 5. Browser verification

Run [the integration walkthrough](FIRST_INTEGRATION.md) from a clean session. Record browser version, viewport, zoom and input device. Include keyboard-only desktop and a narrow mobile viewport. Inspect actual accessible names as well as visible text.

- Before reveal, inspect target, eligible count and first three texts. Check title attributes, screen-reader output, meters, hidden results and focus order for answer leakage.
- Try blank, fractional, negative and above-total guesses. Recover with 9. Confirm a single accepted submission and focus on the result.
- Use arrow keys to change depth. Check both orderings at identical k, full-depth convergence, restore, reset and reload.
- Verify contrast without color alone, text wrapping, operable controls and absence of clipped numbers. Check repeated reset and rapid toggles.
- If case switching exists, delay the earlier response and confirm it cannot replace the active case. If simulation exists, discard the edit and compare every baseline value.

A hidden client fixture is inspectable. This test concerns inadvertent disclosure in the experience. It is unsuitable as a blinded experimental protocol.

## 6. Research and candidate checks

On a tree containing the relevant modules, verify paths before selecting commands.

```sh
node --test core/bridge/snapshot.test.js
node --test core/analysis/stability.test.js
node --test demo/lab/server.test.js
node --test core/analysis/downstream.test.js
```

For stability, directly enumerate distinct permitted edits on tiny inputs and recount both distances. Check a tie, an already worse result, budget zero, an unreachable reversal and an actual returning witness. For a supplied prediction evaluator, test malformed probabilities, missing rows, revision mismatch, group overlap and a harmful review. Follow [ML evaluation](ML_EVALUATION.md) for train/dev separation, OOD, calibration, subgroup uncertainty and promotion.

For any external inference proposal, test unavailable service, invalid structured output, fabricated quote and instructions embedded in user content. Preserve the verified deterministic result. No real credential or private capture is required for these cases.

## 7. Result record

```text
Change / owner / independent reviewer
Branch / base SHA / tested SHA / dirty paths
OS / Node / Python / browser / viewport
Fixture ID / versions / seed / expected result fixed before run
Command or interaction / actual result / exit status
PASS | FAIL | BLOCKED | NOT_TESTED | PARTIAL
Evidence location / skipped coverage / first failing boundary
Decision / residual risk / rollback / next owner
```

PASS requires an observed result meeting the stated criterion. A missing dependency is BLOCKED. A skipped stage is NOT_TESTED. PARTIAL never satisfies a required gate. Keep sensitive traces out of public records. A repeated defect should leave a focused regression case at its earliest observable boundary.

## Local verification after integration

Run `node tools/verify.js --full` from a clean checkout with Node 24, Git and Python 3.12. The JSON report identifies HEAD, not uncommitted edits. Check `git status --short` separately. The runner executes the existing commands with two-minute timeouts, fails on skipped Node cases and stops at the first failed step. Reproduce with the reported command. Use `node tools/verify.js --quick` for integrity and replay checks only. A successful quick run is PARTIAL. Neither command replaces browser or remote checks.

Before accepting CI evidence after retargeting, compare the actual checkout commit and its tree with the intended merge. Confirm capture-context test discovery. A green run can still refer to the old base.

Run `node benchmarks/ranking/performance.js` outside CI. Each size cycles through four labels with synthetic Korean text. The runner warms each operation ten times, then times fifty calls. It reports median and nearest-rank p95 in milliseconds. Conversion includes label validation. Measurement includes ID validation, aggregation, distribution, ranking and both TVD series. The total is independently timed, excluding fixture creation, browser rendering and startup. Do not sum the separate medians or infer speedups from one machine.

The ordered-input regression independently recounts every prefix of all sequences through length five and bounded longer fixtures. Preserve a failing sequence and depth before investigating a mismatch. Keep the Python comparison as a separate reference.
