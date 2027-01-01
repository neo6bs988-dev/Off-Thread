# OT-ML-006 · Predict a topic share

Run from the repository root with Node 24.

    node --test experiments/topics/exercise.test.js
    node experiments/topics/build-exercise.js > demo.html

Open demo.html locally. Read three comments, move the slider, reveal the sample share and inspect evidence. Replay interleaves the two halves to illustrate order sensitivity while keeping membership fixed. Reset returns to the synthetic example.

Only synthetic examples belong in Git. File import is local and uses literal matching on top-level comments. Never commit an imported file or an HTML build containing private data. The reveal is a UI interaction, not a secure assessment. Positions represent input order, not verified exposure. A topic mention does not imply stance or establish causal bias.
