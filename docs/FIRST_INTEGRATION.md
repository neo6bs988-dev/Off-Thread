# First integration · read three comments

**Goal.** One student can predict a count, see the observed distribution, replay the same comments and restore the source order without credentials or an external model.

## First PR after documentation

Compare existing local work before adding code. Commit a reviewed synthetic input and independent tests for the [contract](CONTRACT.md). Have a reviewer compute and freeze expected values independently before running the implementation. Compare its actual output against those values. Never import the expected answer into the application. No live collection is needed.

| ID in source order | Stance |
| --- | --- |
| c01, c02, c03 | support |
| c04 | oppose |
| c05 | neutral |
| c06 | support |
| c07 | oppose |
| c08 | unresolved |
| c09 | oppose |
| c10 | unresolved |
| c11, c12 | support |

Give c01 and c02 identical text but different IDs. The first objection concerns family contact. Use the exact target and c04 text from [proposal-1](../README.md#proposed-interchange-contract). This public example is a regression case, not a holdout.

## Walkthrough

1. C supplies the normalized input. A freezes labels and gives D the first three texts. No answer appears in labels, tooltips or accessibility text.
2. Enter 9 as the predicted number supporting the policy. Reveal 6 of 12, an absolute error of 3. Show 6 of 10 among resolved comments and the unresolved range of 6 to 8 of 12.
3. B computes the replay. At depth three, c01, c04, c02 replace c01, c02, c03. TVD drops from 50% to 25%. Preserve the wording and all 12 IDs.
4. D shows both orders at the same depth. At depth 12 both distances are zero. Restore the original order, reset and confirm that no prediction carries over.
5. A records the tested commit, exact commands, browser results and remaining gaps. Each consumer confirms the input it actually received.

After this path works, try a second unseen synthetic case and an original-order win. Log separate failures for normalization, labelling, measurement and display. Defer model and platform expansion until the core path is repeatable.
