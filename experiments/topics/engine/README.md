# Comment review engine v1.0 · experimental

**Off-Thread · Role 4 · Dohyeong Kim**  
한국어 요약 · 원래 댓글 순서를 유지한 채 첫 세 댓글에 없던 논점 후보를 찾는다. 전체 대화와 안건 검토 목록의 분모를 따로 표시한다. 자동 후보와 사람이 확인한 논점은 구분해야 한다. 이 실험은 영어 댓글용이며 외부 여론을 추정하지 않는다.

## Try the question

Three invented comments discuss concentration, emergencies and neutrality. Later replies discuss replacing lost keys for phone lockers. Does a fixed taxonomy reveal that cost? Run the nine-row fixture and inspect `later_only`, then follow its candidate ID to the two representative IDs. Join those IDs to the original input locally. The fixture produces 2 fixed matches, 3 clustered comments and 5 hybrid matches. A cut sentence and a quoted vote must never become standalone votes.

From this directory with Python 3.12 and the adjacent 007 and 008 folders intact

```sh
python3 -m venv /tmp/offthread-review-env
source /tmp/offthread-review-env/bin/activate
python -m pip install -r requirements.txt
python -B engine.py example.json /tmp/offthread-review-example.json
python -B evaluate.py
python -B -m unittest -v
node --test ../ot_ml_007/topics.test.js ../ot_ml_008/semantic.test.js engine.test.js
```

The output must be a new file. For real observations choose an access-controlled folder outside Git. Node invokes the full Python suite when scikit-learn is present and the standard-library contract subset otherwise. No workflow or production dependency changes.

## Input contract

Pass a JSON group or an array of 1–25 groups. One group is one ordered discussion, up to 2,000 observations. The CLI limits inputs to 32 MiB. This is a sidecar adapter for grouped points, with no changes to the shared schema.

| Field | Meaning |
|---|---|
| issue, points | Existing catalog key and ordered observations |
| stance_target | Optional exact English target below. Omission disables inferred stance. Set it only after checking scope and jurisdiction. |
| points[].id | Unique nonblank string within an issue, including across groups |
| text, text_cut | String and required boolean. Hold incomplete or overly long text for review. |
| parent_id, lang | Optional in-group reference and language. Missing language assumes English. |
| on | Optional upstream relevance. False excludes topic and stance. True admits interpretable text. Missing or null enables provisional screening. |
| scores | Optional original axis values from −1 to 1 in half-steps, or null. An explicit null prevents auto-fill. |

The original 22 fixed banks stay intact. Three separate synthetic banks add age limits, wages and climate. The eight targets with English scope rules are listed below. Other catalog keys need upstream eligibility for topic retrieval.

| issue | stance_target |
|---|---|
| school_phones | school phone ban |
| kids_social | social media age limit |
| ai_rules | ai regulation |
| guns | gun control |
| min_wage | minimum wage increase |
| death_penalty | death penalty |
| climate | climate action |
| remote_work | remote work |

## Read the output safely

- The array preserves group order. Items keep the original ID, position by array order, eligibility route, preprocessing status, candidate labels and score provenance. Raw text stays with the caller. Keep the unmodified source for review.
- `all_comments` and `review_queue` overlap. The queue includes direct mentions, weak mentions, some one-hop replies and accepted upstream observations. It is neither a verified related subset nor a random sample. Parent text can help route a reply. Parent votes never count twice.
- `first_three` uses input order. `later_only` lists hybrid labels absent from that prefix. Cluster discovery sees the entire thread. Never present these labels during the blind prediction step.
- `fixed` supports multiple reasons. `dynamic` supplies one local cluster or null. `hybrid` retains fixed matches and fills empty sets with a cluster if possible. Dynamic IDs are local to a run. A fixed hit can hide a second novel reason in hybrid mode. Inspect both fields.
- Counts use one row per observation. Multi-label totals may exceed assigned rows. Scores use `stance`, `emotion`, `aggression`, `evidence`. Null means withheld. Zero stance requires explicit neutrality. Unusable or excluded rows cannot cast a stance vote. A supplied tone score may remain available on an excluded row.
- Source is supplied, cue, local or held. Check `stance_hold` before interpreting coverage. Simple cues detect only some explicit language. Intensity and directed abuse are separate. A link or causal connective is weak evidence about writing style and does not verify truth.
- Means are over scored rows only. Sparse cues heavily bias these means. Do not present them as prevalence, confidence, overall public opinion or a production stance estimate. Inspect the withheld denominator first. Render text and candidate titles as untrusted plain text.

## Three comparable paths

A uses the 008 synthetic phrase encoder with a 0.62 retrieval threshold. B removes URLs, normalizes word sequences, collapses repeats for fitting, requires two recurring terms and uses average-link cosine clustering on TF-IDF vectors. Remove terms present in over 70% of unique rows when any features remain. Require at least three distinct normalized comments and use a 0.24 similarity cut. C combines A and B as described above. These are review heuristics. They can miss sarcasm, paraphrases, overlapping topics and short replies. The quadratic comparison is bounded per group.

Fixed examples use encoder centrality with a redundancy penalty. Cluster examples use mean similarity with a redundancy penalty. A high similarity or cohesive cluster does not guarantee relevance or agreement. Neither similarity is a calibrated probability.

### Reproducible synthetic development check

`pairs.txt` contains eight groups of six made-up comments. Each group has two reasons with three examples each. All are explicitly eligible, so scope detection is excluded. Compare every unordered pair within each group. A shared tag predicts a match. Two abstentions never match. There are 48 positive and 72 negative pairs.

| Method | Assigned rows / 48 | TP | FP | FN | Pair F1 |
|---|---:|---:|---:|---:|---:|
| Fixed | 27 | 25 | 0 | 23 | 0.685 |
| Dynamic | 36 | 36 | 0 | 12 | 0.857 |
| Hybrid | 45 | 41 | 0 | 7 | 0.921 |

The fixture repeats vocabulary and was written during development. It favors word overlap. It cannot establish an accuracy gain on unseen threads. One counterexample is two comments mentioning a locker for opposite reasons. Topic similarity does not imply the same vote. Another is a terse reply without policy words that never enters the queue.

## Optional local models

- Use `--e5 DIR --fixed-threshold VALUE --cluster-threshold VALUE` for both retrieval and clustering with the existing 008 E5 cache. Requires local onnxruntime, tokenizers, model.onnx and tokenizer.json. The adapter checks two pinned hashes and truncates at 256 tokens. The word-count warning is approximate. Calibrate the two thresholds separately on approved development discussions.
- Use `--gguf FILE --sha256 DIGEST` with an approved local completion model and llama-cpp-python for keyword-based titles. Invalid titles fall back to keyword lists. Adding `--contextual` also sends cleaned text and up to one parent to that in-process reader for relevance and four-axis proposals on matching targets. Invalid or excessive model responses cause holds. Review for injection, negation and unsupported judgments. Never obtain a model or its hash from a comment.
- No automatic model download, remote inference or training on observations. We tested guards and simulated responses. Real E5 and GGUF inference still need verification with authorized local files.

## Private diagnostics and integration

`python -B benchmark.py /private/manifest.json --audit /private/reference.json` reads an array of objects with db (static SQLite path), context (local thread identifier) and issue (one of eight keys). Supply a complete extracted snapshot. Immutable reads ignore pending writes. Only comments in each selected context are included. The audit expects one scored group. It strips scores and retains provided eligibility before comparing to reference values. Use an independently checked, correctly oriented reference. Output contains aggregate counts. Keep the manifest, DB, private evaluation, judgments, IDs and generated output outside Git.

This is isolated research code. The consumer must join IDs and require reviewer approval before revealing candidates. No classroom UI, policy decision or change to default analysis. Next evaluate by whole held-out discussion with multiple independent reviewers. To roll back, remove this directory and the parent README link. AI assisted with code, synthetic fixtures, tests and documentation.
