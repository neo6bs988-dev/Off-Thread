# Off-Thread | Contracts across capture, analysis and presentation

**Purpose.** Make a mismatch fail at the first responsible boundary. This specification describes [main 582141a](https://github.com/neo6bs988-dev/Off-Thread/tree/582141a68ea7017bde7c098cb860281c5fce6102), [candidate #23](https://github.com/neo6bs988-dev/Off-Thread/tree/2faea714f24aba11eda7ebf897e9f37547ad11df), and the separate [#24](https://github.com/neo6bs988-dev/Off-Thread/tree/c24303c72501934d9b736a80068182b5056e30ef) and [#25](https://github.com/neo6bs988-dev/Off-Thread/tree/53475de691727f74a567e13e0597f8e9e0d17e9d) extensions. Names below denote existing local objects unless marked proposed. No public hosted API is implied.

[Architecture](ARCHITECTURE.md) · [Fixture](FIRST_INTEGRATION.md) · [Evaluation](ML_EVALUATION.md) · [Data](DATA_HANDLING.md)

## 1. Dispatch by representation

| Producer | Input discriminator | Consumer | Never confuse with |
|---|---|---|---|
| Platform formatter | platform + platform-specific schemaVersion | #23 named normalizer | Annotation JSON |
| [Illustrative record](../README.md#proposed-interchange-contract) | schema_version = proposal-1 | Proposed source mapping below | Live extension wire format |
| Normalizer | version = ot-observation-1 | #23 toReplay or snapshot | A trusted object reconstructed with JSON.parse |
| Annotation provider | version = ot-labels-1 | #23 toReplay | A classifier distribution |
| Validated labeled batch | schemaVersion = "0.1" | main Replay.convert or Replay.session | Simplified measure input |
| Simplified discussion | version = ot-demo-1 | main Replay.measure | Preview or raw capture |
| Analyst view | snapshot revision, ordered roots | #23 view.exercise | Full original export |
| Experiment | declared manifest and model source | #25 evaluate | A user prediction |

Reject unknown, mismatched or missing versions at the relevant boundary. Do not infer a version from similar field names. Preserve both the input and the conversion rule when a reduced representation drops metadata.

## 2. Input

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

### Labels and workflow states

A missing label is a pipeline defect for a required row. An unknown gold judgment is a reference state. A predicted abstention is a model decision. These can map into the same numerical bucket for a specified metric, but retain the original reason and origin alongside it. Reject strings such as "0", booleans, NaN and implicit defaults. Never use a truthiness test to determine whether a stance exists.

## 3. Observation boundary · candidate #23

[Source](https://github.com/neo6bs988-dev/Off-Thread/blob/2faea714f24aba11eda7ebf897e9f37547ad11df/core/normalize/observation.js)

| Normalizer | Accepted schema | Platform differences |
|---|---|---|
| normalizeYouTube | offthread-yt-capture-v1 | isReply, optional likeCount, relative postedAtText |
| normalizeInstagram | offthread-ig-capture-v1 | isReply, optional likes, slide context and shortcode kept separate |
| normalizeReddit | offthread-reddit-capture-v1 | commentId, typed parent, signed score, depth, deletion and unavailable state |

Use the platform's real formatter to build public synthetic tests. Pass sourceType explicitly for synthetic examples. The default unverified-export is a provenance label, never proof of rights.

1. Check platform, schema, session, export metadata and rows. Supplied session and discussion references must agree. Validate capture references, repeated keys, coverage and positions. Distinct text is not required.
2. A source row has one-based observedOrder equal to its array offset plus one. The canonical originalIndex is zero-based. The canonical discussion ID is platform + ":" + sessionId. Canonical row ID appends ":" + observedOrder. These are snapshot-scoped. Position is not a durable cross-export identity.
3. Preserve the original text without normalization that could invalidate evidence. firstSeenAt is an observation timestamp. A relative posting string is not an exact timestamp. A zero like count is distinct from missing. A negative Reddit score can be valid.
4. For YouTube or Instagram a reply without a parent is missing context. A nonreply is not-indicated. For Reddit distinguish t3_ post roots from t1_ comment references. A post reference without a verified matching post is not a verified root. Validate forward links, missing parents, duplicate IDs and cycles before projection.
5. A declared count larger than the observed count gives partial coverage. Otherwise this normalizer records unknown. A complete synthetic fixture is an experiment declaration, never an inference from matching counts.
6. A changed source key can invalidate a revision even when visible text matches. Keep the observation immutable. Only objects constructed in the same module instance pass the in-process membership guard. Re-normalize a stored source on reload. A digest cannot authenticate an author.

### Limits are boundary-specific

| #23 parsed input | Current ceiling | Unit |
|---|---:|---|
| Rows | 10,000 | observations |
| Reference budget | 100,000 | metered list entries |
| String budget | 8,000,000 | metered UTF-16 units per budget instance |
| Normal text | 32,000 | UTF-16 units |
| Ordinary identifier | 256 | UTF-16 units, composite keys have separate bounds |
| Evidence spans | 32 | per entry |

These checks apply after parsing and only to metered fields. A future file reader must enforce a separate byte budget before decoding. Do not present these numbers as file-size or heap guarantees. Consumers may support smaller inputs.

## 4. Join annotations before projection

Use this in-process example with a valid normalized synthetic doc containing the matching row count. It illustrates object construction, not a claim of annotation quality.

```js
const target = {id: 'lunch', text: 'Ban smartphone use during lunch'};
const labels = {
  version: 'ot-labels-1',
  discussionId: doc.discussionId,
  revision: doc.revision,
  targetId: target.id,
  targetText: target.text,
  entries: doc.comments.map(row => ({
    id: row.id,
    stance: 'unresolved',
    spans: [],
    uncertaintyReason: 'Synthetic all-unresolved regression case'
  }))
};
const batch = toReplay(doc, target, labels);
```

This example intentionally produces no resolved labels. Never run it as a missing-label fallback. Require one judgment per source row, unique IDs, exact target ID and text, exact discussion and revision. Validate optional per-row references. Reject unavailable rows before producing a scored analysis. The current bridge validates replies even when the final exercise excludes them.

| Evidence field | Rule |
|---|---|
| start | zero-based nonnegative safe integer |
| end | exclusive, greater than start and at most text.length |
| quote | exact nonblank text.slice(start,end) |
| boundary | never split a UTF-16 surrogate pair |

For `A😀한`, the emoji occupies [1,3) and 한 occupies [3,4). In `yes yes`, [4,7) points to the second occurrence. Keep offsets with the sidecar. Batch 0.1 carries quote strings only. A quote match does not establish entailment.

## 5. Replay conversion and output · main

[Engine](../demo/engine.js) · [Tests](../demo/engine.test.js)

```json
{
  "schemaVersion": "0.1",
  "discussionId": "synthetic-01",
  "target": {"id": "t1", "text": "Ban smartphone use during lunch"},
  "comments": [
    {"id": "001", "targetId": "t1", "originalIndex": 0, "text": "I oppose this.", "stance": "oppose", "evidence": ["oppose"]},
    {"id": "002", "targetId": "t1", "originalIndex": 1, "text": "Where?", "stance": "unresolved", "evidence": [], "uncertaintyReason": "Question without a position"}
  ]
}
```

convert checks batch-level and annotation shape and returns the reduced object. measure checks demo version, target, unique nonblank string IDs, text and allowed codes. Do not assume convert alone checked everything enforced by measure. session combines both. In the example, supportAll = 0, supportResolved = 0, supportBounds = [0, 0.5] in interval notation. Its two-row preview exposes both texts, so it tests integration rather than blind prediction.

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

Additional fields from measure include totalCount, counts, classifiableCount and supportBounds with lower and upper. An empty discussion returns null support ratios and bounds and empty series. For all unresolved with N > 0, supportAll is zero, supportResolved is null and bounds are [0,1]. Preserve undefined values through serialization.

## 6. Never infer prediction units from magnitude

| Surface | Accepted input | Returned meaning |
|---|---|---|
| main session.predict | integer count 0…N, one successful submission per session | absolute error in comments |
| #23 view.exercise().predict | finite percentage 0…100, decimal allowed | guess and absolute error as fractions |
| #23 lab POST /reveal | JSON integers topic and support, each 0…100 | topic object and user support guess as fraction |
| #24 lab extension | same two integers plus optional fixture id | selected case with comparison mode |
| #25 classifier | p in ordered three-class simplex or null | model prediction or abstention |

A 1 in the main demo means one comment. A 1 sent to the lab means 1%. A 1 in supportAll means 100%. Support in the lab reveal payload is a guess. Use the validated labels to derive the observed support. Never reapply percent conversion. A display delta of 0.25 is 25 percentage points.

### Bridge · #23

- snapshot(doc,target,labels) constructs an analyst view. Keep rows and revision private. Select 4–300 eligible roots. Reddit needs verified post parent and no positive depth. Others require not-indicated. Preserve source positions with gaps while renumbering projected originalIndex densely.
- A topic object has revision, version, prompt and nonempty unique member IDs. Version is nonblank up to 80 units. Prompt is nonblank up to 160. Avoid answers in either. Membership must reference this view. reportIds checks revision plus each ordered ID, position and text before converting zero-based offsets.
- Student preview has prompt, first and n. The lab adds target. After success the bridge returns binding, n, excluded, topic and stance. Topic first and all are counts, share, guess and error are fractions. Stance original and frozen are depth-three TVDs. y is in projected order. order contains zero-based indices, not IDs.
- Topic coverage and stance use the same projected rows. A new target, source, order, annotations or membership requires a fresh binding. Do not attach an old prediction to a new revision.

### HTTP boundary · #23 and #24 only

Use the reviewed loopback server on 127.0.0.1, default port 4173. GET /preview provides the visible exercise. POST /reveal expects the same origin and application/json. #24 adds GET /cases and GET /preview/{id}. A missing id defaults to lunch. For explicit reverse-order cases display the actual comparison policy.

The current handler checks a 128-character accumulated body limit. It is not a general upload service. Wrong host or forbidden request context returns 403, unknown route 404, malformed or invalid input 400, oversized body 413 and unavailable analysis 500. The server creates a fresh exercise for reveal. It does not enforce a one-attempt-per-person policy.

## 7. Reliability and prediction calls

| Candidate call | Preconditions | Semantics |
|---|---|---|
| analyze(y,k,policy,order) | dense codes and optional valid zero-based order | single-label transitions and summary, no mutation |
| stability(y,order,k,policy,budget) | N 1–10,000, k 1…N, budget 0, 1 or 2 | minimum tested loss and strict reversal under fixed permutations |
| review(input,batch,options) | matched target, revision, y and indexed entries | ranked eligible rows, no correction writes |
| evaluate(manifest,batch,reference) | separate #25 evaluator input | one discussion, per-class and downstream results |

For review, entries are {index,p}. Require exactly one for each resolved index and none for null. p has three finite members in [0,1] in support, oppose, neutral order. Sum tolerance is 1e-9. Target and revision are nonblank and bounded. Source is synthetic, model or human. Policy is observed, random, uncertain, sensitive or impact. Supported metrics include supportAll, original, frozen and improvement. Provide a valid order for frozen comparisons and a reproducible seed for random. Budget is an integer 0…10,000 and output is capped by eligibility. Do not fabricate entropy and margin as review API options. They are comparison policies in the v2 experiment.

Binary edits permit changes within support and opposition. Resolved edits permit the first three categories. Stress edits allow all four. Ineligible rows remain in denominators. A hypothetical unresolved transition is never saved as a human annotation.

For the #25 manifest, split names are train, dev, public-synthetic and holdout. Unique revision and group separation are mandatory. Batch has target, revision, source, k, budget, order and rows of {id,p}. Reference has target, revision and ordered rows of {id,label}. A null p means abstain. A null gold label means unresolved. Keep their causes distinct. See [the exact scoring rules](ML_EVALUATION.md).

## 8. Failure and migration protocol

| Mutation | First required outcome |
|---|---|
| Different IDs with identical text | Preserve both observations |
| Identical ID with different text | Reject the discussion before scoring |
| Supplied label belongs to old target | Reject rather than reassign |
| Reply omitted from required sidecar | Reject before projection |
| Same number of rows but new position | Invalidate stale bindings |
| Invalid permutation or repeated index | No gain or radius |
| Empty topic set | No candidate exercise |
| No eligible review rows | Empty plan, no per-review rate |
| Unknown source completeness | Show observed denominator and coverage uncertainty |

These are acceptance requirements. Confirm implementation and test coverage on the intended head. Diagnostics should identify stage, field and safe logical index without quoting a private record. Do not rely on exact exception strings across branches.

For a breaking change record producer, consumers, old and new fixture, interpretation of nulls, units, exact migration function and rollback. Introduce dual readers before new writers only when the old format can be interpreted safely. Verify old→old, old→new, new→new and explicit rejection of unsupported new→old. Deprecate after the last consumer moves. A version string alone cannot repair changed semantics.
