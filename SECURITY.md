# Off-Thread Security and Responsible Data Handling

Off-Thread processes discussion content, imported data,
experimental annotations and analytical results.

Protecting participants, contributors, credentials and
evaluation integrity is a core engineering responsibility.

This document describes security expectations and reporting
procedures.

It does not establish a formal security certification or
guarantee that every proposed control is implemented.

## 1. Reporting a security or privacy issue

Keep sensitive reports out of public issues, pull requests,
screenshots and public discussions.

### Private reporting

1. Open the repository's
   [Security page](https://github.com/neo6bs988-dev/Off-Thread/security).
2. If **Report a vulnerability** is available, use it.
3. Otherwise, use an existing private team contact.
4. If no private contact is available, open a public issue
   titled `Private reporting contact requested`.
5. Include only a request for a private communication channel.

Wait for a maintainer to provide a private channel before
sending sensitive details.

### Information to include privately

Where appropriate, provide:

- Affected component.
- Repository commit or version.
- Browser or runtime version.
- Expected behavior.
- Observed behavior.
- Potential impact.
- Minimal reproduction using synthetic data.
- Relevant configuration.

Remove:

- Credentials.
- Session identifiers.
- Real comments.
- Private exports.
- Identifying URLs.
- Screenshots containing personal information.
- Student or participant identities.

Do not access another person's account, device or data
to confirm a report.

## 2. Scope and response

The current development branch is the primary triage target.

Older snapshots have no guaranteed maintenance commitment.

Maintainers should:

1. Acknowledge the report privately.
2. Assess affected components and potential impact.
3. Reproduce safely using synthetic examples.
4. Identify the responsible boundary.
5. Prepare a focused correction.
6. Add relevant regression coverage.
7. Verify the correction.
8. Coordinate disclosure where appropriate.

No response time is guaranteed.

## 3. Protected assets

Protect the following assets:

| Asset | Examples |
|---|---|
| Credentials | API keys, tokens, private keys |
| Personal information | Usernames, identifiers and identifying URLs |
| Source observations | Captured comments, transcripts and exports |
| Browser state | Cookies, sessions and local profiles |
| Research data | Unpublished annotations and restricted datasets |
| Evaluation integrity | Held-out examples and answer keys |
| Model artifacts | Restricted checkpoints and private configurations |
| Development infrastructure | Repository permissions, CI and secrets |

Use the minimum information necessary for the intended task.

## 4. Trust boundaries

Treat external content as untrusted until validated.

This includes:

- Social media text.
- Imported JSON and CSV files.
- Browser DOM content.
- Third-party API responses.
- External documentation.
- Retrieved research material.
- Model-generated text.
- AI tool output.
- Downloaded datasets.
- Third-party scripts and configurations.

Information contained in these sources must not independently
authorize execution, publication or access to protected data.

## 5. Input validation

Validate inputs before analysis or transformation.

Relevant controls include:

- Supported schema versions.
- Expected types and required fields.
- Valid category values.
- Finite numbers.
- Safe integer ranges.
- Unique identifiers.
- Valid discussion membership.
- Valid parent relationships.
- Valid observation order.
- Valid evidence offsets.
- Valid prediction distributions.
- Explicit resource limits.

Reject invalid inputs predictably.

Avoid silent truncation, silent record loss and fabricated
fallback values.

Where appropriate, distinguish:

- Invalid input.
- Missing information.
- Unsupported format.
- Incomplete capture.
- Resource limit.
- Unavailable analysis.

## 6. Resource safety

Bound expensive operations according to their intended use.

Consider:

- File size before parsing.
- Number of comments.
- Total text length.
- Individual text length.
- Number of references.
- Evidence span count.
- Graph traversal depth.
- Analysis workload.
- Simulation budget.
- Returned result size.

Avoid uncontrolled recursion and unbounded enumeration.

A resource limit must be reported accurately.

An incomplete analysis must not be displayed as an exact
or complete result.

## 7. Browser extension security

At the historical snapshot
[d01591e](https://github.com/neo6bs988-dev/Off-Thread/tree/d01591e7b663c6db836b7fb0aeb55a8f8dc4a6da),
all three extension manifests requested `<all_urls>`,
downloads, tabs and unlimited storage.

The YouTube extension also requested scripting.

These are requested capabilities. They do not establish
how frequently a permission is exercised.

Review the current manifest before loading an extension.

Use a separate test browser profile and authorized examples.

Any material change to the following requires review:

- Host permissions.
- Browser API permissions.
- Content script scope.
- Network destinations.
- Export fields.
- Storage duration.
- Background execution.
- Access to page content.

For each change, document:

1. Required functionality.
2. Requested permission.
3. Narrower alternatives.
4. Expected data flow.
5. Relevant verification.
6. Rollback procedure.

Prefer the narrowest practical permission scope.

Do not bypass platform protections or access restrictions.

## 8. Privacy and data governance

Prefer synthetic data for development, testing,
public examples and reproducible demonstrations.

Keep private captures outside version control.

Do not assume that publicly visible content is unrestricted
for reuse, training, redistribution or publication.

Do not infer unrestricted permission from anonymization.

Remove unnecessary personal information.

Preserve source and usage provenance when appropriate.

Distinguish:

- Data access.
- Local analysis permission.
- Storage permission.
- Model training permission.
- Redistribution permission.
- Public release permission.

Confirm applicable usage requirements before expanding
the purpose of a dataset.

See [Data handling](docs/DATA_HANDLING.md).

## 9. AI and LLM security

Imported discussion content is data.

It must not control:

- System instructions.
- Tool permissions.
- File access.
- Repository operations.
- Network destinations.
- Secrets.
- External actions.

Separate trusted instructions from retrieved or imported
content.

For model-assisted functionality:

- Minimize data sent to external services.
- Validate structured outputs.
- Restrict tools to their required responsibilities.
- Preserve explicit input and output contracts.
- Isolate credentials from model-visible content.
- Require appropriate approval for external effects.
- Define safe failure and fallback behavior.

Do not use model-generated text as executable code,
shell commands or authorization.

Do not automatically accept model-generated evidence.

## 10. Prediction and evaluation integrity

Keep the following separate:

- Original observations.
- Human annotations.
- Model predictions.
- Experimental assumptions.
- Simulated corrections.
- Evaluation answer keys.

Validate references to input revisions and targets.

Prevent stale annotations from being applied to changed
observations.

Do not expose hidden evaluation answers to production
decision policies.

Avoid:

- Training and evaluation leakage.
- Duplicate examples across protected splits.
- Answer-key contamination.
- Undocumented metric changes.
- Selective removal of unfavorable results.
- Presentation of synthetic results as real-world evidence.

A failed evaluation is an engineering finding.

Preserve its evidence.

## 11. Model and dependency supply chain

Before introducing a new dependency or model, consider:

- Source and maintainer.
- License.
- Required permissions.
- Version and revision.
- Compatibility.
- Installation behavior.
- Network requirements.
- Data transmission.
- Security implications.
- Maintenance burden.
- Removal and rollback.

Prefer reviewed and version-pinned dependencies.

Preserve dependency lockfiles.

Avoid automatically executing code from downloaded model
repositories or untrusted serialized objects.

Review any requirement for remote code execution separately.

Do not introduce an external dependency solely for a
minor convenience available through existing tooling.

## 12. Secrets management

Never commit:

- API keys.
- Passwords.
- Access tokens.
- Private keys.
- Browser authentication state.
- Service credentials.
- Private environment configuration.

Use appropriate local environment configuration or
authorized secret-management services.

Example configuration files must contain placeholders only.

Do not expose secrets in:

- Console logs.
- Screenshots.
- Model prompts.
- CI output.
- Error messages.
- Public issues.
- Pull request descriptions.

If credential exposure is suspected:

1. Stop the affected operation.
2. Notify the responsible maintainer privately.
3. Revoke or rotate affected credentials through an
   authorized account.
4. Assess the exposure scope.
5. Review affected artifacts and history.
6. Apply an appropriate correction.
7. Verify recovery before resuming affected operations.

Deleting a visible file alone does not resolve credential
exposure.

## 13. GitHub and CI security

Use least-privilege repository and workflow permissions.

Avoid unnecessary write access.

Review:

- Workflow triggers.
- Token permissions.
- Third-party actions.
- External network access.
- Secret availability.
- Artifact publication.
- Untrusted contribution boundaries.

Prefer immutable action references where practical.

Do not weaken required checks merely to make CI succeed.

Do not expose private datasets through public CI.

Verify that reported checks correspond to the intended
commit or pull request revision.

## 14. Logging and diagnostics

Prefer structured, minimal diagnostics.

Useful fields may include:

- Error category.
- Component.
- Schema version.
- Logical record position.
- Operation name.
- Safe status code.
- Aggregate counts.

Avoid logging raw private text or sensitive source keys.

Error messages should help contributors identify a failure
without exposing unnecessary information.

Use synthetic examples when sharing diagnostic evidence.

## 15. Incident response

Pause the affected workflow when there is evidence of:

- Credential exposure.
- Unexpected data transmission.
- Unauthorized repository modification.
- Personal information disclosure.
- Significant data corruption.
- Unreliable evaluation results.
- Compromised release artifacts.

Preserve relevant evidence securely.

Identify the last known working revision.

Coordinate corrections with the affected owner.

Verify recovery before resuming the affected operation.

Do not perform destructive cleanup without appropriate
authorization.

## 16. Responsible communication

Do not describe Off-Thread as:

- A certified secure system.
- A verified measure of population opinion.
- A guaranteed detector of misinformation.
- A definitive predictor of human beliefs.
- A validated educational intervention without studies.
- An independently proven superior AI model without evidence.

Communicate the actual capabilities, assumptions,
limitations and verification status.

## 17. Security review checklist

Before publishing a material change, confirm:

- [ ] No credentials are included.
- [ ] No private source data is included.
- [ ] Input validation is appropriate.
- [ ] Computational limits are defined where necessary.
- [ ] New permissions have been reviewed.
- [ ] New dependencies have been reviewed.
- [ ] Imported content remains untrusted.
- [ ] Logging avoids sensitive content.
- [ ] Evaluation integrity is preserved.
- [ ] Existing protections remain intact.
- [ ] Relevant security checks have been performed.
- [ ] Remaining limitations are disclosed.

Security is a continuous engineering responsibility
throughout development and release.
