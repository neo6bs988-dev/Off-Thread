# Reporting a security or privacy issue

Keep sensitive reports out of public issues, pull requests and screenshots.

## How to reach the maintainers

1. Open [Security](https://github.com/neo6bs988-dev/Off-Thread/security). If **Report a vulnerability** is available, use it for a private report.
2. If the button is missing, use an existing private team contact. If you have none, open a public issue titled “Private reporting contact requested” containing only a request for a private channel. Wait for the maintainer to provide one before sending details.

In private, include the affected extension, commit, browser version, expected behavior, observed impact and the smallest reproduction using synthetic data. Remove credentials, session identifiers, real comments, screenshots of students and identifying URLs. Do not access someone else's account or data to confirm a report.

## Scope and response

The current development branch is the triage target. Older snapshots have no maintenance commitment. Maintainers should acknowledge privately, reproduce with a synthetic fixture, agree on a fix and regression test, then coordinate disclosure. No response time is guaranteed.

## Extension permissions

At [d01591e](https://github.com/neo6bs988-dev/Off-Thread/tree/d01591e7b663c6db836b7fb0aeb55a8f8dc4a6da), all three manifests request `<all_urls>`, downloads, tabs and unlimited storage. YouTube also requests scripting. These are requested capabilities. They do not establish how often a permission is used.

Use a separate test profile and authorized examples. Review the relevant manifest before loading an extension. A change to permissions, host coverage, network requests, export fields or storage duration needs a rationale, a narrower alternative and a test of the affected workflow. See [data handling](docs/DATA_HANDLING.md).
