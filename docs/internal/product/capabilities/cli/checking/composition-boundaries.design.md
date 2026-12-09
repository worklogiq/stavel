# Configurable application and feature boundary checks

<!-- mdcomposer:meta
title: Configurable application and feature boundary checks
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-08
-->

## Status and owner

Proposed generic rule design, pending alignment. No rule, configuration, new dependency or public release is implemented by this document. [Lint aggregation](linting.design.md) owns invocation/baseline behavior; existing `src/rules` owns reusable policy mechanisms. This proposal contains generic enforcement contracts and synthetic examples, not private consumer philosophy text or application policy.

Reuse existing parameterized copy, error-surface, API-client, error-code, naming, physical-size and documentation-impact checks before introducing another engine. Consumer wrappers/roots/allowlists are not portable policy. Preserve actual selected severity, strict typing, no-suppression and secret/security requirements. Existing warning-only rules remain warnings unless explicitly selected otherwise. A successful linter is not architectural, lifecycle, authorization or accessibility proof.

## Shared design requirements

Each proposed rule is opt-in through actual consumer configuration and registered versions. Define meaningful source roots, exclusions, canonical owner modules/exports and language profile; refuse missing/empty/wrong roots when they would falsely imply enforcement. Use TypeScript AST/module resolution for bounded JavaScript/TypeScript syntax, including ts/tsx/js/jsx/cts/mts/cjs/mjs as qualified. Do not parse other languages as TypeScript or use repository-wide string scans as semantic substitutes.

Resolve imported aliases, configured re-exports, relative paths, export maps and supported tsconfig mappings without executing application modules. A same-spelling identifier or copied local constant is not the owning symbol. Nonliteral runtime imports, arbitrary reflection/dataflow and unknown wrappers remain declared limits. Config errors remain visible, not suppressed as ordinary source findings.

## Proposed rule matrix

| Rule | Requirement and configuration | Valid fixture | Violating fixture | Limits/false-positive controls |
| --- | --- | --- | --- | --- |
| semantic-contract-usage | Known capability module/exports, owned values and API sinks/argument positions; symbol ownership required at selected call/property sites | `params.get(LayoutQueryKeys.PaneToken)` through a verified import/alias | Same owned protocol value copied into a local constant and passed to the configured sink | Receiver/domain scope matters; unrelated literals and contract declarations are legitimate. Computed runtime flows require review |
| stable-registration-identities | Configured registration factories/types/id fields and canonical identity owners; bounded index dependency tracking | Imported stable route ID or an approved capability-owned identity builder | Selected route identity derived from the array position in a map callback | Not a global map ban or proof of cross-release stability; opaque helper logic needs review |
| feature-public-imports | Explicit feature roots, public entries/subpaths, export maps and tsconfig resolution; include import/export, literal dynamic import/require and type-only imports | Page imports public feature entry; owner-local test inspects its internals | Another feature or page imports a private container via package alias or relative traversal | A package export map alone does not stop same-package relative imports. Runtime plugin resolution is outside initial coverage |
| component-effect-boundaries | Selected presentation roles/roots and forbidden imported symbols/calls for transport, API construction, query/mutation, product navigation/authority/storage | Props/callback view, Intl/theme/selectors, qualified focus/measurement effect | Selected view calls a configured API/query/storage or constructs product transport | Role selects scope, not purity. Injected callbacks/custom hooks can conceal effects; accessibility effects are not blanket-banned |
| message-bundle-boundaries | Selected definition/composition/registration API symbols, dictionary modules and bundle-content sinks; inspect static source aggregation before flattening | Owned literal dictionary, or validated list of separately owned bundle definitions | Multiple owned dictionaries spread/Object.assign into a flat object before the collision boundary | Computed dictionaries/cross-module runtime aggregation can escape; no universal runtime equality proof. Do not inherit a blanket messages-file exclusion from the copy rule |

Configuration names/options are proposed and must be typed/validated by the selected rule schema before adoption. Do not advertise them as accepted current CLI options.

## Fixtures and behavior qualification

Every rule needs positive/negative fixtures, not a handful of name matches. Semantic reuse covers import aliases, namespace imports, destructuring, canonical re-exports, copied constants, nested arrays/query keys, unrelated values, owner declarations, Windows separators and package/tsconfig resolution. Identity tests distinguish numeric display/order from positional registration IDs. Import tests include traversal, type-only imports, public contract subpaths, owner-local tests and attempted re-export escapes.

Effect tests distinguish data/authority work from presentation effects, renamed imports, known project hooks, indirect injected callbacks and unknown-flow diagnostics. Message tests cover duplicates hidden by spreads, local const aggregation, static imported aggregation, legitimate same-owner dictionaries, common shared bundle references and computed unknown cases. Runtime collision/lease tests remain the UI library's responsibility; source rules do not prove locale readiness or cleanup safety.

Document unsupported patterns and false-positive boundaries for each rule. No automatic semantic string replacement is selected. No broad ignore or automatic baseline capture is selected. Existing debt must be inventoried, attributed and either migrated within an aligned slice or explicitly recorded with narrowly scoped, justified, expiring exceptions under consumer policy. Existing source checks remain active. New rules may begin as explicit diagnostic pilots, but warning-only results must not be called enforced failures; promotion requires fixtures and real source review.

## Existing API-client rule and consumer profiles

Current API-client enforcement follows recognized imported calls, not a complete typed analysis of methods on injected clients. A false callback requirement can flag legitimate bootstrap client factories, while injected methods may escape either setting. Preserve selected consumer behavior until a qualified call-target profile distinguishes factories, data queries and imperative coordinated commands. Do not force credential/administrative lifecycle operations through artificial query callbacks merely to satisfy a pattern checker. Raw transport prohibitions remain independent of that setting.

The proposed boundary checks do not weaken any/suppression/secret rules or protected business outcomes. Existing stricter ESLint restrictions remain useful for simple forbidden imports; avoid maintaining two competing implementations for the same selected requirement. Rule additions and ESLint profiles need an explicit responsibility map.

## CI and adoption

The rule catalogue, local source and installed consumer version are separate facts. Qualify actual packaged rules through public APIs/CLI with a fresh selected config before claiming a consumer uses them. Later CI must invoke enabled rules against meaningful source roots through its existing lint/check command; include a deliberately failing fixture in an isolated qualification root and demonstrate valid source success. A rule listed in help, an empty-root pass or config without invocation is not enforcement.

Documentation-impact exists in the shared catalogue but needs consumer-owned source-to-doc mappings, changed-file/base-ref semantics and explicit CI invocation. Do not infer it runs because a standalone command or script exists. Preserve independent validation of actual documentation intent; a matching filename/attestation is not semantic review.

After alignment: qualify existing mechanisms, implement the smallest selected new rules with colocated tests, independently review false positives/debt/limits, pack/version the actual tooling, and adopt through each consumer's supported configuration lifecycle. No copying private wrappers, automatic policy updates, publication or Git delivery is authorized here.
