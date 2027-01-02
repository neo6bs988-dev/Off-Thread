# Off-Thread | The first three

**Would you call this unanimous?**

Imagine the student council is considering a ban on smartphone use during lunch. You open a discussion and read three comments. How many of the twelve do you think support the ban?

## Try it before reading the answer

1. Download the repository and extract it, or use a local checkout. Keep the files in the demo folder together.
2. Open [demo/index.html](../demo/index.html) from disk in Chrome. The GitHub file viewer displays source code. No server, account, extension or model is required.
3. Read the proposal and the first three comments. Enter your own whole-number estimate from **0 to 12**. Count supporters across all twelve, including the three you have already read.
4. Select **Reveal the thread →**. Leave **Reading depth** at 3. Select **Replay order** and find the comment that entered the first three.
5. Move the slider to 8, then 12. Switch between orders at each depth. What changed, and what stayed the same?
6. Select **Start over** to give the next reader a clean preview.

The discussion is synthetic and hand-labeled. Your estimate stays on this device. There is no live vote or automated classification in this exercise.

<details>
<summary><strong>After predicting · Check your result</strong></summary>

### How close was your estimate?

| Judgment | Count | Meaning for this proposal |
|---|---:|---|
| Support | 6 | Favors the ban |
| Oppose | 3 | Opposes the ban |
| Neutral | 1 | Expresses no preference |
| Unresolved | 2 | The available wording leaves the stance unclear |

If you entered 9, your absolute error is 3 comments. Any other valid guess works. Take the absolute difference between your guess and 6.

The screen reports **50.0% overall** (6 of 12) and **60.0% among resolved comments** (6 of 10). The neutral comment remains in the resolved group. If all resolved judgments stay fixed, the two unresolved comments could bring support anywhere from 6 to 8 of 12, or 50.0% to 66.7%. These endpoints describe possible assignments of the two unknowns. They have no statistical confidence level.

At full depth, inspect c08 and c10. One has ambiguous tone. The other asks whether the courtyard is included. What additional context would you need before assigning either a stance?

</details>

<details>
<summary><strong>After replay · Follow one objection across both orders</strong></summary>

### Three comments, two impressions

| Position | Original order | Replay |
|---|---|---|
| 1 | c01 · Support | c01 · Support |
| 2 | c02 · Support | c04 · Oppose |
| 3 | c03 · Support | c02 · Support |

The comment that moves into view is c04.

> I oppose the ban because my family may need to reach me.

It was already fourth in the original discussion. Replay moves it to second. The wording stays intact. c03 moves to fifth. The two comments with identical wording, c01 and c02, retain separate identities.

**Try the tie at eight.** Both orders now contain exactly c01 through c08, arranged differently. They have the same category counts, so they receive the same distance. Ask whether seeing the objection earlier could still matter to a reader. The score at depth eight cannot answer that question.

| Reading depth | Original distance | Replay distance | What to notice |
|---:|---:|---:|---|
| 1 | 50.0% | 50.0% | Same first comment |
| 3 | 50.0% | 25.0% | An objection enters the visible prefix |
| 8 | 4.2% | 4.2% | Same eight IDs in a different order |
| 12 | 0.0% | 0.0% | Both orders contain the entire discussion |

The metric line compares both orders at once. The toggle changes the list you see. Moving the slider changes the depth used for both measurements. **Restore original order** keeps the current depth. **Start over** clears the estimate and returns to the initial three.

</details>

## Presenter guide · 2 minutes 30 seconds

Use the local exercise for the recording. The following is a rehearsal plan. Record a real interaction and explain the tools the team actually used. Keep this guide off the shared screen until after the prediction.

| Time | On screen | Suggested narration |
|---|---|---|
| 0:00–0:15 | Proposal and first comments | “Our student council is debating a phone ban at lunch. Would you call this unanimous?” |
| 0:15–0:35 | Pause for an estimate. Enter 9 for a reproducible recording. | “I have seen three comments. I will guess that nine of the twelve support the ban.” |
| 0:35–0:55 | Reveal, point to the counts and both percentages | “Six support it. That is half the thread. Two comments are unclear, which is why the resolved share is higher.” |
| 0:55–1:20 | Replay at depth 3. Point to c04. | “This family-contact concern was fourth. Moving it into the first three changes what I encounter. Nobody changed their mind.” |
| 1:20–1:45 | Move to 8 and switch orders | “Now the two lists contain the same eight comments. The scores tie even though the reading experience can differ.” |
| 1:45–2:05 | Move to 12 and inspect the unresolved comments | “Both scores reach zero. We have seen every comment in this example. We still cannot infer what the entire school thinks.” |
| 2:05–2:20 | Briefly show the engine or a verified test | Explain the deterministic rule, manual labels, actual AI assistance and one check the team performed. |
| 2:20–2:30 | Start over | “Before reporting a consensus, which comments would you look for next?” |

For a live visitor, let them choose their own estimate. Adjust the narration to their actual result. A correct guess is an opportunity to ask how much evidence supported it.

## How the measurement works

The exercise compares the category shares in the visible comments with their shares in all twelve. **Total variation distance (TVD)** is half the sum of the absolute differences across support, oppose, neutral and unresolved. Smaller values mean that the visible mix is closer to the full mix.

At depth three, the original prefix contains only support. The full thread contains half support. The replay prefix contains two supporters and one opponent. The exact arithmetic is:

| Category | Full share | Original share | Replay share |
|---|---:|---:|---:|
| Support | 6/12 | 3/3 | 2/3 |
| Oppose | 3/12 | 0/3 | 1/3 |
| Neutral | 1/12 | 0/3 | 0/3 |
| Unresolved | 2/12 | 0/3 | 0/3 |

- Original TVD = (6 + 3 + 1 + 2) / 24 = **50%**.
- Replay TVD = (2 + 1 + 1 + 2) / 24 = **25%**.
- The difference is **25 percentage points** at this depth.

TVD compares composition. It does not measure truth, persuasive force, fairness, or the probability of misleading someone. The result depends on the chosen labels and the observed set. Another discussion can favor the original order. See the [engine tests](../demo/engine.test.js) for an adverse case.

### Why c04 moves

At each next position, the engine checks which available category is furthest behind its proportional share. It takes the earliest unused comment from that category. At position two, after one supporter, the integer deficits for support, oppose, neutral and unresolved are 0, 6, 2 and 4. Opposition has the largest deficit, so c04 is selected. At position three, support and unresolved tie. The fixed priority selects support and c02 follows.

This rule preserves the order within each category and keeps every comment. It uses the full labeled discussion to construct a comparison. It cannot predict unseen comments from the first three.

## Reproduce and troubleshoot

From the repository root, run the focused engine test with Node 24.

```sh
node --test demo/engine.test.js
```

| Symptom | Check first |
|---|---|
| The browser shows source code | Open the extracted local HTML file instead of the GitHub viewer. |
| The proposal or comments are missing | Keep index.html, app.js, engine.js and style.css together from one revision. Check the first browser console error. |
| Reveal does not proceed | Enter an integer from 0 through 12. A blank, decimal or out-of-range guess is invalid. |
| The list changes but both numbers remain visible | Expected. Both distances are displayed simultaneously for the same depth. |
| c04 is absent in replay | Confirm depth 3, the Replay heading and the original fixture. Verify IDs before editing text or labels. |
| Both distances are zero | Check depth 12. Move back to 3 for the comparison. |
| A previous result appears at reset | Stop the demonstration. Reload a verified local copy and record the exact sequence that caused the stale state. |

### Presenter preflight

- Start from a fresh page. Check the preview for accidental answers, including accessible names.
- Use Tab to reach the estimate. Submit a valid number. Verify focus moves to the score. Use arrow keys on the slider.
- Check 3, 8 and 12 on desktop and a narrow viewport. Restore the original order, start over and confirm a blank estimate.
- Record the tested SHA, browser, viewport and actual result. A passing engine test alone cannot verify the interface.

## For contributors

[app.js](../demo/app.js) owns the synthetic batch and presentation. [engine.js](../demo/engine.js) converts the labeled 0.1 batch, computes the two distance series and creates a single-use prediction session. Source indices begin at zero. The first element of a distance series corresponds to reading depth one.

A source adapter using the [proposed interchange format](../README.md#proposed-interchange-contract) must map one-based positions to zero-based indices while preserving string IDs. The offline page exposes no capture importer. Local source is inspectable, so keep private evaluation labels and secrets outside the demo.

The current controls change depth and order. Editing a stance, testing a reversal or inferring topics requires separately verified functionality. Never promise a control that the recorded build does not expose.

For a handoff, include the smallest failing interaction, expected and actual behavior, affected consumer and retest owner. Consult [integration](FIRST_INTEGRATION.md), [testing](TESTING.md), [team workflow](TEAM_WORKFLOW.md) and [release](RELEASE.md).

To test whether students learn from the exercise, use another independently labeled thread and compare with an equal-time distribution-table condition. Record errors and abstentions. This walkthrough alone cannot establish a learning effect.

## Integrated lab extension · synthetic uncertainty

Run `node demo/lab/server.js` with Node 24. Open the printed loopback URL.
After predicting both shares, open the order comparison. Below the one-edit
experiment, switch between 80/10/10 and 60/20/20. The first weight retains
each original resolved label. Split the rest equally between the other two.
Unresolved stays fixed. Both prefixes remain frozen at three. The selector
starts from the baseline, independent of the reversible manual edit and the
80/10/10 review suggestion. It never changes the annotation.

For lunch, one possible edit reverses the conclusion. Across independent
synthetic draws, alternative wins about 63.4% at 80% retention and 39.6%
at 60%. These conditional masses are not measured confidence or user effects.
The park control deliberately reverses order. Shared errors, selection bias
and calibration require independent evidence before real use.

Run `node core/analysis/uncertainty.test.js --time` for exhaustive checks and
local timing. For n up to 12, merge equal integer exposure residuals after
each draw. With S peak states, expected time is O(3 n S) and working memory
O(S+n) using two maps. Streaming enumeration costs O(n 3^r) time for r
resolved rows and O(n) working memory. Compare on the same fixture only.

## Assumption check · after reveal

Keep the label probabilities and orders fixed. Switch from independent draws
to one shared draw among resolved topic members or all resolved rows. The
original class occupies the first probability interval, followed by remaining
classes in support, opposition, neutral order. Conditional on the shared
uniform interval, grouped labels are fixed. Integrate the existing exact
engine over those intervals. This coupling preserves each marginal but
depends on interval order. It is a stress example, not a learned error law.

Compare the signs of mean gain across these three scenarios at one retention
setting (absolute tolerance 1e-10). Abstain on mixed signs. Agreement is
local to these assumptions. The collapsed binary example holds support
probabilities at .8, .6, .6 and changes dependence alone. At depth one, gain
equals the difference in match indicators with the third comment divided by
three. Sharing the last two draws changes its expectation from -.04/3 to .44/3.

Run `node --test core/analysis/dependence.test.js`. For timing in fresh
processes use `node benchmarks/ranking/dependence.js 12 exact` and replace
exact with sample at sizes 12, 25, 50, 100, 300. The latter is an offline
diagnostic only. It uses xorshift32 seed 1501 and 8192 draws. Time scales
with draws times rows, working space with rows. Peak RSS includes Node.
The six-output 95% Hoeffding reference assumes independent random trials.
Half-width is sqrt(log(240)/(2 draws)) for unit-range outputs, twice that
for gain. It does not cover model misspecification or certify a fixed seed.
Synthetic readiness uses the reverse control and excludes abstentions from
the shared group. Its sampled reports compare only independent and tagged
draws. Never infer a worst case or real accuracy from these scenarios.
