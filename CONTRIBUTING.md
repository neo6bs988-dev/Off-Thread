# Contributing to Off-Thread

Off-Thread is developed by a small interdisciplinary team
working across data acquisition, AI interpretation,
mathematical analysis, experimentation and product design.

Our collaboration model prioritizes independent progress
with reliable integration.

Every contribution should improve a measurable capability
or protect the correctness of an existing one.

## 1. Before starting

Read the relevant sections of:

- [Project overview](README.md)
- [AI engineering instructions](AGENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Team workflow](docs/TEAM_WORKFLOW.md)
- [Data contract](docs/CONTRACT.md)
- [Testing](docs/TESTING.md)
- [Security](SECURITY.md)

Check current branches, pull requests and assigned work.

Confirm that the requested capability does not already
exist in another branch.

Preserve unrelated working-tree changes.

Use the appropriate GitHub issue template for ordinary
bugs, features and research proposals.

## 2. Team responsibilities

| Area | Primary responsibility | Review question |
|---|---|---|
| Integration and AI | Contracts, inference, evidence and uncertainty | Can the result be traced to its inputs? |
| Algorithms and research | Mathematical methods, ranking and optimization | Does the method beat a credible baseline? |
| Data acquisition | Capture, normalization, identity and provenance | What information was lost or exposed? |
| Product experience | Interaction, accessibility and visualization | Can a student understand the result? |

These are responsibility boundaries.

Confirm individual assignments through the current task
record and team coordination process.

Each material change should identify:

- Owner
- Reviewer
- Expected outcome
- Allowed paths
- Affected consumers
- Dependencies
- Relevant acceptance criteria

## 3. Collaboration principles

### One owner for overlapping changes

Independent branches do not eliminate semantic conflicts.

Avoid assigning multiple contributors to modify the same
interface or implementation simultaneously.

When overlap is necessary:

1. Identify the shared boundary.
2. Agree on the intended contract.
3. Assign a primary owner.
4. Provide a minimal fixture to affected consumers.
5. Agree on integration order.

### One source of truth

Avoid maintaining competing definitions for:

- Comment identity
- Stance categories
- Exposure metrics
- Dataset versions
- Evidence spans
- Ranking objectives
- Prediction semantics
- Shared interfaces

Independent implementations are appropriate for testing
or controlled algorithm comparisons.

They must have clearly identified responsibilities.

## 4. Task definition

Before substantial work, define:

```markdown
## Objective

## Observable outcome

## Owner and reviewer

## Base branch and SHA

## Allowed paths

## Protected paths

## Dependencies

## Acceptance criteria

## Relevant failure cases

## Verification method

## Rollback strategy
```

Keep routine tasks proportionate to their complexity.

## 5. Branch strategy

Use short-lived, focused branches.

| Prefix | Purpose |
|---|---|
| feat/ | Product or engineering capability |
| fix/ | Defect correction |
| research/ | Experimental methods and comparisons |
| test/ | Evaluation and regression coverage |
| perf/ | Performance optimization |
| refactor/ | Internal restructuring |
| docs/ | Documentation |
| chore/ | Maintenance |
| security/ | Approved defensive changes |

Examples:

```text
feat/stance-classifier
feat/interactive-replay
research/exposure-stability
test/cross-platform-parity
perf/incremental-distribution
docs/engineering-handbook
```

Start from the latest agreed integration base.

For dependent branches, record the exact parent branch
and commit.

Do not silently include unrelated changes.

## 6. Development workflow

```mermaid
flowchart TD
    A["Claim task"] --> B["Confirm ownership"]
    B --> C["Agree on contract"]
    C --> D["Implement on isolated branch"]
    D --> E["Targeted verification"]
    E --> F["Draft pull request"]
    F --> G["CI and independent review"]
    G --> H{"Approved?"}
    H -->|No| D
    H -->|Yes| I["Controlled integration"]
    I --> J["Verify merged behavior"]
```

### Commit conventions

Use focused conventional commit messages.

```text
feat: add target-conditioned stance evaluation
fix: preserve missing parent context
test: verify exposure metrics with independent oracle
perf: reduce repeated ranking computation
docs: clarify interpretation and limitations
refactor: isolate shared observation validation
```

Avoid combining unrelated refactoring, feature work and
large documentation changes in one commit.

## 7. Shared contract changes

A shared contract change must identify:

- Existing behavior.
- Proposed behavior.
- Reason for change.
- Affected producers.
- Affected consumers.
- Compatibility implications.
- Migration procedure.
- Validation strategy.

Agree on a small input and output example before editing.

Preserve existing consumers until the migration is verified.

Use the [decision record template](docs/decisions/TEMPLATE.md)
for material cross-module decisions.

Do not change data semantics merely to simplify one
implementation.

## 8. Research contributions

Research changes should include:

- Research question.
- Prior method or baseline.
- Candidate method.
- Expected advantage.
- Evaluation dataset.
- Primary metric.
- Experimental configuration.
- Computational cost.
- Results.
- Counterexamples.
- Limitations.
- Reproduction instructions.

### Research integrity

- Keep evaluation answers separate from production logic.
- Preserve unfavorable results.
- Avoid selecting only successful examples.
- Document synthetic-data assumptions.
- Do not claim real-world performance from simulations.
- Do not claim novelty without relevant prior-art review.
- Retain the previous baseline for comparison.

A well-designed negative result is a valid contribution.

## 9. AI-assisted development

AI coding tools are permitted within applicable project
and competition requirements.

Contributors remain responsible for submitted work.

When using AI assistance:

- Provide the relevant objective and repository context.
- Check the actual source before accepting suggestions.
- Review generated code.
- Verify mathematical assumptions.
- Test relevant behavior.
- Understand important implementation decisions.
- Disclose meaningful AI assistance in the PR.

Do not:

- Paste credentials or private captures into external tools.
- Give multiple agents overlapping write responsibilities.
- Accept generated benchmark numbers without reproduction.
- Allow generated code to change evaluation answer keys.
- Present AI-generated claims as independently verified facts.

A contributor should be able to explain the code they submit.

## 10. Verification

Follow [TESTING.md](docs/TESTING.md).

Choose verification according to affected behavior.

For example:

- UI changes require relevant interaction checks.
- Model changes require fixed evaluation examples.
- Mathematical changes require independent expected values.
- Data contract changes require producer and consumer checks.
- Security changes require relevant negative tests.

Record exact commands and results.

Do not repeatedly execute unrelated expensive tests.

Do not weaken CI or existing regression coverage.

## 11. Pull request requirements

A material PR should contain:

```markdown
## Problem

## Proposed solution

## Scope

## Changed interfaces

## Verification

## Performance implications

## Security and privacy

## Known limitations

## Dependencies and merge order

## AI assistance

## Rollback
```

Include screenshots or recordings when they clarify a
user-facing change.

Use synthetic data in public artifacts.

Reviewers should inspect both implementation and evidence.

For shared contracts, obtain review from an affected consumer.

## 12. Integration and merge safety

Before merging:

1. Verify the target branch.
2. Review the complete effective diff.
3. Confirm the dependency chain.
4. Check unresolved review comments.
5. Confirm relevant CI results.
6. Check compatibility with the current integration base.
7. Confirm rollback is practical.
8. Obtain applicable human approval.

### Stacked pull requests

When one PR depends on another:

- Document the parent PR.
- Avoid applying the same changes twice.
- Recheck the diff after parent integration.
- Revalidate affected behavior after retargeting.
- Confirm that CI ran against the intended revision.

### Aggregate integration candidates

A combined integration branch may contain changes already
represented by individual PRs.

Choose one coordinated integration strategy.

Do not independently land both an aggregate change and
its constituent changes without comparing the resulting
history and effective file content.

After integration, verify behavior from the actual merged
commit.

The designated maintainer may squash merge after required
approval and checks.

## 13. Handling conflicts

When a conflict occurs:

- Confirm the last known working revision.
- Identify the affected contributors.
- Compare intended behavior.
- Preserve relevant changes from both sides.
- Resolve semantic conflicts before formatting differences.
- Run focused integration tests.
- Record the resolution.

Do not use destructive Git operations as a shortcut.

Do not discard another contributor's work without approval.

## 14. Daily handoff

Use the existing team coordination document, issue or PR
to record concise progress.

```markdown
Date:
Owner:
Task:
Branch:
Commit / PR:
Completed:
Changed files:
Interface changes:
Verification:
Known issues:
Dependencies:
Next action:
Reviewer needed:
```

Record what actually happened.

Do not report planned work as completed.

Avoid duplicating the same status across unnecessary files.

## 15. Release discipline

As the submission deadline approaches:

- Prioritize the complete demo flow.
- Freeze nonessential feature expansion.
- Resolve critical integration failures.
- Confirm reproducibility from a clean checkout.
- Confirm public documentation matches actual behavior.
- Verify benchmark and competition claims.
- Rehearse the demonstration.
- Prepare a backup recording.
- Preserve the last known working revision.

Follow [RELEASE.md](docs/RELEASE.md).

## 16. Definition of a good contribution

A good contribution makes Off-Thread easier to trust,
understand, reproduce, extend or experience.

A technically ambitious change should leave the project
more capable and easier to verify.
