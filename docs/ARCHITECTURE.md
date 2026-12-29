# Repository map

The [README](../README.md) explains the student exercise. This map covers the public tree at d01591e. Check current files before changing the architecture.

| Entry point | Purpose |
| --- | --- |
| [Instagram](../instagram-capture-demo/README.md) | Post, slide and comment capture |
| [Reddit](../reddit-capture-demo/README.md) | Nested discussion and reply context |
| [YouTube](../youtube-capture-demo/README.md) | Video context, transcripts and comments |
| [Validation](TESTING.md) | Extension checks and separate ranking experiment |
| [Data handling](DATA_HANDLING.md) | Fixture, storage and export boundaries |

Each extension has its own manifest, content scripts, background worker, shared schema and storage, viewer and tests. Preserve these paths while the demos remain independently loadable.

```mermaid
flowchart TD
    A["Instagram"] --> D["Per-extension storage and viewer"]
    B["Reddit"] --> D
    C["YouTube"] --> D
    D --> E["Platform JSON exports"]
    E -.-> F["Proposed validation and normalization"]
    F -.-> G["Prepared sample for local analysis"]
    G -.-> H["Prediction, reveal and replay"]
```

Dashed edges describe the integration target. A shared importer must demonstrate that each platform fixture retains stable identifiers, original position, missing context and capture coverage. Show one round trip through prediction, reveal and restore before advertising end-to-end integration.

## Where future work belongs

Keep platform-specific extraction in its extension. Introduce a shared contract when two consumers agree on a tested record. Add ranking and interpretation modules behind that boundary as their source lands. Keep evaluation independent of the UI. Avoid creating empty app or package directories ahead of working code.

## Evidence at d01591e

| Status | What the evidence supports |
| --- | --- |
| IMPLEMENTED | Three extension trees contain capture code, IndexedDB storage, export logic and Node tests. |
| TEAM_REPORTED | The README describes a separate Korean analysis prototype. Its source is absent here. |
| EXPERIMENTAL | The [Python comparison](../README.md#reproduce) measures exposure on synthetic count vectors. |
| PROPOSED | The [adapter and replay contract](CONTRACT.md) and student session still need an integrated test. |
| NOT_VERIFIED | Live platform compatibility, classroom learning gains and classification accuracy require separate evidence. |

Inspect each extension's `src/shared/schema.js` before mapping records. Instagram and YouTube expose `commentKey`. Reddit also carries `commentId`. Treat missing or colliding keys as validation failures until the adapter can demonstrate stable identity.
