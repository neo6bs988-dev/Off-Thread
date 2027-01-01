# Three seats on a student council slide

Protocol frozen before measurement on #42. Synthetic inputs only. No training or user data.
Compare observed, replay greedy, minimum topic error alone and two lexicographic choices on exactly three seats. Preserve observed order inside chosen sets. Optimize only at depth three. No claim about other depths.

Use four-way stance TVD including unresolved. For each reviewed topic take absolute prefix prevalence error vs all rows, then average across active topics. Multi-label rows count once per topic. Minimize stance then topic error, or the reverse. For both break ties by fewer missing topics, then fewer pairs sharing any topic, then earliest indices. The latter is a repetition proxy only. Also show a coverage-first extreme. No single weighted winner.

Require agreement within 1e-12 against all ordered triples and a separate overlap calculation. Require zero lexicographic gap and no strict dominance on the first two axes for both priority choices. Preserve the bus failure. No default promotion. Check one resolved-label change on frozen orders. Benchmark four cases on equal depth with warmup, report added cost and process peak.