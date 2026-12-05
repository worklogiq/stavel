# Stavel 0.2.0 unscoped qualification and npm rejection

<!-- mdcomposer:meta
title: Stavel 0.2.0 unscoped qualification and npm rejection
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-04
-->

This verification records a qualified candidate and an actual failed publication, not a completed release. Source: user:2026-12-04:publish-unscoped-stavel. The [unscoped-name decision](unscoped-package-name.decision.md) owns the selected name and conditional old-package deprecation. The owner authorized commit/push/PR/merge/publication and completed npm login. The account dakota-menulogiq authenticated successfully and has read-write access to the existing scoped package; that did not establish first-publication acceptance of the new name.

## Merged source and frozen candidate

[PR #2](https://github.com/worklogiq/stavel/pull/2) merged head 704f1e891b0fa7160703a289fef4ae2f3755cd27 as 9e064764d072ace3cd3984f00668c7f35bf2f5f4. Git tree equality confirmed the merge introduced no changes to the qualified head. No Git guard bypass was used.

- Package: stavel@0.2.0; intended public registry https://registry.npmjs.org/; intended latest tag.
- Frozen archive: .stavel/runtime/release-0.2.0/unscoped-candidate/stavel-0.2.0.tgz.
- SHA-256: 2c88d4072b5f3eabeecdd1b47bda2c3891932143bed3159ce56a7e5efcf2bafb.
- SHA-1: 1bab981604462056be4ed9aa0c5baef5ade0f32e.
- Integrity: sha512-hF2FDtcRcW5pQ10NR9CjY54WMdJu4awqTgXmqsirWaCFhnKOi4ctjU0lQtVMMRU6FfxJtqAO6+dwdUeINaqYaw==.
- 675 files; 9814673 packed bytes; 52879483 unpacked bytes.

The clean exact-head clone passed offline npm ci, npm test, npm run check and ignore-scripts pack, using Node v24.23.0 and complete npm 10.8.2. The local suite ran 542 tests: 541 passed, zero failed and one Windows permission case skipped. All 43 installed-package scenarios passed their expected outcomes. Global/local installs were isolated; first/repeat setup, preserving refusal/update/removal, complete export/relocation and ESM/CommonJS entrypoints were exercised. No fresh native agent session or browser rendering was observed; the owner's prior accepted host/Mermaid scope remains explicit.

The archive audit verified safe unique regular paths, selected package/version/catalog identity and all 463 source payloads against exact Git blobs. The 212 built payloads match the independently reviewed predecessor after only the intended package-owner name replacement; declaration imports and notices remain unchanged. All source/public/export links and headings passed (11 source public docs, 102 exported Markdown files, 121 portable files). The exact archive passed credential-free publish dry-run with 675 files and unchanged digest. Forty existing test/tooling lint allowances remain unchanged.

## Hosted checks and retained contrary evidence

[PR CI run 47468269982](https://github.com/worklogiq/stavel/actions/runs/47468269982) completed successfully for 704f1e891b0fa7160703a289fef4ae2f3755cd27. Final qualification combines seven initially successful Windows/Linux Node 20/22/24/26 cells and the Windows Node 20 cell's successful full-job rerun. Every selected cell ran 542 tests, with 541 passes, zero failures and one platform skip; install, check, pack and export passed, including the selected Linux upload. Linux skips the Windows branch-case-alias test; Windows skips the unreadable-package permission test.

The first Windows Node 20 suite had 540 passes, one failure and one skip. Its first hook init succeeded in 40,337 ms within the original 45,000 ms bound. The following repeat-init subprocess returned null status against its 30,000 ms bound, consistent with timeout; the original assertion did not emit its underlying error details, so a scheduling cause is not established. The unchanged full hook case passed locally under Windows Node 20.19.6 (one selected pass, sixteen unrelated skips, 73 seconds), then the requested failed-job rerun passed its full suite. Source, archive, assertions and timeouts were unchanged. The original failed full run and raw log remain retained; no underlying performance fix is claimed.

## Actual publication attempts and registry state

The first attempt used npm 10.8.2 on Node 24.23.0. It requested browser authentication, emitted "Exit handler never called!" and returned exit 0. That status was treated as ambiguous rather than successful publication. A fresh exact-version registry lookup returned E404; the original receipt and query are preserved.

After another absent-name and authenticated identity check, the same tar was submitted with installed npm 11.21.3 on Node 24.23.0. The registry returned E403 and the command exited 1. Its exact reason was: "Package name too similar to existing package save; try renaming your package to '@dakota-menulogiq/stavel' and publishing with 'npm publish --access=public' instead". The registry's suggested personal scope is not adopted automatically; the owner selected stavel.

Post-attempt registry verification at 2026-12-05T02:59:26.256Z returned HTTP 404 for stavel. No 0.2.0 publication or registry install verification is claimed. Existing @worklogiq/stavel versions 0.0.0-stage and 0.1.0 retain their original dist shasum/integrity, deprecation state and latest 0.1.0. No deprecate or unpublish command was performed. The conditional migration must not strand old users before a replacement exists.

The npm [name guidelines](https://docs.npmjs.com/package-name-guidelines/) require unscoped names to avoid similar spellings. A search result or E404 lookup does not reserve a name or bypass that check. The next dependent step needs an owner choice: seek npm Support review of this rejection (outcome not guaranteed), authorize return to the existing organization scope, or select a different unscoped name. No support message, package deletion, access change, fallback publication or name-similarity workaround has been attempted.

## Handoff and receipts

The frozen candidate and actual qualification remain valid for their exact source/bytes. This reporting commit and the public pending-publication notice postdate that candidate and are not repacked into it. Any selected identity/source change requires a new candidate and affected checks. rel-02/03 can qualify this artifact; rel-04 and the release work remain open for name resolution and actual publication/registry verification.

- .stavel/runtime/release-0.2.0/unscoped-candidate/candidate.json; SHA-256 dd0cdeae8f8d48b6ecb4b910107c12eba05801a6e14dc506e9505bbd233f3e92.
- .stavel/runtime/release-0.2.0/unscoped-candidate/qualification.json; SHA-256 9065fe46f7f4c258d50528876ffe6ee53ad23c5462fed148efd4bc8965fa6de7.
- .stavel/runtime/release-0.2.0/unscoped-candidate/archive-audit.json; SHA-256 f07a269764cfd1504160cccddd4320eb0c6b3f479712cbffd18d29d7656fbb46.
- .stavel/runtime/release-0.2.0/unscoped-candidate/public-doc-review.json; SHA-256 16ec7eea21516b81c0fb0023060b091ace46a23187ea7fdcd826f1ea6c9aa04d.
- .stavel/runtime/release-0.2.0/unscoped-candidate/publish-dry-run.json; SHA-256 56cd7338274e470432972f11f5f24ec8cfcc4c238b567d161be6d8118c73d8f9.
- .stavel/runtime/release-0.2.0/unscoped-candidate/windows-node20-focused.log; SHA-256 0feb042fc3d081082845e44d714c67eaeb4f21b19cd6f18b5c817bc8df971ed4.
- .stavel/runtime/release-0.2.0/unscoped-ci-logs/first-attempt-review.json; SHA-256 35ac1e5df03d2dea4b00816690dfa0f154c06472e9c6a668ac3e28c0f66a84c0.
- .stavel/runtime/release-0.2.0/unscoped-ci-logs/review.json; SHA-256 be7605a481f46ab65e9bcdaa550a8eee975726d9c11f10de60c04e329cd86998.
- .stavel/runtime/release-0.2.0/authorized-unscoped-publication-attempt-1.json; SHA-256 f4e7a894cfeeec317c0ff8cc096c0b00df1308c6ebe43993649d0f6560411299.
- .stavel/runtime/release-0.2.0/publication-attempt-1-error.json; SHA-256 1d2a99526248aa037326f16ca4784b6b861f2fea667af1232ccdc6b5ede012da.
- .stavel/runtime/release-0.2.0/registry-after-attempt-1.json; SHA-256 bd8893aed03f8ece8e8143a1b098c780c7891836c9ebcb482ebbd0d79ffc5b8a.
- .stavel/runtime/release-0.2.0/authorized-unscoped-publication-attempt-2.json; SHA-256 496d76531e925ecb92b316b02a70d9edcfab899d9a52b9e77fe8c65453d01bd6.
- .stavel/runtime/release-0.2.0/publication-name-rejection.json; SHA-256 fac673f21aecce3000c7ea481ff83680e017cbf4ef359ad7345c508292073d2d.
