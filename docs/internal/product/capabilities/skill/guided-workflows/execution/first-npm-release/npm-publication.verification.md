# npm 0.1.0 publication and registry verification

<!-- mdcomposer:meta
title: "npm 0.1.0 publication and registry verification"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Published result and authority

The owner explicitly requested publication of the reviewed npm package, completed npm web sign-in, enabled account 2FA and completed the publishing verification. The exact [verified candidate](release-candidate-handoff.verification.md) was published as [@worklogiq/stavel 0.1.0](https://www.npmjs.com/package/@worklogiq/stavel/v/0.1.0), publicly on https://registry.npmjs.org/, with latest pointing to 0.1.0. Registry time records publication at 2026-12-03T01:55:44.676Z, December 2 in the owner's America/Chicago timezone.

This completes the requested publication and bounded registry-install verification. It does not invent completion of previously unqualified managed-user/Claude discovery, automatic same-name precedence or GitHub diagram visual checks. The owner authorized publication after being shown those limits. No personal legacy-skill migration, main merge, Git tag/release creation, token generation, placeholder cleanup or unrelated dist-tag/access change was performed.

| Identity | Published and verified value |
| --- | --- |
| Source commit/tree | bae59302cf961609d0acfcee523c8549e8e878e6 / 7ecee0e8a888d517321778a0f41a5beeec477641 |
| Exact tarball SHA-256 | e28cffc94a6d0c334adc3bce2955d0bf370fa9d34b4072d2bf57b7f87e3357d9 |
| Registry SHA-1 | 250a1200dc3270931ceb16ae8f0fe35f510c214e |
| Registry integrity | sha512-4xhxTaLwKIwtKVL+yaK8QGZN1q13092/IUQvGbaDB8SZVXlX8Cg64f7KS1S6NrgSZtbUGZz7zSq6F9M9kXWe9Q== |
| Package contents | 427 files; 9,929,633 compressed bytes; 57,986,459 unpacked bytes |
| CLI SHA-256 | b2c470898e267492f1bfb04b8e6311b9ac36a0ae8368c54e3f9d06c3e6027066 |
| Complete skill manifest SHA-256 | a28527d0745835ae33e4f654c678ecb67367f234eb656aa044ce24be0ac820bc |

The immutable tarball remains .stavel/runtime/release-candidate2-0.1.0/worklogiq-stavel-0.1.0.tgz. It was published directly with --ignore-scripts --access public --tag latest and the explicit public registry, using the verified portable Node24.23.0/npm11.21.3. Its digest was checked immediately before publication. No source rebuild or prepack hook selected different bytes. The authenticated account's worklogiq owner role was verified before the upload; credential values and recovery codes were not inspected or recorded.

## Authentication and registry processing observations

The initial signed-in attempt was rejected with E403 because account 2FA was disabled. npm profile get of only the two-factor authentication field confirmed that state. The owner enabled auth-and-writes 2FA. A new preflight reconfirmed identity, organization ownership, unchanged artifact and absent 0.1.0, followed by a publication attempt with the owner's completed browser 2FA challenge.

The successful client exited zero and printed + @worklogiq/stavel@0.1.0. Its sanitized HTTP trace records the authentication challenge followed by PUT 202 Accepted. Initial registry verification correctly failed: public metadata showed only npm's 0.0.0-stage placeholder, and 0.1.0 returned 404. Staged-package queries returned an empty list. The intended version was not represented as installable during this interval, and no duplicate upload, version bump or guessed stage approval was attempted.

Later anonymous, cache-busted registry reads returned 0.1.0 with the expected integrity and latest tag. The actual registry tarball was then downloaded anonymously and its complete SHA-256 matched the approved artifact. This establishes the final result without guessing the internal reason for npm's processing delay. The first failed verification receipts remain preserved separately from the subsequent successful verification.

## Clean public-registry checks

The verification helper used a fresh workspace/cache, empty user/global npm configurations and a restricted child environment without inherited credential variables. It installed the explicit registry version into a temporary global prefix and intentionally as a local devDependency. The real user global prefix and personal skills were not changed by these checks.

All twelve actual verification commands exited zero:

- Anonymous registry metadata and tarball download; latest, integrity, SHA-1, file count and full tarball SHA-256 matched.
- Fresh global and local registry installation with lifecycle scripts disabled, and both actual generated Windows command shims.
- Read-only inspection from two unrelated repositories, each remaining empty without package dependencies or generated files.
- Public CommonJS/ESM root and rules APIs loaded with the expected public functions.
- Complete standalone export into a path containing spaces; all 113 payload hashes and the manifest matched, and the bundled runtime returned all fifteen expected rules from another directory.

These are actual registry-install checks. The prior 27-command init/update/refusal/removal and native Codex-project proofs still bind this same tarball by full-byte identity; those scenarios were not falsely described as new model/host calls during this registry check. Existing host qualification limits remain open, and canonical slice dependencies were not bypassed or marked complete to represent publication.

## Evidence and next work

The sanitized first rejection is .stavel/runtime/npm-publication-attempt-1.json. Authenticated preflight receipts are referenced by npm-publication-preflight.latest.json; npm's sanitized successful HTTP observations are publish-http-summary.json. Anonymous intermediate registry responses are public-registry-state-1796262862579.json and public-registry-state-1796262966386.json. No authentication challenge URLs or credential values are copied into this tracked record.

The successful registry-verification pointer is .stavel/runtime/published-stavel-verification.latest.json. Its fresh stavel-published-verification-rHsCOY workspace retains result.json and all twelve command stdout/stderr logs with digests. The earlier stavel-published-verification-x6iw1R failure remains unchanged. The verified candidate and all hosted/local source receipts remain where the candidate handoff records them.

The current publication request is complete. Remaining initiative work is the separately pending real-user skill migration/host qualification, signed-in Claude verification, bounded name-selection observations and GitHub-specific visual confirmation. Publishing does not fix the recorded Node20/Codex Windows path-resolution issue; the tested Node24 route and public troubleshooting remain applicable. Later reporting is separate from the already published bytes.
