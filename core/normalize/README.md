# OT-101 · YouTube to replay candidate

From the repository root, run `node --test core/normalize/youtube.test.js demo/engine.test.js youtube-capture-demo/tests/schema.test.js`. No network or extension installation is needed. The [fixture](youtube.test.js) passes synthetic records through the real YouTube formatter, including two overlapping screenshots without pixels. The [lunch example](../../docs/FIRST_INTEGRATION.md) supplies the expected counts, bounds and distances. It is public regression data, never a holdout.

## Boundary and ownership

| Owner | Input → output | Rule |
| --- | --- | --- |
| Capture | v1 extension export → parsed JSON | Preserve session, schema, positions and source keys. Keep raw data outside Git. |
| Normalization | [normalizeYouTube](youtube.js) → ot-observation-1 | Node only. Pass 'synthetic' explicitly for generated data. Default unverified-export grants no rights. |
| Annotation | frozen observation + target + ot-labels-1 → [0.1 batch](../../docs/CONTRACT.md) via toReplay | Match discussion, revision, target ID and text. Require one valid entry per ID. Reject the whole batch on any failure. |
| Ranking | [Replay.session](../../demo/engine.js) → preview and predict | Existing convert maps support, oppose, neutral and unresolved to 1, -1, 0 and null. No inferred labels. |
| Experience | preview → prediction → result | Keep coverage and missing context alongside the batch. Empty input means no prediction. Never disclose labels before prediction. No browser importer yet. |
| Evaluation | fixture + separate expected values → Node assertions | Check both orders at depth three and full depth. Recheck after producer changes. |

Use roles pending confirmed assignments. Keep the original export private for reproducibility. The normalizer requires a matching exportMetadata.sourceSessionId, boolean anonymized, sessionId and comments. For each row require unique nonblank commentKey, original text, boolean isReply and observedOrder equal to array index + 1. The order matches the README proposal's one-based convention. Do not parse proposal-1 as a platform export.

## Field map

| Export | Identity and order | Context and omissions |
| --- | --- | --- |
| [YouTube](../../youtube-capture-demo/src/shared/schema.js) offthread-yt-capture-v1 · implemented | Author and normalized text form commentKey. Anonymization rebuilds it. ID = youtube:<sessionId>:<observedOrder>, preserving session zeros. | isReply supplies no parent ID. Mark missing, never guess. Keep firstSeenAt, relative postedAtText, likeCount and captureIds when present. Exclude screenshots, handles, transcript, URL and action logs. |
| [Instagram](../../instagram-capture-demo/src/shared/schema.js) offthread-ig-capture-v1 · planned | Author/text key also changes with aliasing. Scope by session and position, reject duplicates. | isReply lacks a parent ID. Preserve firstSeenAt and optional likes. Keep slide context separate. |
| [Reddit](../../reddit-capture-demo/src/shared/schema.js) offthread-reddit-capture-v1 · planned | Prefer commentId with t1_ normalization. ID keys survive aliasing. Fallback keys do not. | Resolve parentId within this discussion only. Separate post roots from missing parents. Keep depth, source, deletion state and nullable score. |

All three assign first-observed session positions, not publication time. The capture producer can already collapse matching author/text pairs. An adapter cannot recover lost rows. Raw keys can contain identifying text even after aliasing. Never log them. Reject repeated keys, gaps, reordered rows, conflicting session references, unknown capture IDs and repeated capture IDs. A comment visible across multiple captures stays one row. Capture visibility lists are not an additional source of comments.

Absent optional timestamps and engagement become null. Accept UTC timestamps with seconds or milliseconds. Retain zero likes. No language inference. A reported total above the observed count means partial. Otherwise coverage remains unknown, even on equality. A supplied coverage block must agree with the row count. Use only the observed sample as denominator.

## Offline handoff

```js
const {normalizeYouTube, toReplay} = require('./core/normalize/youtube');
const replay = require('./demo/engine');
const doc = normalizeYouTube(syntheticExport, 'synthetic');
const batch = toReplay(doc, target, annotations);
const exercise = replay.session(batch);
```

Supply target as {id, text}. The separate annotations object carries version 'ot-labels-1', discussionId, revision, targetId, targetText and entries. Each entry has id, stance and spans. Use [] for no evidence. Each span uses zero-based UTF-16 start, exclusive end and exact nonblank quote. Never split a surrogate pair. Unresolved requires uncertaintyReason. Missing labels, bad references and invalid spans raise TypeError with a field and row index where applicable. Extra label fields cannot overwrite observations. Retain offsets in the sidecar because 0.1 carries only evidence strings.

Canonical identity is scoped to the session and snapshot. The revision hashes the selected observation fields and ordered source keys, excluding volatile export time. It detects drift, not authenticity. Keep it private. Re-normalize from the original export before reusing labels. Only in-process observations are accepted. The compatibility adapter neither persists annotations nor verifies human intent.

Time and extra space are linear in rows, references and processed content including evidence lengths, assuming average constant-time map access. No sorting. No automatic quarantine or partial scoring.

## Future evaluation

Keep human labels, rule outputs, model predictions and derived features separate. Join on discussion, revision, comment ID, target ID and definition version. Require source rights review, label provenance, disagreement records and independently locked discussion splits before training. Group near duplicates and test topic, platform and time holdouts. Keep synthetic, development, training and locked evaluation manifests separate.

Require adjudicated examples and calibration checks for stance or uncertainty. Define rubrics and inter-rater agreement for emotion, aggression, evidence and relevance. Test novelty or embeddings against lexical baselines. Measure missing edges before graph analysis. Compare counterfactual rankings against original-order wins and a separate learning-transfer test. None of these research features are implemented here.
