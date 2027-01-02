# OT-ML-003 · Topic candidates

Node 24, no dependencies. Run from repository root.

    node --test experiments/topics/candidates.test.js
    node experiments/topics/candidates.js < synthetic-input.json

Create synthetic-input.json outside the tracked tree and adjust the redirect path accordingly.
Example input with one ordered sample and embedding space:

    {"depth":3,"rows":[{"id":"a","text":"bus time","vector":[1,0]},{"id":"b","text":"bus stop","vector":[1,0]},{"id":"c","text":"bus cost","vector":[1,0]},{"id":"d","text":"meal cost","vector":[0,1]},{"id":"e","text":"meal menu","vector":[0,1]},{"id":"f","text":"other","vector":[-1,0]}]}

Expected: bus 3/6 (3/3 prefix), meal 2/6 (0/3), unresolved 1/6. Preserve source order, unique IDs and a single known discussion. This experiment requires precomputed vectors. Raw captures are not input. Keep real data, outputs and vectors private.

Average linkage merges by cosine distance. Equal distances favor earlier inputs. Search cuts from 2 to ceil(2 sqrt(n)), merging exact ties at zero distance first. Prefer cuts with no component over half the sample. Within that tier maximize mean silhouette (singletons count zero), preferring fewer groups on ties. The majority guard addresses the outlier split counterexample in the tests but can split a genuine majority. If unavoidable, dominant is true. Inspect rather than publish inferred topics. At most 300 rows due to cubic work.

Singleton IDs remain in both denominators as unresolved when present. Gap is prefix share minus full share. Topic margin is mean silhouette, not probability. The representative minimizes average distance with original order breaking ties. Names are up to two repeated terms ranked by within-group document count times smoothed inverse document frequency; ties favor first appearance. Null means no repeated term. Korean suffix heuristics can misread words. A missing cluster does not prove a missing argument, stance or exposure effect. No ranking or classification changes.
