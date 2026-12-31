[README.md](https://github.com/user-attachments/files/37048949/README.md)# Off-Thread | Engineering handbook

**Read three comments. Predict the rest.** Off-Thread lets a student change the order of a discussion and see which parts of a first impression survive. The central question is how closely the comments visible so far reflect the mix in this particular thread.

[Try the exercise](DEMO.md) · [Project overview](../README.md) · [Coding instructions](../AGENTS.md) · [Integration walkthrough](FIRST_INTEGRATION.md)

## Start with the question you need to answer

| I want to… | Start here | Evidence to bring back |
|---|---|---|
| Experience the project without spoilers | [Demo](DEMO.md) | A prediction and the comment that changed your impression |
| Explain the product and its limits | [Root README](../README.md) | One reproducible observation and one limitation |
| Change a module | [Architecture](ARCHITECTURE.md) and [contract](CONTRACT.md) | A producer, a consumer and a fixture they agree on |
| Coordinate with another contributor | [Team workflow](TEAM_WORKFLOW.md) and [contributing](../CONTRIBUTING.md) | Owner, branch base, paths, reviewer and handoff |
| Use an AI coding assistant | [Agent instructions](../AGENTS.md) and [AI engineering](AI_ENGINEERING.md) | Scope, baseline, smallest useful change and verification |
| Introduce a new data source | [Data handling](DATA_HANDLING.md) and [security](../SECURITY.md) | Permitted use, provenance, exclusions and deletion path |
| Reproduce a result | [Testing](TESTING.md) and [first integration](FIRST_INTEGRATION.md) | Exact revision, command, expected result and observation |
| Change a technical decision | [Decision template](decisions/TEMPLATE.md) | Alternatives, evidence, trade-offs and rollback |
| Prepare a submission | [Release review](RELEASE.md) | Independently reproduced build, accessible recording and disclosures |

New to the project? Take the exercise before opening the walkthrough or tests. Both contain the answers.

## What runs where

| Surface | Entry point | What it establishes |
|---|---|---|
| Offline exercise | Open [demo/index.html](../demo/index.html) from a local checkout | A student can estimate a count, compare two orders and restore the original discussion |
| Browser controller | [app.js](../demo/app.js) | The target, synthetic comments, manual labels, display state and control behavior |
| Measurement | [engine.js](../demo/engine.js) and [engine tests](../demo/engine.test.js) | Conversion, preview, prediction, deterministic replay and prefix distances |
| Ranking research | [Python reference](../benchmarks/ranking/benchmark.py) and [parity check](../benchmarks/ranking/compare.py) | How the ranking rule behaves on controlled category compositions |
| Capture prototypes | [Instagram](../instagram-capture-demo/README.md), [Reddit](../reddit-capture-demo/README.md), [YouTube](../youtube-capture-demo/README.md) | Platform-specific collection, storage and viewing under the applicable permissions |

The offline exercise needs no extension, account, model download or network service. GitHub displays the HTML source. Download the repository or use a local checkout to run it.

The capture prototypes have separate entry points. Their exports do not automatically become labeled discussions in the offline exercise. Before demonstrating a candidate integration, identify the exact branch, adapter, data contract and tested user path. Features mentioned in a design document may still be under review.

## Follow one discussion through the system

```mermaid
flowchart TD
    A["Synthetic comments and target"] --> B["Manual stance labels"]
    B --> C["Replay session"]
    C --> D["Preview without labels"]
    C --> E["Full counts and two orders"]
    D --> F{"Valid count submitted?"}
    F -->|No| D
    F -->|Yes| G["Reveal and compare"]
    E --> G
    G --> H["Change depth or order"]
    H --> G
    G --> I["Start over"]
    I --> C
```

The session prepares the result before the student submits. Only the preview belongs on the initial screen. The fixture is visible in local source, so the exercise cannot serve as a hidden evaluation set.

### Keep these distinctions intact

- **Observation and judgment.** An ID identifies a comment. Its stance describes an interpretation relative to one proposition. Equal text can belong to different comments.
- **Population and prefix.** The population contains the eligible comments in the exercise. A prefix contains the first k items in one order. Changing k changes the visible set.
- **Overall and resolved support.** Both use the same support count. The resolved denominator excludes unresolved comments. Neutral remains a resolved category.
- **Estimate and distance.** The estimate is a count of supporters. Total variation distance compares four category shares. It is possible to predict the right count after reading a misleading prefix.
- **Order and interpretation.** Replay changes position while labels stay fixed. A hypothetical label edit is a separate experiment. Identify which variable changed before interpreting the result.

## Choose the first check

Run commands from the repository root. Match the [CI workflow](../.github/workflows/ci.yml) when reproducing an integration failure.

| Change | First check | Next boundary |
|---|---|---|
| Documentation | `git diff --check` and `node tools/integrity.js` | Inspect rendered tables and follow changed links |
| Prediction or replay | `node --test demo/engine.test.js` | Repeat the browser steps in [Demo](DEMO.md) |
| Display or controls | Exercise the affected state with keyboard and a narrow viewport | Verify reset, focus, visible units and accessible names |
| Ranking rule | Run the engine tests and both Python commands in [Testing](TESTING.md) | Inspect a losing or tied example alongside aggregate scores |
| Ownership tool | `node --test tools/team-check.test.js` | Check overlapping paths against the actual branch base |
| Capture or data retention | Run the affected extension suite in [Testing](TESTING.md) | Check authorized capture, cancellation, storage and export separately |

A local check answers a narrow question. For a merge or release, review CI on the exact candidate and record skipped steps. The integrity checker reads tracked paths. A new document present only in a local working directory can still leave a broken reference in GitHub.

## How to evaluate a proposed improvement

1. Name the student action that should become easier, clearer or more reliable.
2. Reproduce the current behavior on a fixed example. Write down the expected result and one case that could disprove the change.
3. Change one responsible layer. Keep the population, labels, reading depth and comparison method fixed unless one is the subject of the experiment.
4. Inspect the effect at the consumer. A correct engine result can still be displayed with the wrong unit or attached to an earlier discussion.
5. Record what improved, what regressed and how to restore the last working behavior. Keep current ownership and run status in the issue or PR.

For a classifier, separate public demonstration cases from unseen evaluation groups. Check classification quality, abstentions and downstream ordering conclusions separately. A better ranking score on supplied labels does not establish better language understanding. A successful classroom walkthrough alone cannot show a learning effect.

## When sources disagree

Use the running revision and focused tests to describe what happens today. Use the contract to determine what should cross a boundary. If the two differ, preserve a minimal reproducer and resolve the mismatch with the affected owners. Follow [security reporting](../SECURITY.md) for sensitive findings.

Keep this page as the navigation guide. Put user-facing steps in [Demo](DEMO.md), exact interface semantics in [Contract](CONTRACT.md), system decisions in [Architecture](ARCHITECTURE.md) and reproducible checks in [Testing](TESTING.md). Update the relevant page in the same change as the behavior it describes.

