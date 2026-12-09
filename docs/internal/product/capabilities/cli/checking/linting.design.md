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

## Unified-governance rule correction plan

Source: user:2026-12-09:philosophy-driven-governance-ecosystem-cutover. The attached initiative selects product-neutral defaults and canonical topic resolution; the configuration contract owner coordinates that shared pipeline. This slice corrects reusable rule behavior without a second resolver. Preserve individually selected rules, explicit disabling, scoped source settings, ordered overrides, measured ratchets and read-only checks.

Implementation order: unify governed-document exclusions; identify archive and lifecycle artifacts through metadata independently of typed filenames; expose missing documentation-impact mappings and read native review attestations; narrow API callback exceptions independently of transport exceptions; recognize Unicode literal copy and configurable error heuristics; qualify these contracts with real temporary fixtures. Mechanical source rules retain multilingual applicability. Source naming uses a small neutral fallback vocabulary; consumers retain explicit role lists. Semantic rules remain JavaScript/TypeScript heuristics rather than comprehensive data-flow analysis.

Acceptance requires observable refusal or diagnostics for incomplete configuration, unchanged authored content, independent API callback/transport behavior, plain-name lifecycle enforcement, Unicode detection and configurable error contexts. Focused tests precede root-owned full tests/check and packed-consumer qualification. This plan does not claim integrated or ecosystem acceptance.


## Owner-selected single-file controls

Historical source: user:2026-12-03:lint-config-ratchet-prettier. That iteration introduced an independent root lint file and MenuLogiq-derived suffix defaults. The December 9 unified-governance initiative supersedes that authority: the canonical tooling topic owns source roles/scopes/extensions, rule selections, exclusions, ordered overrides and the separate debt reference. The generic typed-source fallback now contains only config/types/service/adapter/test/tool; selected consumer vocabularies remain explicit local policy. Filename suffixes remain independent of language extensions and documentation taxonomy.

The line-width tool measures the longest line in code points with configured tab stops; file-length measures physical lines. Each can be disabled independently or excluded through -1/per-file settings. Prettier printWidth is a formatting preference, not a hard column guarantee. Stavel chooses Prettier locally; the reusable CLI requires no formatter dependency.

Embedded baselines bind active rule versions and retain policyHash as provenance. Explicit settings edits (including suffix additions and tool toggles) do not force a broad allowance recapture. Disabled debt/bindings are retained across explicit tightening so re-enablement cannot erase a gate; inactive tools do not appear falsely resolved. Active growth/new violations still fail. Legacy separate baselines retain strict global policy binding. Preparation/application hashes protect actual input bytes in both layouts.

The canonical resolver supplies the same rule selections to lint/check. The retired root lint file refuses rather than overriding topic policy. Historical local adoption, formatter and decomposition results belong to [this verification](lint-adoption.verification.md); they do not establish the current iteration's acceptance.

## December 9 focused rule evidence

The five changed rule suites ran 36 cases with 36 passes. Eight new real-filesystem governance cases independently exercised explicit rule activation, shared exclusions, plain-filename archive semantics, lifecycle applicability, native documentation-impact attestations, deferred tracking, narrow API exceptions, Unicode copy and configurable error contexts. Physical-line/width, prior document/lifecycle policies, explicit legacy filename patterns and query callback fixtures continue to pass. Full repository tests/check and final distribution qualification remain integration responsibilities. mdcomposer's unchanged implementation passed its own 60 tests and byte comparison against the selected dependency archive; its local canonical topics passed the source-built Stavel lint operation.
