# Shared internal ideas home

<!-- mdcomposer:meta
title: Shared internal ideas home
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-02
acceptance: "user:2026-12-02:shared-ideas-home"
-->

The owner selected a root-level internal ideas directory, applying both to Stavel and the framework default for new adopters. Use `docs/internal/ideas/`, alongside product, process and decisions, to make ideas discoverable before a reader knows their capability owner.

## Responsibilities and compatibility

`documentation.ownershipRoots.ideas` selects the repository-relative shared directory. New default-profile adoptions use `docs/internal/ideas/`; framework-home mappings relocate it with the other internal roots. An explicit `workflow.ideas.directory` retains its existing owner-relative meaning and takes precedence. A selected baseline without a shared ideas root retains owner-local capture. Existing captured records and request IDs remain authoritative wherever they are stored; updating the tool never moves them implicitly.

The directory owns idea documents, not lifecycle state. Capability status files remain the sole work-state owners, and the work registry remains pointers only. Keep capability and feature identities in each original capture payload. Do not move designs, execution packets, completed historical packets or capability status files into the ideas directory.

## Local migration and provenance

This repository explicitly migrates its twelve current captured idea documents, including the first-adopter 295k-file report. Preserve capture IDs, original text/source/timestamps, original identity blocks, lifecycle state and prior history. Rebase document links and current work references, recording the relocation in work history. The earlier owner-local taxonomy proposal remains preserved as the original idea; this decision selects its replacement direction.

The pre-managed hook idea is historical evidence pinned by closed packets. Retain its original path and bytes and link it from the shared ideas index rather than invalidating those historical proofs.

The capture designs and release-onboarding/installation research are also hash-pinned by execution packets. Their exact bytes remain unchanged. This scoped amendment replaces their placement default; six small forwarding notes preserve their incoming idea links without duplicating capture identity blocks. The shared directory contains the canonical records, and the capability status files point directly to them.

Warning: this is an AI-assisted migration involving nondeterministic agent judgment, sourced from `user:2026-12-02:shared-ideas-home`. A retained hash-checked plan and recoverable application constrain effects; they do not prove the selected transformations are semantically correct. Review the concrete diff, original capture preservation, references and tests.

The source implementation and new defaults require a subsequent package release. The already-published npm 0.1.0 artifact and installed managed skills are unchanged by this source task. Use the built checkout CLI to exercise the new routing before that release.

## Verification

The thirty colocated IDEA service cases passed, including four additions for shared capture with distinct owners, mapped roots/retries and explicit owner-local overrides, old pinned baselines, and unsafe-root refusal. The existing owner-local fixture cases select that configuration explicitly. Actual fresh CLI initialization/capture trials passed with both docs/internal and handbook/engineering homes, including previews, retries, work queries and checks: fourteen commands in total. The real first-adopter report retries to its existing identity at the new location; a future local capture preview also selects the shared home without writing.

The recoverable relocation verified all twelve original identity blocks byte for byte and retained the baseline pin and pointer-only registry unchanged. Four hash-pinned design/research documents remain byte-identical to the prior committed sources. All fourteen active packet design references, covering seven distinct sources, still match their recorded hashes. Six active forwarding notes preserve old links; the pre-managed hook idea remains at its original pinned path.

`npm test` completed all 494 cases on Node 20.19.6: 490 passed, three existing CLI cases exceeded their unchanged subprocess time limits, and one platform case was skipped. The three cases (manual adoption/repeat, hook-enabled init, and legacy preview) then all passed in an isolated rerun with the original limits; eleven unrelated cases were filtered out. This establishes their isolated behavior, not a clean parallel-suite result or a diagnosed cause for the timing variation. A clean full-suite/hosted run remains a release prerequisite; this source change is not publication approval.

Initial structural checks caught a portable-to-private index link and completed-state metadata on live redirects. The portable index now describes the configured home without linking an unshipped private index, and forwarding notes remain active. Final repository checks cover those corrections. The local receipts under `.stavel/runtime/ideas-home/` retain the migration plans, original capture hashes, design-pin audit, durable full-suite result and isolated-rerun log. The bounded source implementation is complete; publication and broader timing investigation remain separate work.
