[RELEASE.md](https://github.com/user-attachments/files/37048999/RELEASE.md)
# Off-Thread | Release and submission

**Release decision.** Can a judge open the submitted code and video, reproduce the central experience, understand what the team built and distinguish measured behavior from proposals?

[Integration](FIRST_INTEGRATION.md) · [Testing](TESTING.md) · [Data handling](DATA_HANDLING.md) · [ML evaluation](ML_EVALUATION.md) · [Security](../SECURITY.md)

A release candidate is a named revision with evidence. This checklist does not authorize publication, submission, deployment or changes to shared branches.

## 1. Official requirements

Reference snapshot checked on 2026-12-31. Recheck the [official rules](https://www.cosmohacks.com/rules.html), [judging rubric](https://www.cosmohacks.com/judging.html) and organizer submission instructions before the final handoff. Record any change, its source and the owner handling it.

| Requirement | Evidence the release owner checks |
|---|---|
| Eligibility | One to four students, same division, one team and one final entry per participant. Check the event's age or enrollment criteria privately. |
| Theme | Identify the student or community decision the exercise addresses. |
| Build period | Team work created within the event window, December 19, 2026 at 10:00 CST through January 18, 2027 at 16:00 CST. Identify prior tools, dependencies and reused assets. |
| Repository | One public GitHub repository containing the project code. Confirm access while signed out. |
| Demonstration | Accessible 2–3 minute video showing the project working. Check playback, duration, sound and sharing permissions as a signed-out viewer. |
| AI | Name tools actually used, describe assistance and explain team verification and technical decisions. |
| Deadline | January 18, 2027 at 16:00 CST, 22:00 UTC, **January 19 at 07:00 KST**. Registration and final submission close then. Versions lock for judging. |

Workshop bonuses are separate from the 100-point base. Organizers award three points per verified workshop per team for the division ranking. Follow the official form and time-zone exception instructions. Keep attendance evidence private. Do not count unconfirmed points.

## 2. Separate decisions

| State | Required evidence | Allowed next action |
|---|---|---|
| DEVELOPMENT | Known base, bounded task, owner and a reproducible acceptance check | Isolated implementation and testing |
| INTEGRATION CANDIDATE | Named dependent heads, contract compatibility and focused results | Review the combined revision |
| RELEASE CANDIDATE | Selected scope, exact SHA, clean build instructions and a fallback | Independent reproduction and recording |
| READY FOR APPROVAL | All required checks passed on matching artifacts, no unresolved blocker | Present evidence to the release owner |
| APPROVED | Explicit approval for named artifacts and the requested external action | Perform only that authorized action |
| SUBMITTED | Verified receipt, timestamp, URLs and final revision | Preserve evidence and respect the event lock |

Record HOLD for any failed required gate. BLOCKED, PARTIAL and NOT_TESTED cannot satisfy it. A research lane may be removed from scope if no shipped behavior or claim depends on it. Amend the README and video accordingly. Never omit a failing required check to obtain a green report.

## 3. Candidate identity

Create one record per candidate in the existing PR or private release log. Keep credentials and personal eligibility details out of it.

```text
Candidate / release owner / independent reviewer
Repository URL / full commit SHA / branch / base SHA
Included PRs and dependencies / excluded experimental surfaces
CI job URL / event / tested SHA / result
Runtime versions / browser and viewport / exact startup path
Fixture and label version / comparison method / expected counts
Evidence paths / known limitations / approved claims
Video URL / duration / version / recorded SHA / signed-out inspection
Last verified fallback SHA / restoration steps / recovery owner
External action requested / approver / decision / time and zone
Submission receipt / final URL / final access check
```

A PR test merge can differ from its head and the final main commit. Compare the included tree, workflow and artifact inputs. Re-run affected checks after each change and require final evidence for the selected candidate. Never attribute an earlier green run to an untested combination.

## 4. Release gates

### G1 · Reproducibility

- [ ] A teammate starts from a clean checkout of the named SHA with documented dependencies.
- [ ] The exact commands in [testing](TESTING.md) and the full verification workflow pass. Confirm no skipped downstream stage after an earlier failure.
- [ ] Follow the README as written. Verify every relative path, case-sensitive filename, table, diagram and setup command in the submitted revision.
- [ ] The advertised offline exercise works without a credential, external model, extension or live collection.
- [ ] Every advertised optional lane has its own startup instructions, dependencies and evidence. Draft-only code is identified as such.

### G2 · Student experience

- [ ] Complete [first integration](FIRST_INTEGRATION.md) with keyboard and narrow viewport. Inspect focus, readable labels, error recovery and reset.
- [ ] Confirm no early answer, no duplicate submission, correct denominator, stable IDs and exact restoration.
- [ ] Show an adverse case or a tie alongside the successful comparison. Confirm any label simulation is temporary and clearly identified.
- [ ] Test the fallback path with optional inference and live capture unavailable. A recording used for recovery is identified as a recording.

### G3 · Data, safety and rights

- [ ] Review tracked files, relevant history, artifacts, screenshots, logs and video frames for raw captures, student identifiers, private labels, notifications, tokens and account details.
- [ ] Verify permissions and provenance for code, fonts, images, data and other third-party material. Preserve required notices.
- [ ] Use approved synthetic material for the public path. Check local viewer exports and downloaded HTML separately from extension storage.
- [ ] Review any extension permission change and actual outbound data flow against [data handling](DATA_HANDLING.md).
- [ ] If exposure is suspected, pause publication, notify the responsible owner privately and follow [security guidance](../SECURITY.md). A later file deletion alone cannot establish remediation.

### G4 · Technical and scientific claims

| Proposed statement | Evidence required | Permitted fallback |
|---|---|---|
| The alternative is closer in this example | Same population and k, both TVDs and named method | Show raw counts and say which order is closer |
| A single edit can reverse this comparison | Fixed permutation, permitted edit and independent recount | Identify it as a synthetic sensitivity example |
| A ranking method improves average TVD | Reproduced benchmark, comparator, denominator and adverse cases | State only the tested composition range |
| The classifier generalizes | Approved unseen groups, baseline, coverage, calibration and uncertainty | Identify manual labels or experimental predictions |
| Students learn from the exercise | Approved study with defined outcomes and appropriate comparison | Describe the intended learning activity |
| An interactive feature ships | Accessible path on the submitted revision and witnessed execution | Label as prototype or omit from the video |

Do not equate a change in TVD with a change in beliefs. Avoid claims that the captured discussion represents all students, that a ranking is universally fair or that a sensitivity witness proves an annotation error.

### G5 · Submission access

- [ ] Open the public repository and actual video URL signed out, ideally on a second device. Check that links do not point to a local file, editor-only preview, private branch or expiring session.
- [ ] Verify actual video duration is inside 2–3 minutes. Check audio, captions, readable text and the absence of sensitive captures.
- [ ] Verify team division, originality, attribution, AI disclosure, submission fields and deadline against current organizer instructions.
- [ ] Confirm the release owner has approved the exact submission and has enough time to correct access problems.
- [ ] After authorized submission, verify the receipt and public links. Preserve the recorded version. Do not assume a post-deadline change will be judged.

## 5. Demonstration plan · target 150 seconds

| Time | Show | What the viewer can check |
|---|---|---|
| 0–15 s | A lunch-policy discussion and three supportive comments | Why a student might overestimate agreement |
| 15–35 s | Predict nine supporters before reveal | The estimate is made before the answer |
| 35–60 s | Reveal six of twelve and six of ten resolved | The denominator changes the interpretation |
| 60–85 s | Replay and trace c04 from fourth to second | The comments stay the same as the depth-three TVD changes |
| 85–110 s | Demonstrate a verified reversal, tie or adverse example | The team can explain a limitation |
| 110–135 s | Show the exact calculation, test or source evidence and briefly explain AI assistance | The method and team decisions are inspectable |
| 135–150 s | Restore the original order and ask what the student would inspect next | The experience supports a practical community decision |

If the reversal interaction is not shipped, use the verified manual comparison or an explicitly labeled calculation. Do not simulate a working control in the recording. Rehearse one path without switching to an unrelated research branch.

## 6. Judge evidence and team rehearsal

Each category carries up to 20 points. The official tie order prioritizes impact and theme fit, functionality, then technical implementation. Use the following checks as a rehearsal guide. Scores remain the judges' decision.

| Criterion | Question a teammate must answer | Evidence |
|---|---|---|
| Creativity | What can the student test themselves? | A controlled change of order or interpretation |
| Functionality | Can another person complete and repeat the exercise? | Independent clean run and visible reset |
| Technical implementation | Why did c04 move, and when does the method lose? | Category deficit, queue order, TVD and counterexample |
| Impact and theme fit | What decision does this help a student or council make? | Concrete school scenario and limits on generalization |
| Presentation | Can a viewer reproduce the claim from what is shown? | Working path, explicit units, short explanation and public link |

Each contributor should explain one design decision, one failure, one test and one limitation. Describe which AI tools helped with design, code, research, testing or documentation, what the team changed, and how it checked the result. Distinguish development tools from models running inside the product.

## 7. Freeze and recovery

Suggested internal schedule, separate from competition rules:

- T−48 h · Choose a release candidate and last known working fallback. Resolve submission access and rights questions.
- T−24 h · Freeze feature scope. Complete independent reproduction and record the demonstration.
- T−6 h · Verify signed-out links, disclosure, eligibility and all required fields. Aim to submit with an access-repair buffer after approval.
- T−2 h · Confirm receipt and access. Make only authorized essential corrections, then repeat affected gates.

If a candidate fails, identify the first broken boundary. Prefer a verified previously recorded revision when time is short. Restore in an isolated checkout, rerun the relevant path and confirm that the README and video match. Never discard a teammate's changes or rewrite shared history as a recovery shortcut.

If the primary network path fails, use the verified local synthetic exercise. If a model fails, identify the fallback explicitly. If the video cannot be opened, fix sharing or use an approved alternate and verify it signed out. If the deadline has passed, follow organizer instructions and preserve the submission record.

**Final verdict.** Record READY FOR APPROVAL or HOLD with the specific failed gate, owner, remaining action and last safe fallback. Record SUBMITTED only after observing confirmation.
