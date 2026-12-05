# Lifecycle module decomposition

<!-- mdcomposer:meta
title: "Lifecycle module decomposition"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

Source: user:2026-12-03:lint-config-ratchet-prettier. The user selected local formatting, repository lint ratchets and smaller source files. This decomposition is AI-assisted and nondeterministic; inspect the concrete diff and behavioral evidence rather than treating file movement as proof of semantic preservation.

The formatted 1,927-line lifecycle module is now a compatibility entrypoint plus fourteen focused collaborators under src/lifecycle. One lifecycle.types.ts file owns the seven existing module contracts. Execution validation, manifest validation and evidence verification have separate owners; packet preparation, explicit migration, reading, slice transition and VIBE checkpoints compose those contracts. Archive document transformation, current-owner reference rebasing, dependent proof rebasing and archive planning retain distinct responsibilities. Every new source file is below 500 lines; the largest is packet preparation, approximately 400 lines.

All six existing public operations and seven public types remain exported through src/lifecycle.service.ts and the unchanged package barrel. The extraction retained the declaration AST of all 39 original declarations, excluding the export modifiers needed between collaborators. This comparison includes literals, operators and declaration kinds. It is bounded evidence that validation, rendering, JSON fields and integrity algorithms were moved without editing their implementations; it does not prove arbitrary application semantics.

The existing colocated lifecycle suite remains beside the compatibility entrypoint as cross-module API verification. Its 42 behavioral cases retain actual preparation, readiness/refusal, source/proof hashing, semantic-review requirements, explicit provisional migration, partial recovery, transitions, VIBE history and packet archival/reference preservation. No assertion, timeout or required mechanism was relaxed. The existing large test file remains explicit test debt rather than being duplicated into another oversized file.

TypeScript no-emit checking passed after extraction. The complete focused lifecycle suite passed 42/42 on Node 24.23.0. Local Prettier formatted the new modules; it was not added to adopter assets. Detailed extraction and focused-run receipts live under .stavel/runtime/lifecycle-refactor. Final integrated npm test, configured lint and repository checks remain the parent delivery owner's responsibility.
