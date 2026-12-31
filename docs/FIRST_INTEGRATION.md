[FIRST_INTEGRATION.md](https://github.com/user-attachments/files/37048760/FIRST_INTEGRATION.md)
# Off-Thread | First integration and development restart

**Success condition.** A student predicts the support count from three comments, checks the full captured distribution, follows one objection across two orders and restores the original discussion. A teammate can reproduce the result from a clean checkout without credentials or an external model.

[Contract](CONTRACT.md) · [Verification](TESTING.md) · [Team workflow](TEAM_WORKFLOW.md) · [Architecture](ARCHITECTURE.md) · [Release](RELEASE.md)

## 1. Start from existing work

The [offline controller](../demo/app.js), [engine](../demo/engine.js) and [engine tests](../demo/engine.test.js) already contain the lunch exercise. Reuse those surfaces. Do not create a second demo, fixture framework, ranker or classifier to satisfy this milestone.

| Reviewed surface | Work to verify | Boundary |
|---|---|---|
| [main at 40d07f9](https://github.com/neo6bs988-dev/Off-Thread/tree/40d07f9c0a455d1a47f597ccdcf98a098b9bf279) | Browser prediction and deterministic replay | Synthetic manual labels, integer support count |
| [PR 23](https://github.com/neo6bs988-dev/Off-Thread/pull/23) | Integration branch, snapshot, local lab, sensitivity and stability | Candidate with its own population and prediction units |
| [PR 24](https://github.com/neo6bs988-dev/Off-Thread/pull/24) | Case selection and explicit comparison mode | Child of the reviewed integration branch |
| [PR 25](https://github.com/neo6bs988-dev/Off-Thread/pull/25) | Offline evaluation of supplied predictions | Separate child, no trained classifier implied |

These are review references. Refresh heads, bases, ownership and checks before editing. The two children were siblings at review time. One child passing does not demonstrate that both work together. Inspect the actual aggregate diff before selecting commits. Check for inherited work already present on the integration branch.

### Restart gate

1. Inspect applicable instructions, current ownership and working tree. Identify a single observable outcome and a named reviewer.
2. Resolve missing tracked dependencies and broken links in the documentation change. Keep CI assertions unchanged. Establish which code checks have actually run.
3. Run the smallest relevant baseline. If the engine fails, isolate it before extending the UI. If only the browser behavior fails, keep the engine unchanged unless a failing engine example justifies editing it.
4. Use a separate task branch for the next product change. Never treat a draft PR as authorization to push, merge or publish.
5. If repository state differs from these references, follow the live contract and tests and record the difference.

A documentation-only failure permits isolated investigation. Require passing verification on the corrected base before merging dependent work. The release gate is stricter than the development gate.

## 2. Agree on the handoff

A through D are responsibilities for this exercise. Map them to current owners in the active task record. No assignment here supersedes a teammate's existing claim.

| Role | Provides | Consumer proves |
|---|---|---|
| A · integration | Target, manual label revision, session boundary and evidence record | D can show a preview without answer fields |
| B · measurement | Deterministic permutation, counts, prefix series and adverse example | A independently recounts the selected prefix |
| C · inputs | Synthetic fixture identity, eligible order, context and permitted use | B reconciles IDs, population and exclusions |
| D · experience | Predict, reveal, compare, restore and reset | C completes the journey by keyboard and on a narrow display |

Use one writer per shared file. A reviewer verifies the actual consumed object or interaction. A planning document or copied success message does not establish interoperability.

## 3. Canonical public example

Target ID **lunch**. Proposition **Ban smartphone use during lunch**. Discussion **lunch-01**. This public regression fixture can be used for debugging. Exclude it from claims about unseen data.

| IDs in source order | Judgment | Why retain these cases |
|---|---|---|
| c01, c02 | Support | Identical wording and distinct IDs |
| c03 | Support | Completes the apparently unanimous preview |
| c04 | Oppose | Family contact is the first visible objection after replay |
| c05 | Neutral | Explicit lack of preference |
| c06 | Support | Within-class stability |
| c07 | Oppose | Second objection |
| c08 | Unresolved | Ambiguous tone |
| c09 | Oppose | Third objection |
| c10 | Unresolved | Question without clear position |
| c11, c12 | Support | End-of-list preservation |

The original c04 sentence is “I oppose the ban because my family may need to reach me.” Preserve its ID, wording and target. In the alternative order it moves from fourth to second. Source positions in this paragraph are one-based. Array offsets start at zero.

Expected greedy order in display IDs:

```text
c01 c04 c02 c08 c03 c07 c05 c06 c11 c10 c09 c12
```

The first two supporters remain in source order. The original c03 moves to fifth and remains available. At k=3 the category deficits after selecting one supporter and one opponent are 6, −3, 3 and 6. Support wins the tie with unresolved. This is a useful explanation for why the third displayed item is c02.

### Independent acceptance sheet

| Check | Expected |
|---|---|
| Preview | Target, N=12, c01–c03 with text and no answer labels |
| Submit integer 9 | Six supporters and absolute error three |
| Distribution | Six support, three oppose, one neutral and two unresolved |
| Overall and resolved | 50% of 12 and 60% of 10 |
| Conditional range | 50% to approximately 66.7% of 12 |
| Depth three | Original 50% TVD and replay 25% TVD |
| Gain | Original minus replay equals +25 percentage points |
| Depth twelve | Both TVDs exactly zero |
| Restore | All original IDs and texts in source order |
| Reset | Fresh guess, original preview and no revealed answer |

The conditional range holds resolved judgments fixed. It is not a statistical confidence interval. TVD describes exposure to categories in this sample. Do not call it the probability that a student has been misled.

## 4. Run the baseline

```sh
git status --short --branch
git rev-parse HEAD
node --test demo/engine.test.js
```

Open [demo/index.html](../demo/index.html) locally in a fresh browser session. No server or model is needed for this route. Complete the [browser checklist](TESTING.md#5-browser-verification).

1. Ask the student to predict the number supporting the proposition among all twelve. Avoid showing the answer in the surrounding page.
2. Try an invalid value, then submit 9. Check focus, bars and labels. The resolved percentage must name its denominator.
3. Compare the two orders at three. Point to c04 and describe what moved. Verify the full count did not change.
4. Move to full depth, restore and move back to three. Reset twice. Repeat by keyboard.
5. Have the reviewer explain what the sample can establish and why platform-wide agreement remains unknown.

Separate any observed failure from a desirable enhancement. If the baseline succeeds, retain the test evidence and move to the first unresolved product question.

## 5. Candidate integration only

When the selected revision contains the lab, inspect the actual route definitions and run:

```sh
node --test core/bridge/snapshot.test.js demo/lab/server.test.js
node demo/lab/server.js
```

Open the loopback address printed by the reviewed server. The reviewed default is 127.0.0.1 on port 4173. Stop the local process after inspection. Never expose this test service publicly.

- Validate all observations and annotation bindings before projecting roots. Keep an ID map for omitted replies and preserve the source revision.
- Bind topic membership and stance to the same selected population. Topic presence does not imply support.
- In the lab, submit integer percentages for topic and support. In the offline exercise, submit an integer count. Never infer units from a number's magnitude.
- Check the support guess against the independently calculated population share. The returned guess cannot serve as the observed answer.
- For multiple cases, verify ID and comparison policy on preview and reveal. A reversed comparison must be visibly identified. Reject or ignore a stale response after a case change.
- Keep the downstream evaluator outside preview and prediction. Verify supplied predictions against separate reference labels only after the review queue is fixed.

If paths are absent, mark this lane unavailable on the selected revision. The offline exercise can still be evaluated independently.

## 6. Next technical milestone · let the student challenge one label

**Proposed product change.** Expose an already computed fixed-order stability witness after reveal, if the selected branch has the necessary implementation. Start by locating existing UI and tests. If the interaction already exists, verify and fix its first failing boundary. Do not duplicate the algorithm.

Freeze both displayed orders and k=3. On the public lunch example, simulate c01 changing from support to oppose. Recount the full distribution and both prefixes. Keep the original judgment intact.

| State | Full counts | Original prefix | Replay prefix | Original TVD | Replay TVD | Gain |
|---|---|---|---|---:|---:|---:|
| Baseline | 6/3/1/2 | 3/0/0/0 | 2/1/0/0 | 1/2 | 1/4 | +1/4 |
| Hypothetical | 5/4/1/2 | 2/1/0/0 | 1/2/0/0 | 1/4 | 1/3 | −1/12 |

The witness shows a possible reversal. It supplies no evidence that the real label was wrong. A proposed interaction should display “What if this label changed?”, identify the exact row and offer discard. A recomputed ranking answers a different question and belongs in a separate mode.

**Acceptance conditions**

- No hint of the witness before prediction. After reveal, show source text, simulated change, depth, order policy and signed effect.
- Reconstruct the result independently from fixed ID lists. Reject duplicate edits, unknown IDs and stale revision bindings.
- If no reversal is found, state the searched budget and policy. A tie is distinct from a reversal.
- Discarding restores the original labels, totals, distances and order. A case change must drop the simulation.
- Include a second case where the original order wins or the result ties. Do not hardcode a favorable story.
- If no appropriate module exists on the authorized base, identify the smallest missing dependency and keep the existing exercise runnable.

## 7. Close the integration

Record the base and tested SHA, branch dependencies, exact checks, actual browser observations, mismatches, reviewer and rollback. Report each lane separately as PASS, FAIL, BLOCKED, PARTIAL or NOT_TESTED.

For a unit mismatch inspect the adapter first. For a count mismatch inspect the eligible ID set. For a rank mismatch inspect tie order and indexing. For a stale result inspect session identity. For a false research claim inspect the comparison and holdout. Fix the earliest failing boundary and preserve the smallest regression case.

The milestone ends when a second person can reproduce the named flow. New data sources, model training, dashboards and additional agent infrastructure are independent decisions.
