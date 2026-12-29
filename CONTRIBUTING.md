# Contributing to Off-Thread

Start with the [product walkthrough](README.md), [repository map](docs/ARCHITECTURE.md) and [security policy](SECURITY.md). Use the issue templates for ordinary bugs and proposals.

## One change per branch

1. Check the working tree and branch. Preserve unrelated work. Start from the team's latest agreed main commit.
2. Claim one outcome in an issue. Record the owner, reviewer, files, expected result and a counterexample. Branch names can use `feat/short-name`, `fix/short-name`, `research/hypothesis` or `docs/topic`.
3. Agree on a small input and output example before changing a shared schema. Identify every consumer. Keep old readers working until migration is verified.
4. Reproduce the failure or measure a baseline. Make a focused change and follow [testing guidance](docs/TESTING.md).
5. Open a pull request with commands, observed results, limitations and a rollback plan. Request review from a teammate outside the changed area. For shared contracts, involve an affected consumer.
6. After approval and required checks, the designated maintainer can squash merge. Verify the demo from the merged commit.

## Review responsibilities

| Area | Primary responsibility | Review question |
| --- | --- | --- |
| Integration and AI | Input contract, context, evidence, uncertainty | Can the interpretation be traced to a specific target? |
| Algorithms | Ranking, measurement, counterexamples | Does the result hold at other depths? |
| Capture | Platform adapters, storage, export | Which information was omitted or exposed? |
| Experience | Prediction, comparison, accessibility | Can a student see the answer too early? |

These describe responsibilities, not access permissions. Assign individuals per task. Use the [decision record](docs/decisions/TEMPLATE.md) for cross-module decisions.

## AI assistance

State which tools contributed, what they produced and what you checked yourself. Keep secrets, private captures and hidden answer keys out of prompts. Be prepared to explain the code and the limits of its evidence.

See the [team workflow](docs/TEAM_WORKFLOW.md) and [first integration task](docs/FIRST_INTEGRATION.md) before claiming an issue.
