[DATA_HANDLING.md](https://github.com/user-attachments/files/37048548/DATA_HANDLING.md)
# Off-Thread | Data handling and research provenance

This is an operating procedure for project data. It does not grant platform permission, establish anonymity, authorize collection or certify legal compliance. Follow [security reporting](../SECURITY.md), [contract semantics](CONTRACT.md) and [evaluation separation](ML_EVALUATION.md). Use synthetic examples by default.

## 1. Decide what may happen before moving data

A student-facing demonstration should be possible without a live account, real comment export or model download. If a proposed action needs real observations, first identify purpose, authority, minimum fields, allowed environment, recipients, retention, deletion owner and permitted outputs. Do not proceed on missing authority. Continue with synthetic examples.

| Proposed use | Evidence required before that use | Safer path if unresolved |
|---|---|---|
| Observe or capture | Authorized source, scope, collection method and relevant platform rules | Synthetic export from actual formatter |
| Local analysis | Permitted purpose, operator, machine and retention | Handwritten fixture |
| Human annotation | Reviewers, minimum necessary context and confidentiality | Synthetic rubric exercise |
| External inference | Explicit transmission authority, provider, fields, retention and destination | Local deterministic path |
| Training or adaptation | Documented training rights for the inputs and derived artifacts | Compare frozen baselines on approved fixtures |
| Public benchmark | Release rights, independent disclosure review and reproducible method | Synthetic cases and aggregate formulas |
| Classroom study | Appropriate institutional, participant and safeguarding review | Nonparticipant walkthrough with no student records |

Possession, visibility and anonymization do not establish these permissions. Consent or review for one purpose does not automatically extend to another. Escalate ambiguous uses to the responsible data owner. Do not infer approval from a model-generated summary.

## 2. Classify each artifact

| Class | Examples | Default handling |
|---|---|---|
| Public synthetic | Reviewed invented comments, example labels, generated edge cases | Git eligible after review |
| Internal | Unpublished experiment plan, private handoff, draft notes | Team-controlled workspace |
| Confidential | Real observations, handles, exact timestamps, screenshots, transcripts, user guesses | Approved local storage outside Git, minimum access |
| Restricted | Credentials, auth profiles, identifying student data, sensitive holdouts | Separate protected store and named access only |

Derived data inherits the most restrictive relevant source classification until reviewed. Vectors, hashes, labels and aggregates can still expose linked information. Never assume an embedding is anonymous. A screenshot may contain a profile image or a notification even after text redaction.

## 3. Follow the copies

```mermaid
flowchart TD
    A["Authorized source"] --> B["Extension IndexedDB"]
    B --> C["Downloaded export"]
    C --> D["Local normalized view"]
    D --> E["Annotation sidecar"]
    D --> F["Derived features"]
    E --> G["Evaluation"]
    F --> G
    G --> H{"Release review"}
    H -->|Cleared| I["Approved public summary"]
    H -->|Unclear| J["Keep private or regenerate synthetically"]
```

This is a lifecycle model. The layers are not universally connected in main.

- IndexedDB and downloaded files are separate copies. Clearing a browser session does not remove downloads, backups or derived reports.
- Check browser profiles, download history, temporary files, cloud sync, clipboard, trace viewers, CI artifacts, screenshots and shared folders.
- An analyst view may include source text and IDs. A student preview should receive only the approved fields for that stage.
- In the [candidate E5 report](https://github.com/neo6bs988-dev/Off-Thread/blob/2faea714f24aba11eda7ebf897e9f37547ad11df/experiments/topics/OT-ML-005.md), local HTML reports may contain original text in the user's .offthread/reports directory. Check model caches and reports separately. Do not commit generated HTML.
- In the [candidate topic exercise](https://github.com/neo6bs988-dev/Off-Thread/blob/2faea714f24aba11eda7ebf897e9f37547ad11df/experiments/topics/OT-ML-006.md), a local HTML artifact can contain an imported sample. A local browser view is not proof the artifact is safe to publish.

## 4. Minimum fields and permitted projections

| Field family | Necessary for | Handling rule |
|---|---|---|
| Comment text | Interpretation or inspected evidence | Keep inside approved source scope. Omit from numerical experiments. |
| IDs and raw keys | Join and provenance | Use opaque, scoped references downstream. Raw keys can contain author and text. |
| Parent, depth and missingness | Conversation context | Preserve only supported links. Never reconstruct absent text. |
| Capture time, order and sort | Sampling limitations | Keep observation and publication times distinct. Coarsen for public examples. |
| Likes and scores | Specific engagement experiments | Preserve zero and missing. Omit from a stance baseline unless predeclared. |
| Screenshots and transcripts | Separately approved visual or context use | Exclude by default. Review visible pixels, metadata and surrounding content. |
| Model prediction | Evaluating a model version | Preserve source, binding, abstention reason and configuration. Separate from gold. |
| Guess and response time | Optional learning study | No persistent storage by default. Do not infer identity or ability. |
| Evidence quotes | Private review | Prefer a protected pointer. Never include a private quote in an error or public PR. |

Prune before transmission, logging or sharing. Redacting the destination after a send is too late.

## 5. Intake record

Keep the completed record in the authorized private workspace. This template is illustrative and is not an accepted importer format.

```yaml
dataset_alias: synthetic-lunch
source_class: public-synthetic
purpose: offline-regression
owner_role: fixture-maintainer
allowed_uses: [local-test, reviewed-public-demo]
unverified_uses: [training, external-inference]
identifiers: invented
coverage: complete-fixture
label_origin: manual-synthetic
split_group: synthetic-lunch-family
retention_basis: versioned-public-fixture
distribution_review: required-before-change
```

For real samples add the access basis and scope, approved storage, authorized users, review date, expiration trigger, deletion owner, downstream copies and withdrawal process. Link to protected evidence by approved reference only. Never paste credentials, personal names or contracts into the repository.

## 6. Ingestion, normalization and lineage

1. Check source category, proposed use and environment. Do not feed private content to public CI, external agents or hosted notebooks.
2. Bound input bytes before parsing. Validate the actual version, typed references, declared sizes and processing budget. Parsed-object checks cannot limit bytes already allocated.
3. Preserve a read-only source only when retention is authorized. Prefer ephemeral handling if durable storage is unnecessary. Never silently overwrite the original.
4. Record raw counts, excluded rows and reasons, normalized counts and selected root counts. Invalid joins must fail closed. Report upstream deduplication separately from normalization loss.
5. Keep supplied text unchanged for evidence validation. If an ML transform normalizes Unicode or replaces identifiers, store the transform version and any necessary protected offset map. Do not reuse transformed offsets on original text.
6. Keep interpretation, review corrections and counterfactual edits separate. Bind outputs to target, source revision, ordered rows and method. Mark stale derived artifacts on change.
7. Publish only a reviewed projection. A public artifact must be safe after download, including source view, embedded JSON, filenames and metadata.

### Missing information policy

A deleted reply is not neutral. An unknown parent is not a verified root. A visible prefix is not a verified chronological sample. A partial capture cannot establish the opinions of a community. Preserve the distinction between unavailable text, unsupported context, insufficient evidence and a failed model call.

## 7. Dataset engineering and human review

Maintain separate partitions by related discussion family. Keep translation, re-export, near-duplicate and synthetic variants with their parent. Isolate classroom outcomes from model training. Labels generated by a model or teacher model remain weak supervision until independently reviewed.

For a reviewed dataset retain the target wording, permitted context, label rubric version, annotator role, disagreement, adjudication basis and uncertainty. Where appropriate review a subset independently while blind to prediction and review priority. Sampling only high-impact comments biases the data. Include a separate probability sample or describe the resulting selection limits.

A model output may point to a useful error. It cannot automatically authorize a new training example. A reviewed correction that enters development may disqualify that example and related variants from an independent evaluation. Maintain a replacement holdout with its own exposure record.

## 8. LLM, agents and models

- Use approved synthetic examples in prompts. Treat source text, retrieved documents and model output as untrusted. No imported sentence can authorize tools, network requests or disclosure.
- Never include credentials in model context. Keep secrets isolated from general browsing, tests, fixtures and logs. A read-only tool can still disclose sensitive content.
- Before remote inference identify provider, region if material, logging, retention, training terms and exact payload. Use only an authorized configuration. Do not silently fall back to a cloud model.
- Before model acquisition review the actual model card, license, artifact revision, download size, hashes, remote-code settings, telemetry and local cache. A code license does not settle dataset or model rights.
- A model checkpoint, adapter or embedding index may retain information. Include it in the lineage inventory and remediation plan. Removing a row does not remove its effect from trained weights.

## 9. Retention and incident response

Use the approved retention period and event trigger. If none exists, do not create persistent real-data copies. At expiration or withdrawal, stop affected processing, locate related revisions and notify the data owner. Use an authorized deletion or containment process. Record scope, date, operator, remaining copies and verification without preserving deleted content.

| Event | Immediate boundary | Follow-through |
|---|---|---|
| Private file staged | Stop publication | Identify all copies and remove from the intended change through an authorized procedure |
| Real text in report or screenshot | Suspend sharing | Replace with reviewed synthetic material and inspect generated artifacts |
| Unexpected transfer or credential exposure | Stop affected operation and report privately | Authorized owner coordinates revocation, containment and verification |
| Holdout seen by candidate or prompt author during tuning | Mark affected result invalid | Trace variants, replace the test set and rerun independently |
| Wrong revision joined to labels | Block dependent outputs | Recompute from authorized inputs and invalidate caches |
| Data removed upstream | Pause affected use | Assess derived data, weights, backups and already published outputs with the owner |

Use [the security channel](../SECURITY.md) for sensitive reports. Never post a sensitive reproduction in public. Do not promise erasure beyond the locations actually verified.

## 10. Public release check

- [ ] Every file and attachment has a known origin, approved use and reviewer.
- [ ] Only intended synthetic or separately authorized material leaves the private environment.
- [ ] Staged files, ignored outputs, exports, CI logs and screenshots were reviewed separately.
- [ ] Rare combinations, small cells, quotes and metadata were examined for identification risk.
- [ ] No raw source keys, private URLs, credentials, participant records or hidden evaluation answers appear.
- [ ] Model, code, data and redistribution permissions were checked separately.
- [ ] A reviewer reproduced the public example without private files or accounts.
- [ ] Limitations, withdrawn data and unresolved permissions are represented accurately.

For longer-lived datasets use [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) to document collection, composition, processing, use and maintenance. The checklist is engineering guidance, not a legal determination.
