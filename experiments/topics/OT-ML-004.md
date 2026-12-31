# OT-ML-004 · Consensus and grounded descriptions

This standalone Node 24 experiment consumes ordered rows with one aligned cluster assignment per run. It does not read raw exports, fit a model or change the ranking engine. Keep private inputs and outputs outside Git.

Run from the repository root:

    node --test experiments/topics/consensus.test.js
    node experiments/topics/consensus.js < synthetic.json

Synthetic input:

    {"rows":[{"id":"a","text":"통학 거리","labels":[0,1,2]},{"id":"b","text":"등교 시간","labels":[0,1,2]},{"id":"c","text":"급식 메뉴","labels":[1,0,3]}],"rules":[{"name":"통학 시간과 거리에 관한 언급","terms":["통학","등교"]}]}

Expect one group (a, b), minimum agreement 1, two supporting IDs and unresolved c. Numeric labels must be nonnegative integers, unique only within the meaning of a run. The same column must represent the same run across all rows. Use at least two runs, unique IDs and at most 300 rows. Reject noise labels such as -1 rather than grouping them.

For each pair count the fraction of runs assigning the same label. Process pairs by decreasing fraction, then input order. Only merge when every cross-pair reaches threshold (default 0.6). This greedy rule can fragment topics. Unresolved singleton IDs stay in the denominator. Results depend on tie order. Agreement measures repeatability, not accuracy.

Names are supplied templates. At least two distinct comments and two thirds of the group must contain a literal supporting term. Zero or multiple qualifying rules yield a null name. A keyword can occur in a denial or quotation. Review the source before interpreting any name. Repeated names do not imply equivalent groups.

Local evaluation recipe: L2-normalize one embedding set at a time, fit scikit-learn 1.8 KMeans with 20 initializations per run, k in 15, 25, 35 and seeds 0, 1, 2, 3, 7. Compare thresholds 0.5 through 0.8 in steps of 0.1. For a sensitivity check omit each seed across all k values in turn, then average pairwise adjusted Rand indices over the five outputs with a distinct label for each singleton. These subsets overlap. Do not interpret agreement as independent replication. The synthetic CI checks grouping and evidence rules only.
