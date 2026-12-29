# Proposed contract · ot-demo-1

Scope: a single synthetic, already labelled discussion. This is a first integration fixture, not a shipped platform export format. Review changes with the producer and consumer before adoption.

## Input

```json
{
  "version": "ot-demo-1",
  "target": "Ban smartphone use during lunch",
  "items": [
    {"id": "sample-1", "text": "I support this.", "stance": 1},
    {"id": "sample-2", "text": "I support this.", "stance": 1},
    {"id": "sample-3", "text": "I need more context.", "stance": null}
  ]
}
```

The example illustrates shape only. The [acceptance fixture](FIRST_INTEGRATION.md) has 12 items. Preserve array order, distinct nonempty string IDs and original text. Reject duplicate IDs. Repeated text with different IDs is valid.

C maps source keys to stable IDs scoped to a discussion. Preserve original position, parent links, provenance and missing context in the source record. Keep that record separate from this minimal teaching fixture. Do not assume every platform supplies the same ID field.

C groups [proposal-1 records](../README.md#proposed-interchange-contract) by discussion. For this exercise require one complete synthetic fixture, one target and one label version. Order by unique consecutive original_position values starting at 1. Copy comment_id verbatim to id (including leading zeros) and text unchanged. Retain the source record keyed by discussion_id and comment_id, including evidence_span and parent_id. A converts label to stance once when building ot-demo-1. B and D must not reinterpret them.

| Meaning | Input label | Demo value |
| --- | --- | --- |
| Supports target | support | 1 |
| Opposes target | oppose | -1 |
| Explicitly neutral | neutral | 0 |
| Insufficient evidence | unresolved | null |

Reject missing fields, booleans and unknown labels. Never use a truthiness check for stance. A missing model result is a processing state until explicitly adjudicated. A new target requires a fresh label set.

## Output

B returns these fields. A combines them with unchanged version, target and items for the post-reveal view.

| Field | Invariant |
| --- | --- |
| greedyIds | Each original ID exactly once, stable within category |
| supportAll | Support count divided by all items |
| supportResolved | Support count divided by non-null items, null when undefined |
| originalTvd, greedyTvd | N ratios in [0,1]. Index 0 is depth 1. Last value is zero. |

Empty input yields an explicit empty state. Use ratios internally and convert to percentages only for display. Do not round before comparing. For each position k, select the available category maximizing k times its total count minus N times its already displayed count. Break ties in order 1, -1, 0, null. TVD includes all four categories. See [measurement](../README.md#how-it-works).

D receives only the target, total count and first min(3, N) IDs and texts before prediction. A exposes the full view after submission. Reset when the discussion changes. This is a display rule, not a security boundary.

Reject unsupported versions, blank targets, non-string text and stance values outside the table. Report the field and item index without echoing text. Reject the batch before scoring. For N = 0, skip prediction and ranking. Otherwise accept only integer predictions from 0 through N.

At depth k in 1 through N, compute TVD as half the sum over categories of the absolute difference between prefix share and full share. Compare both orders at the same k. Report ties. Restore from the original array without sorting IDs. Reset on any discussion, target or label revision.
