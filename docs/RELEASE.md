# Release candidate review

Record the proposed commit, release owner and reviewer. Keep release actions separate from local validation.

- [ ] A teammate reproduced the documented setup from a clean checkout.
- [ ] Relevant tests and the [first integration](FIRST_INTEGRATION.md) passed on the same revision.
- [ ] The student flow was exercised on keyboard and mobile. Mock-only steps are identified.
- [ ] Missing context, reset, original-order restoration and an original-order win were checked.
- [ ] No raw captures, identifying details, credentials or private evaluation labels appear in the repository or demo.
- [ ] Extension permissions and data flows match the security guidance.
- [ ] The README distinguishes shipped features, synthetic experiments and proposed work.
- [ ] AI assistance, third-party sources and permissions were reviewed.
- [ ] Current official submission rules and all public links were checked by the release owner.
- [ ] The last working commit and rollback steps are recorded.

For each unchecked item record the owner, reason and next action. A required check marked blocked or untested prevents a ready verdict. Human approval is required before publishing or submitting.

## Demo evidence

Use the [event rubric](https://cosmohacks.devpost.com/) to prepare one continuous demonstration. Recheck the rules before submission.

| Criterion | Evidence to show |
| --- | --- |
| Creativity | Ask for a prediction, then move one objection into view while preserving the sample. |
| Functionality | Run prediction, reveal, replay, restore and reset on the candidate build. |
| Technical implementation | Trace c04 through the adapter and explain the depth-three TVD calculation and one counterexample. |
| Impact and theme fit | Explain the student decision and distinguish observed prediction error from any claim of improved learning. |
| Presentation | Show the working flow, describe how the team built it and identify synthetic inputs and remaining limits. |
