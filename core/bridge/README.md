# Topic and stance on the same observed rows

Based on #6. Run node --test core/bridge/snapshot.test.js from the repository root.
Use snapshot(doc,target,labels) after normalization and evidence validation.
Keep view.rows local to the analyst. Hand a topic producer the ordered rows and
view.revision together. Bind its result to that revision when created. Do not
retrofit a current revision onto stale results.

Call view.exercise({revision,version,prompt,ids}) for one nonempty topic.
Use reviewed plain-text prompts without answers and an opaque method version.
Pass only session.preview to the learner. After one guess in percent (0–100),
session.predict returns topic first-three and full counts, fractional share,
guess and absolute error, plus stance counts, original and greedy TVD at 3,
labels and frozen permutation. Never show the latter before reveal.
The binding identifies observation, target, annotation content, root order,
topic membership, prompt and method version. Retain the guess with its binding.
Digests are local consistency references, not proof of authorship. Do not publish
raw rows, digests or user guesses. Treat prompts and comments as text only.

Scope is 4–300 top-level rows, preserving gaps in 1-based observed positions.
Reddit requires verified post parent and no positive depth. Report exclusions.
All source rows including replies must have valid annotations. Unavailable
rows reject the whole snapshot. No label inferred from a topic. Keep unresolved
stance in denominators. Topic tags can overlap across exercises. Never sum
them into a distribution without an explicit partition.

## Combined reproduction

On a local tree containing #6, #10, #12, #14, #16, #18, #19 and this patch,
with existing Python, NumPy, scikit-learn and threadpoolctl, run
node core/bridge/combined.js. This opt-in check needs those separate PRs.
It uses synthetic vectors in the report encoder slot and never calls E5 or an LLM.
The report wrapper echoes the input revision. reportIds verifies every row
before resolving offsets. Keep model metadata outside the learner projection.

- #10 reciprocal graph singleton nulls need separate identities before #14.
  Shared nulls would manufacture agreement. Repeated thresholds use the same
  vectors and are not independent evidence.
- #12 and #14 supply logical IDs. #16 members are zero-based sorted root
  offsets. #18 stats requires observed positions. The reply gap fixture
  gives 4/6 matches with naive offset reuse and 6/6 after mapping.
- #16 selects one cluster at six valid rows. #12 finds two plus a singleton.
  These outputs should remain distinct. #18 interleaving and stance greedy
  are different orders. Only the latter feeds #19 here.

Synthetic bus topic 0/3 then 2/6. Support 3/6. Stance TVD 1/2 vs 1/3.
One change can tie or reverse the gain. No accuracy or speed inference.
Bridge adds linear work in rows and validated content size, excluding upstream
clustering. No changes to shared schemas or UI.
