# Philosophy pack verification plan

<!-- mdcomposer:meta
title: "Philosophy pack verification plan"
kind: test-plan
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-07
-->

This defines acceptance for [PP-01–PP-13](philosophy-packs.requirements.md#required-outcomes); it records no passing implementation result. Use real temporary filesystems and built CLI subprocesses. Colocate focused tests with each service and retain API/package checks at their existing owners. Independent review inspects actual source, diffs and artifacts, not just author reports.

| Boundary | Required observable evidence |
| --- | --- |
| Manifest/closure | Stable valid identities/version/applicability/support closure; reject unknown/invalid fields, duplicate IDs, missing support, traversal, encoded escape, absolute paths, unsafe archives, case collisions, symlinks/junctions, count/depth/size overflow and unavailable immutable source. No source code or install scripts execute. |
| Acquisition | Explicit source/ref resolves to pinned revision, manifest/content hashes match, bounded closure is complete, partial acquisition cannot become accepted state, diagnostics redact credentials, status has no network effect. |
| First adoption | New and existing repository fixtures; existing detailed requirements compared/reconciled; locally authored metadata/navigation/additions/exceptions preserved; canonical target links correct; preview/dry-run leave files and timestamps unchanged. |
| Managed integrity | Edited generated body refuses despite unchanged provenance source hash; malformed marker pairs and changed cached source refuse; CRLF/LF/mixed authored spans, BOM and final-newline bytes remain exact; idempotent repeat has zero transitions. |
| Updates | Old-to-new content, source path rename with stable ID, add/remove/reselect and explicit downgrade; changed affected exceptions require semantic review; local content prevents destructive removal; ordinary status/check is offline. |
| Checked plans | Bind configuration, manifest, lock, closure, canonical targets and inventories; refuse source/destination changes, added/removed closure files, tampered selections, changed target routing and stale managed regions before first maintained write. Preserve unrelated dirty files. |
| Recovery | Existing writer conflict refuses; inject failure before first transition, mid-closure and between document/lock changes; resume restores planned after-state and rollback restores original bytes; intervening edits and tampered journals refuse; no false atomicity claims. |
| Configuration | Resolver/serializer/planned view agree, absent policy preserves current behavior, existing `default@1` pins and custom paths remain exact, new fields reject invalid data, legacy root conflict rules remain, scope/amendment behavior is explicit. |
| Initialization | Same adopter contract, all children preflight before writes, cross-child conflicts refuse, selected no-op remains no-op, partial outcomes retain completed sibling states and actual recovery identity. Existing skill update commands do not adopt/update packs. |
| PHILOSOPHY | Local addition versus scoped exception versus upstream proposal guidance is unambiguous; accepted local requirements preserved; no auto propagation; actual source/scope/acceptance and nondeterministic provenance exposed. |
| Distribution | Qualified vendored M1 artifact, exact integrity/lock pin, clean offline packed install, ESM/CJS API, built CLI and relocated standalone skill; generic artifacts contain no private source/cache/fixtures; actual packed file inventory inspected. |

Run `npm test` and `npm run check` after integrated source changes, plus affected command help/success/refusal cases and pack/export checks. Report the actual host and distinguish skipped/platform-unavailable evidence. Windows local results do not establish Linux/CI coverage. Semantic fidelity review must compare representative full normative source and composed output; file counts and hashes cannot establish correct policy adaptation.
