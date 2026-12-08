# Optional lint aggregation and source readability

<!-- mdcomposer:meta
title: Optional lint aggregation and source readability
kind: design
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Source and decisions

The proposed [composition boundary checks](composition-boundaries.design.md) are a separate DESIGN follow-on. They specify bounded symbol/import checks, fixtures and consumer adoption limits; they do not add rules, change current configuration or assert implementation/CI enforcement.

The owner's 2026-12-03 VIBE task authorizes implementation of the open readability/linting and lifecycle-advisory items, including independent subagent work. The earlier [exploration](readable-code-and-optional-linting.recon.md) remains historical evidence. This iteration selects the proposed per-file no-new-or-worse ratchet and configuration disabling as routine reversible implementation choices; it does not claim the owner separately answered the prior alternatives. Physically stripping tool code from custom exports is not implemented.

The portable [lint guide](../../../../../public/linting.guide.md) specifies actual commands, limits, overrides, scope, baseline semantics and staged-byte limitations. `lint.service.ts` resolves the existing configuration/definition amendments, selects registered enabled tools and reuses `checkPolicy`. It supplies no hidden rule defaults. Check retains its structural responsibilities. No external process runner or new runtime dependency is introduced.

`lint.types.ts` owns lint options/results/baseline shapes. Baselines bind policy and registered versions, distinguish measured file length from counted message findings, and are prepared only through explicit standard mutation plans. Snapshot file/configuration hashes protect their evidence. Ordinary lint is read-only. Staged scopes use selected paths for collection and filter baseline comparison to those paths. Global configuration/tool failures remain visible.

Source-rule overrides are ordered globs, after existing literal source scopes. Last matching override wins; excludes remain exclusions. Mechanical source rules cover configurable extensions without parsing Python or other languages as TypeScript. Physical counting fixes the reproduced terminal-newline bug and consumes the 500-line fallback. Shared collection uses Git's nonignored inventory or a pruned iterative fallback, retaining containment/refusal checks.

The lifecycle-consistency rule is disabled by default and advisory by default when enabled. It suggests review, never a lifecycle transition. Actual execution ownership and evidence stay in work/packet records.

## Source decomposition

Planning now has `planning/` collaborators for answer validation, configuration mapping, document rendering/remapping, pure plan digest and plan validation, with a typed options contract and orchestration entrypoint. Effects now groups checked mutation assembly, provenance and its own change/options types. Compatibility entrypoints retain all previous public function exports. Focused tests move with their entrypoint owners; `src/index.ts` remains the public barrel and `framework.types.ts` retains shared canonical shapes.

The split changes source organization and normal statement layout, not serialized plan fields, integrity algorithms, provenance warnings, root binding, guard activation validation or journal behavior. The pure digest has no planning/effect dependency. Guard activation validation retains its actual guard service dependency rather than weakening that check to claim an acyclic architecture. More extensive module decomposition remains a review choice, not a claim that a line limit proves quality.

AI-assisted repair warning: this decomposition and the selected rule semantics involve nondeterministic agent judgment, sourced from the owner's VIBE task and earlier readability instruction. The diff and behavioral verification support the concrete changes; deterministic plan application cannot prove semantic correctness.

## Verification owner

[Current evidence](readable-code-linting.verification.md) maps focused checks and integration boundaries. Integrated npm tests/check and packed runtime qualification remain root integration work until actual results are recorded there.


## Owner-selected single-file controls

Source: user:2026-12-03:lint-config-ratchet-prettier. An opt-in root stavel.lint.json owns naming.suffixes, source scopes/extensions, tool enablement, exclusions, ordered file/glob overrides and embedded ratchet.baseline. Combo-kebab selects the exact 88 MenuLogiq terminals with strict kebab identifiers/type segments; other styles and custom suffix lists remain configurable. Filename suffixes are independent of language extensions and documentation taxonomy.

The line-width tool measures the longest line in code points with configured tab stops; file-length measures physical lines. Each can be disabled independently or excluded through -1/per-file settings. Prettier printWidth is a formatting preference, not a hard column guarantee. Stavel chooses Prettier locally; the reusable CLI requires no formatter dependency.

Embedded baselines bind active rule versions and retain policyHash as provenance. Explicit settings edits (including suffix additions and tool toggles) do not force a broad allowance recapture. Disabled debt/bindings are retained across explicit tightening so re-enablement cannot erase a gate; inactive tools do not appear falsely resolved. Active growth/new violations still fail. Legacy separate baselines retain strict global policy binding. Preparation/application hashes protect actual input bytes in both layouts.

With the root file selected, check shares its optional tool/ratchet results, retains inherited documentation checks and required framework structure/routing/links, and honors explicit root-file doc-tool overrides without duplicate execution. Local adoption, formatter and decomposition results belong to [this verification](lint-adoption.verification.md).
