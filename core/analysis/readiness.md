# Synthetic intake and adapter check

Run `node --test core/analysis/readiness.test.js`. The test contains a complete
in-memory example. Use run(manifest, inventory, revision, record, predict, timeoutMs)
before interpreting [downstream metrics](downstream.md). This opt-in path leaves
existing research callers unchanged.

- Freeze a curator-owned inventory of revision IDs, one per observation snapshot.
  Keep source stable across revisions, group related discussions across platforms.
  Never derive inventory from the subset being scored. Version any change in text,
  target, eligibility, original row order or topic IDs. Identifiers are declarations,
  not signatures. Audit cannot detect omissions from both inputs.
- Supply one unit per item in observed order. Article, quote and reply are metadata
  compatibility cases only. Do not treat article time as comment exposure.
  The adapter runs synthetic comment threads only. Context and rights codes are
  references to curator records, not clearance. Do not commit live inputs.
  Duplicate checks collapse punctuation, whitespace, case and NFKC variants.
  Common short responses can block legitimate splits. Review flags manually.
  Paraphrases require separate review.
- Freeze independent votes and UTF-16 evidence spans before adjudication.
  Use new immutable record versions for corrections. Pair agreement counts null
  as a distinct vote and weights pairs equally. It is not chance corrected.
  Disagreement requires a separate reviewer and reason code. Evidence matching
  only checks text alignment. Keep sentiment and topic out of stance votes.
- Provide a trusted cooperative predictor. It receives ordered text, IDs and
  target context, plus an AbortSignal. No gold or topic memberships. An unresolved
  prediction needs a reason. Otherwise supply a span and three probabilities.
  Deadline expiry cannot interrupt synchronous computation. No sandbox is provided.
- Freeze k=3, budget=1 and reverse-order control for this diagnostic. Compare
  models only on identical revisions and annotation versions. Report scored count,
  coverage and per-class support alongside F1 and ECE. Tiny samples do not support
  calibration claims. No model promotion or generalization decision is made here.
