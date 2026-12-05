# Stavel 0.2.0 candidate qualification

<!-- mdcomposer:meta
title: Stavel 0.2.0 candidate qualification
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-04
-->

Source: user:2026-12-04:prepare-stavel-0.2.0. This record qualifies the prepared candidate for the later publication decision. The [accepted inputs](release-0-2-0-inputs.decision.md) close the outstanding Claude and Mermaid items by explicit owner acceptance. They do not claim a newly observed native agent session or GitHub browser render. The [feature qualification](release-0-2-0-feature.verification.md) and [proof recovery](release-0-2-0-proof-recovery.verification.md) retain earlier results and limitations.

## Frozen identity

- Package: @worklogiq/stavel@0.2.0; public npm registry; proposed latest tag.
- Source commit: baf03419b07a88780354dd18c54b7da98e82d87e, task branch feat/open-work-vibe. Main was not changed or merged.
- Archive: .stavel/runtime/release-0.2.0/final/worklogiq-stavel-0.2.0.tgz.
- SHA-256: cf6e1f287643fbadf5cfbdd1fcb41052edd8a39cd597b463432d6902eb6c8776.
- SHA-1: c568fb9627074e40e0e3f35190722cec6ec3c247.
- Integrity: sha512-d3+yL5ukYOBjXT9LJWmBzUyrrvQ4ahZIGcShifZvHKdU3iWR6nLDCG4pkteYCORYSoQi2M8rnt3MVONJtPXWeQ==.
- 673 regular files; 9810235 packed bytes; 52865887 unpacked bytes.

The archive was built with Node 24.23.0 and complete npm 10.8.2 after offline npm ci in a clean clone of that exact commit. Build and check passed; clean source status was verified. An earlier incomplete portable npm lacked node-gyp during clean npm ci; that environment failure is retained, and the successful retry used the complete installed npm without changing source or dependencies.

This verification and its packet/work reporting changes postdate the frozen source. They are intentionally not repacked into this candidate. Rebuilding or changing the archive requires new byte identity and affected qualification. Independently rebuilt CI archives validate the selected source; their platform-dependent tar hashes are not substituted for the frozen local archive.

## Actual final artifact checks

All 43 isolated installed-package commands passed their expected outcomes: 39 zero exits and four preserving refusal exits. Fresh global installation used offline mode, omitted dev dependencies and disabled install scripts. Local dependency installation was intentional. Two unrelated Python repositories completed first and repeat setup with preserved bytes and mtimes, without unsolicited project dependencies. Human and JSON status/help, effective config, inspection/progress, questions, check/managed-only check and doctor worked. Edited skill update refused without overwriting owner changes; removal/re-ensure, missing-plan refusal, dry-run absence, relocated complete export and installed ESM/CommonJS root/rules entrypoints passed. Native host observation is false and remains owner-accepted for personal verification/reopening.

Independent review found zero blocking findings. All 673 archive paths, headers, versions and installed file bytes were verified; no unsafe paths, duplicate/case-colliding names, symlinks, credential matches or forbidden local/test/vendor members were found. All 461 non-dist payloads byte-match Git blobs at the selected source; all 212 built payloads match the previously independently reviewed runtime/declaration bytes. All 204 declaration files have closed relative imports. The 121-file portable export has no private members or broken local links/fragments and preserves explicit catalog membership. Its final exported assets/manifest.json SHA-256 is 7eaa1c306745938a2583c5b0987d416e5f7caeda295a4d3b3dc1f20d6eb4c379. TASK is implemented and has no proposed qualifier; /stavel is documented for Claude Code, with $stavel or @stavel skill mentions for Codex. Public docs and actual command examples were independently reviewed. The earlier feature-artifact public-doc review fingerprint 7d08d4ff2ce01693980315604a4054f8cc59a46f7f6950303ab41c8fae1039ae is retained separately: final export membership is unchanged, twelve portable files differ only by normalized line endings and their manifest hashes reflect those exact bytes.

## Hosted matrix

Actual [GitHub Actions run 47423977372](https://github.com/worklogiq/stavel/actions/runs/47423977372) completed successfully against baf03419b07a88780354dd18c54b7da98e82d87e. All eight jobs passed installation, npm test, npm run check, pack dry-run and skill export; the selected Linux artifact upload passed. No job was waived or inferred from configuration.

| Matrix cell | Actual toolchain | Test result | Job |
| --- | --- | --- | --- |
| ubuntu-latest, 26 | node: v26.13.1; npm: 11.20.0 |  | success |
| windows-latest, 20 | node: v20.20.2; npm: 10.8.2 | tests 542; pass 541; fail 0; skipped 1 | success |
| ubuntu-latest, 24 | node: v24.22.3; npm: 11.19.1 |  | success |
| windows-latest, 24 | node: v24.22.3; npm: 11.19.1 |  | success |
| ubuntu-latest, 20 | node: v20.20.2; npm: 10.8.2 | tests 542; pass 541; fail 0; skipped 1 | success |
| windows-latest, 22 | node: v22.23.5; npm: 10.9.9 | tests 542; pass 541; fail 0; skipped 1 | success |
| windows-latest, 26 | node: v26.14.0; npm: 11.21.3 |  | success |
| ubuntu-latest, 22 | node: v22.23.5; npm: 10.9.9 | tests 542; pass 541; fail 0; skipped 1 | success |

Each job ran 542 tests, with 541 passes, zero failures and one explicit platform skip. Linux skips the Windows protected-branch case-alias check; Windows skips the unreadable-package permission check. Prior full-suite failures and their corrections remain in the feature evidence; no timeout or assertion was relaxed. Forty existing test/tooling lint allowances remain in the explicit local ratchet. Production sources meet the selected file/line limits.

## Publication handoff

The exact frozen tar passed npm publish --dry-run --ignore-scripts --access public --tag latest against https://registry.npmjs.org/, using empty isolated npm config and no credential environment. It reported @worklogiq/stavel@0.2.0 with 673 files and left the digest unchanged. This proves packaging preflight, not authenticated publish rights. The chosen later path is authenticated manual publication of this exact tar after explicit approval. Read-only npm whoami returned 401 Unauthorized: npm login/authentication must be refreshed before that step. No npm upload, registry tag mutation, Git release/tag, merge or main write occurred. rel-04 remains planned and the release work item remains active until publication and registry verification actually succeed.

## Retained receipts

The following ignored local receipts retain commands, exact results and source/artifact identity; these hashes bind the reviewed observations. Hosted logs additionally retain per-job raw digests and actual step outcomes.

- .stavel/runtime/release-0.2.0/final-candidate.json; SHA-256 46bb7bd4c4c2a2f4b9be25c28da95c34152c8191b577105f458087b72d34470c.
- .stavel/runtime/release-0.2.0/final-qualification.json; SHA-256 21096d70acf99e2711864f2746abd9464ec6e3790ed3018030ea3e38d8b6b937.
- .stavel/runtime/release-0.2.0/final-independent-review.json; SHA-256 1c0e505a24c39c36b30d869f8a894fa357affb0df6b5458c1feb360b91d13c13.
- .stavel/runtime/release-0.2.0/public-doc-review.json; SHA-256 748c15a58fc3ffd7b4fb7803fd5438ce0444d37538b94a219479228a71902e30.
- .stavel/runtime/release-0.2.0/publish-dry-run.json; SHA-256 87313b964d87a7fe3ef357cd7eab548ef8878428ed73ff36dcf591d92d005749.
- .stavel/runtime/release-0.2.0/ci-logs/review.json; SHA-256 6531937051bf1459949dc07a1965dda539a7351ba8a85de3b03970fa491fa1d8.
