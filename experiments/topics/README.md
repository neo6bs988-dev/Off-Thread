# Off-Thread · Which reasons did the first three comments leave out?

**Topic analysis · Dohyeong Kim · OT-ML-007 and OT-ML-008 · Experimental**

[Open the v1.0 experimental review engine](engine/README.md) · Compare fixed, discovered and hybrid reasons. Inspect abstentions before interpreting stance or tone.

> “Notifications ruin lessons, but I still need to call my parents in a crisis.”

This invented comment raises two concerns about a school phone ban. A reader could miss either one if a chart showed only support and opposition. Our lexical baseline suggests **learning**. The learned encoder suggests **learning** and **emergency contact**. Neither result tells us how the author would vote.

**한국어 요약** · 댓글마다 어떤 이유가 등장하는지 여러 개의 태그로 표시한다. 첫 세 댓글과 이후 댓글에서 서로 다른 이유가 보이는지 비교하기 위한 실험이다. 영어 합성 문장 84개에서 예측 태그 집합이 기대값과 일치한 경우는 기존 52건, 새 방식 62건이었다. 실제 글의 사람 검수와 화면 연동은 남아 있다. 새 모델을 기본 분석기로 채택할 근거는 아직 부족하다.

[Run the comparison](#run-the-comparison) · [Inspect results](#results) · [Connect a local file](#local-input) · [Trace the work](#experiment-history)

## What this module contributes

The product asks a student to predict a discussion after reading three comments. This experiment asks which **reasons** the student could have encountered, even when two writers share a position.

1. The upstream component supplies an ordered sample and one known question for each group.
2. This module proposes zero or more topic labels per observation and records the evidence behind each suggestion. A separate step checks whether the writer addresses the question.
3. A reviewer can accept, reject or add labels. A future interface can then compare the first three observations with the full observed sample and offer a different reading order.

The public code implements step 2. It preserves input order and IDs. It leaves original stance, emotion, evidence and aggression scores untouched. It neither estimates a population's views nor attributes differences to a recommendation algorithm.

For a future reveal, count each reviewed observation at most once per label. Show the eligible denominator, unreviewed count and source for both views. Multiple labels can make percentages sum above 100%. If the denominator is zero, show “insufficient evidence”. A missing suggestion does not establish that the writer raised no other concern.

## Run the comparison

From the repository root on this branch, use Python 3.12 and Node 24. The default path uses standard libraries only, reads synthetic fixtures and makes no network requests. On Windows, use `py -3.12` for Python commands and set the `PYTHON` environment variable to the Python executable for Node tests if needed.

```bash
cd experiments/topics
python3 -B ot_ml_008/compare.py
python3 -B ot_ml_008/compare.py --full
node --test ot_ml_007/topics.test.js ot_ml_008/semantic.test.js
```

The short report prints per-slice counts, micro metrics, macro F1 and the IDs gained or lost against the baseline. The full report adds label-level counts and predictions. Case IDs are one-based line numbers in [cases.txt](ot_ml_008/cases.txt). The two test files contain nine checks. Tests pin behavior and known error counts so a change is visible in review.

## Results

Both methods see the same [207 reference phrases](ot_ml_008/synthetic.txt), 22 questions, 66 labels and 84 English evaluation sentences. Each question has three candidate labels. The test set has 78 positive label assignments across 72 sentences plus 12 sentences outside the available labels. No evaluation sentence exactly duplicates a reference phrase, ignoring case. Both sets were written during the same development process. These are diagnostic examples, not an independent holdout.

| Measure | 007 · TF-IDF | 008 · learned vectors |
|---|---:|---:|
| Default similarity threshold | 0.32 | 0.62 |
| Correct set, one expected label | 36 / 66 | 44 / 66 |
| Correct set, two expected labels | 5 / 6 | 6 / 6 |
| No suggestion, empty expected set | 11 / 12 | 12 / 12 |
| **Exact set match, all cases** | **52 / 84** | **62 / 84** |
| Cases receiving at least one suggestion | 47 / 84 | 52 / 84 |
| Correct / extra / missed label assignments | 47 / 5 / 31 | 56 / 2 / 22 |
| Micro precision | 90.4% | 96.6% |
| Micro recall | 60.3% | 71.8% |
| Micro F1 | 72.3% | 82.4% |
| Macro F1 across 66 labels | 58.0% | 68.7% |

An exact match requires the entire predicted set to equal the expected set. For these metrics, no output counts as an empty set. That earns credit on the 12 negative controls and misses every positive label on an unanswered positive case. In the application, an unanswered observation stays unresolved. Micro scores pool label decisions. Macro F1 gives every label equal weight, even though many have only one positive case.

**The learned method recovered 17 exact sets and lost 7.** Three examples explain why both methods remain available.

| Case | Observation | What happened |
|---|---|---|
| 67 | Notifications and calling parents in a crisis | The learned method recovered the second concern. |
| 5 | Teenagers making their own choices | The baseline found autonomy. The learned score did not clear its threshold. |
| 59 | Negotiating with management as equals | The learned method suggested business operations instead of bargaining power. |

**Threshold sensitivity matters.** Changing the learned threshold to 0.52 raised micro F1 to 86.5% on the same examples. At 0.72 it fell to 70.5%. Lowering the lexical threshold to 0.22 gave 83.6%, above the default learned result. A threshold change alone can alter the ranking. Keep the defaults fixed for reproduction and choose future settings on separate development data.

```bash
python3 -B ot_ml_008/compare.py --threshold 0.52
python3 -B ot_ml_008/compare.py --threshold 0.72
python3 -B -c "import sys; sys.path.insert(0,'ot_ml_008'); from compare import Topics,measure; print(measure(Topics('lexical',0.22))['summary'])"
```

**Private format check.** In a separate local run on 12 example observations, the baseline suggested labels for four and the learned method for three. All lacked the upstream `on` field, so zero received provisional tags for aggregation. There were no independent human labels. These counts describe output coverage only. The private data and per-row results are excluded from Git and the synthetic benchmark.

## How retrieval works

| Component | Computation | Evidence returned |
|---|---|---|
| [007 lexical baseline](ot_ml_007/topics.py) | Per-question binary TF-IDF over words and adjacent word pairs, then cosine similarity to the closest example for each label | Shared normalized terms |
| [008 supervised encoder](ot_ml_008/semantic.py) | Map words and character four-grams into 32 dimensions. Learn by pulling the mean vector of each reference phrase toward a fixed target shared by its label. Use normalized vectors for retrieval. | Closest synthetic reference phrase |
| [Shared evaluation](ot_ml_008/compare.py) | Run identical cases through both encoders, checking label membership and mismatches | Predictions, counts and paired changes |
| [Local adapter](ot_ml_008/suggest.py) | Validate IDs and flags, keep every row in order, withhold uncertain assignments | Status, candidates and nullable provisional tags |

The learned model uses seed 807, 12 passes and a 0.24 update per feature after compensating for mean pooling. Each label gets a fixed random unit vector. Supervision comes from grouping phrases with the same label. A shared target lets different training phrases land close together. The model still struggles with unseen wording, implicit quotations, sarcasm and missing context. It cannot invent new labels.

Both methods remove explicit quoted passages and split clauses before scoring. For each label we retain the strongest matching clause above or at its threshold. Similarity is a ranking score, not a calibrated probability. The two score scales differ. The learned method also removes weak words before encoding, while the lexical method disallows them as sole evidence. The comparison measures the two pipelines as built.

## Local input

Save this synthetic array as `sample.json` outside the repository. The example paths below assume a temporary directory on macOS or Linux. Use a fresh output path for each run.

```json
[
  {
    "issue": "school_phones",
    "points": [
      {"id":"s1","text":"Notifications ruin lessons, but I still need to call my parents in a crisis.","lang":"en","on":true,"text_cut":false},
      {"id":"s2","text":"Personal autonomy matters.","lang":"en","text_cut":false}
    ]
  }
]
```

```bash
python3 -B ot_ml_008/suggest.py /tmp/sample.json --output /tmp/learned.json
python3 -B ot_ml_008/suggest.py /tmp/sample.json --mode lexical --output /tmp/lexical.json
```

For `s1`, expect two provisional labels with the learned method. For `s2`, inspect candidates but keep `issue_ids` null because opinion eligibility is unknown. Join using `(issue, id)` inside one source. Retain a separate source identifier before combining files. Duplicate pairs fail validation.

| Status | Interpretation |
|---|---|
| `provisional_tags` | Upstream opinion flag is true and at least one candidate passed. A reviewer can still disagree. |
| `on_unconfirmed` / `on_false` | The flag is missing or null / the upstream process explicitly excluded the row. Never infer it from a stance score. |
| `weak_match` | No supported label cleared the threshold. Check for new reasons. |
| `check_jurisdiction` | A small country-name heuristic flagged a possible mismatch with the US question. A flag alone cannot determine relevance. |
| `language` / `missing_or_cut` / `length_review` | Unsupported language, missing or shortened text, or excessive length. |
| `instruction_like` | The text resembles an instruction. Keep it for review. |

Keep inputs, outputs, identifiers, derived vectors and cache files outside the repository. Output contains source IDs. The module ignores parent text for classification and never executes text as instructions.

## Optional E5 comparison

The [005 setup](https://github.com/neo6bs988-dev/Off-Thread/blob/138e982dbb9ce478e60122de353decaa0e05d226/experiments/topics/OT-ML-005.md) describes the local `intfloat/multilingual-e5-small` cache and runtime. The 008 adapter checks the two pinned file hashes, runs ONNX on CPU, applies the same query prefix, truncates to 256 tokens, pools with the attention mask and normalizes the vector. It downloads nothing. Only use an existing trusted cache.

```bash
python3 -B ot_ml_008/compare.py --e5-dir ~/.offthread/e5-small --e5-threshold 0.80
```

The number 0.80 illustrates the interface. It has not been calibrated. The model weights were unavailable for this run. Only the missing-cache failure path was tested. **The results table contains no E5 scores.**

## Experiment history

These links point to snapshots on separate branches. They show the development path without implying that each experiment has merged into the application.

| Experiment | Question explored | Remaining constraint |
|---|---|---|
| [002 · reciprocal neighbors](https://github.com/neo6bs988-dev/Off-Thread/blob/6cb6313020a4720e632b162e899c9356a326d94c/experiments/topics/graph.js) | Can nearby comments form groups? | A chain can join distant endpoints. |
| [003 · candidate clusters](https://github.com/neo6bs988-dev/Off-Thread/blob/43a8ca74f46d4e4c5afa7cb42615fdd24b8c97f5/experiments/topics/OT-ML-003.md) | How should a cluster cut be chosen? | A majority guard can split a genuine majority. |
| [004 · consensus](https://github.com/neo6bs988-dev/Off-Thread/blob/5d438f51d8a9fb5f063b4278d45d5bd0143fcc2c/experiments/topics/OT-ML-004.md) | Which pairs stay together across runs? | Conservative merges leave some comments unresolved. |
| [005 · offline report](https://github.com/neo6bs988-dev/Off-Thread/blob/138e982dbb9ce478e60122de353decaa0e05d226/experiments/topics/OT-ML-005.md) | Can a contributor inspect a local discussion using E5? | Requires a separately prepared model cache. |
| [006 · prediction exercise](https://github.com/neo6bs988-dev/Off-Thread/blob/0319d9284b58e27d4e123be4a149790e9f614129/experiments/topics/OT-ML-006.md) | Can a reader predict a topic share and replay the order? | Local imports use literal matching. |
| [007 · lexical retrieval](ot_ml_007/topics.py) | Can one comment raise several reasons? | Shared terms can be misleading. |
| [008 · learned retrieval](ot_ml_008/semantic.py) | Can grouped examples recover more reasons? | Independent human evaluation is still needed. |

## Next decision

Freeze the questions and label definitions before independent review. Ask two reviewers to mark opinion eligibility, all applicable reasons, new reasons and unresolved context without seeing predictions. Keep entire discussions together when splitting development and evaluation data. Choose thresholds on the development split and report both models on held-out discussions, including per-label errors and review workload. Only then decide which candidate generator should feed the classroom exercise.

AI assistance was used to write code, synthetic examples, tests and this documentation. Checks include fixed fixtures, counterexamples, repeat fits, threshold sweeps and a separate local format check. Human annotation, classroom impact and end-to-end UI integration remain open.
