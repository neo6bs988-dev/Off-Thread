# Verification guide

Record the commit, OS, Node or Python version, command and result. Use PASS, FAIL, BLOCKED or NOT_TESTED. A skipped check cannot count as a pass.

## Extension tests

From the repository root with a Node.js runtime that supports node:test, run the command for each affected extension. Run all three for changes shared across platforms.

```sh
node --test instagram-capture-demo/tests/extractor-utils.test.js instagram-capture-demo/tests/schema.test.js
node --test reddit-capture-demo/tests/extractor-utils.test.js reddit-capture-demo/tests/schema.test.js
node --test youtube-capture-demo/tests/extractor-utils.test.js youtube-capture-demo/tests/schema.test.js
```

These commands cover helpers and schema behavior. For extension changes, load the relevant directory as an unpacked extension in a separate Chrome profile. With authorized test content, check selection, capture, local persistence, viewer and sanitized export. Check cancellation and incomplete capture. Record actual browser observations separately.

## Ranking experiment

Run `python -B benchmarks/ranking/benchmark.py` and `python -B benchmarks/ranking/compare.py` from the root with Python 3.10+ and Node 24. The first script preserves the [README calculation](../README.md#reproduce) and additionally exposes its category choices. Keep the two definitions synchronized. The second batches all compositions into one Node invocation. It checks each ID, tie break and nonterminal TVD (absolute tolerance 1e-12) and requires zero at full depth. At the documented settings, expect 5,005 comparisons, 4,939 greedy matches 4,969 DP matches and zero depths where DP is worse. Treat disagreement as a diagnosis task. This experiment does not test classification or learning.

## Proposed acceptance examples for the analysis app

Use the category order support, oppose, neutral, unresolved.

- Counts (6, 3, 1, 2) give support of 6/12 overall and 6/10 among classifiable comments. The unresolved range is 6/12 to 8/12.
- Three supporting comments yield 50% TVD. Two supporting and one opposing yield 25%. At full depth TVD is zero.
- With totals (1, 1, 3, 3), a prefix (1, 0, 2, 2) beats (1, 1, 2, 1) at depth five. Keep original-order wins visible.
- Check empty input, unresolved-only input, duplicate IDs, missing parents, repeated text, original order restoration and deterministic ties.
- Check prediction before reveal, reset, keyboard controls and mobile layout in a real browser when the app is available.

For documentation-only changes, check paths, links, template metadata and diff whitespace. Record which checks were actually run.

## Continuous verification

Run `node tools/integrity.js`, `node --test` and both ranking commands above. The workflow checks PRs against every base and pushes to main. The single check is named **Off-Thread verification**. Review the tested merge revision after each base change. Earlier PRs do not inherit a workflow on a descendant branch.

Integrity checks cover tracked paths, local Markdown links with simple heading anchors, triple-backtick fences, template field presence, JSON and declared extension entry points. They do not render Markdown or parse arbitrary YAML. The capture worker tests run when present and are required alongside the capture guard. Inspect the combined revision with PR #3 before release. Ownership tests use temporary Git fixtures. No authoritative team registry is configured.

For a demo change, open demo/index.html at desktop and mobile widths. Tab into the estimate, reject blank, fractional and out-of-range values, submit 9 and confirm focus moves to the result. Check that another submission is unavailable. Use the arrow keys at the depth control. Replay, restore, reset and reload. Check focus, clipping and the accessibility tree for premature answers. Record the browser and any untested steps.

## Local verification after integration

Run `node tools/verify.js --full` from a clean checkout with Node 24, Git and Python 3.12. The JSON report identifies HEAD, not uncommitted edits. Check `git status --short` separately. The runner executes the existing commands with two-minute timeouts, fails on skipped Node cases and stops at the first failed step. Reproduce with the reported command. Use `node tools/verify.js --quick` for integrity and replay checks only. A successful quick run is PARTIAL. Neither command replaces browser or remote checks.

Before accepting CI evidence after retargeting, compare the actual checkout commit and its tree with the intended merge. Confirm capture-context test discovery. A green run can still refer to the old base.

Run `node benchmarks/ranking/performance.js` outside CI. Each size cycles through four labels with synthetic Korean text. The runner warms each operation ten times, then times fifty calls. It reports median and nearest-rank p95 in milliseconds. Conversion includes label validation. Measurement includes ID validation, aggregation, distribution, ranking and both TVD series. The total is independently timed, excluding fixture creation, browser rendering and startup. Do not sum the separate medians or infer speedups from one machine.

The ordered-input regression independently recounts every prefix of all sequences through length five and bounded longer fixtures. Preserve a failing sequence and depth before investigating a mismatch. Keep the Python comparison as a separate reference.
