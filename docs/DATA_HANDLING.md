# Data handling for contributors

This document describes an internal development practice. It does not certify anonymization, platform permission or legal compliance.

- Prefer hand-written synthetic examples. Record the source category, capture coverage and permitted use before working with any real sample.
- Keep real exports, browser profiles, screenshots, cookies, handles, keys and private logs outside the repository. Inspect the staged diff and attachments before sharing.
- Extension records are stored in local IndexedDB. Downloads are separate copies. Removing an in-browser record cannot be assumed to remove downloaded files.
- Check visible text, URLs, metadata and image pixels before sharing. A pseudonym alone cannot remove identifying context.
- Use only approved retention periods. Remove test data when no longer needed using the agreed process. Report accidental exposure via [SECURITY.md](../SECURITY.md).
- Keep evaluation answer keys separate from runner inputs. Document the label version, target, missing parents and unresolved records. Never silently discard difficult examples.
