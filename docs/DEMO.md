# The first three

Open [the offline exercise](../demo/index.html) from a local checkout in Chrome. No installation, capture extension or web server is needed. GitHub's file viewer shows source. Run `node --test demo/engine.test.js tools/team-check.test.js` from the root.

## Reproduce the lesson

1. Only the proposition and the first three comments appear. Predict 9. Expect 6 of 12, an error of 3, and 6 of 10 among resolved comments.
2. Compare depth three before and after Replay. c04 moves into view. TVD changes from 50% to 25%. Restore the original and check that c02 returns to second place.
3. Move to depth 12. Both orders score zero. Find two unresolved comments and read the reasons. Their possible support range is conditional on the other labels, never a confidence interval.
4. Start over. The estimate must be blank. Ask the reader to explain which inference was unsafe. To test transfer, compare against a simple distribution table on a different, independently labelled case with equal time. Record failures and abstentions. This exercise supplies no evidence of learning gains.

## Producer and consumer boundaries

The data in app.js is synthetic and manually labelled. Keep the source record, evidence and uncertainty reason for inspection. The exercise does not classify text. For the labelled 0.1 input use a discussionId, target with id and text, and comments with a matching targetId and zero-based originalIndex. For README proposal-1, an upstream adapter must first subtract one from original_position and preserve the string ID. That importer is pending.

Replay.convert maps the four labels to the [numeric contract](CONTRACT.md). Replay.session projects the preview and accepts one integer prediction. This is a UI boundary. Anyone inspecting local source can read the fixture. Never ship private keys or evaluation holdouts with the app.

Replay.measure uses four queues and integer deficit comparisons. It traverses the sequence once after grouping, with O(N) time and memory for four categories. Both distance arrays start at depth one. Empty input yields empty arrays and null rates. The UI is scoped to the twelve-item case. The tests include a depth where the original order wins.

## Handoff and recovery

Use the [team check](TEAM_WORKFLOW.md) before review. Record base and tested SHA, browser width, expected and observed outcome, smallest failing input, affected consumer and retest owner. Pause integration if a label, ID, denominator or original text changes. Revert the affected feature commit on the integration branch and rerun the extension and demo tests. Do not rewrite shared history.
