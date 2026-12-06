# Code quality

<!-- mdcomposer:meta
title: "Code quality"
kind: "philosophy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-03"
acceptance: "user:2026-11-25:framework-v02-implementation; user:2026-12-03:explore-readable-code-and-optional-linting; user:2026-12-03:types-and-directory-followup"
-->

Applies to implementation and refactoring in the project's chosen language.

## Readable progression and cohesive ownership

Write code so a human can read its main flow like a paragraph: meaningful names describe the steps, and each step stays at a consistent level of abstraction. Prefer small focused functions whose composition explains the behavior. Expand control flow and declarations so readers can distinguish validation, decisions, effects and results without decoding several statements packed onto one line. Use blank lines between logical steps and the selected formatter's normal multiline layout.

Give each file a clear primary responsibility. When a substantial responsibility contains several concepts, group its collaborators in a module or feature directory with a small entrypoint. Separate orchestration, validation, transformation, serialization, effects and meaningful type contracts where those boundaries improve understanding and independent testing. Keep related collaborators and tests discoverable together. Each split should help a reviewer follow a concept and its dependencies; avoid a maze of forwarding files or generic utility buckets.

Module-specific types and stable operation input/output contracts belong with their owner using the project's language conventions. Keep their canonical definitions separate from implementation when that makes the selected language's contracts easier to find; consumers reuse those definitions rather than repeating matching shapes. Shared contracts retain one canonical definition at their actual shared boundary, with deliberate dependency direction and compatible public exports. A new directory must not conceal an import cycle or duplicate a shared type. Choose the concrete directory layout, filename roles and type-file convention in the local profile.

Human review evaluates cohesion and approachability alongside observable behavior. A line-count limit is a useful selected guardrail, and readability still needs direct review below that limit. Do not compress statements, remove useful whitespace or delete explanations to pass a length check. Formatting can reveal the real size of a module and the need for further decomposition.

## Types, contracts and change discipline

- Prefer small cohesive units and names that reveal responsibility. Decompose because responsibilities differ, not to meet a universal line-count target.
- Use the language's type and validation facilities to express real domain shapes. Dynamic or unknown values need appropriate boundary checks; avoid type escapes that conceal a defect.
- Keep shared contract values in one authoritative definition. Ordinary local literals are acceptable; repeated semantic identifiers and tuning parameters need clear ownership and rationale.
- Comments explain non-obvious intent, constraints, and algorithmic reasoning. Detailed design belongs in linked docs; do not remove useful explanations merely to reduce comments.
- Preserve dependency direction and reuse established patterns when they fit. Introduce an abstraction for a concrete benefit, not imagined future consumers.
- Fix underlying lint, type, and test problems. Do not suppress a required check or weaken a contract just to obtain green output. A genuine exception needs an explicit reason, scope, and review under local policy.
- Preserve unrelated user work. Keep refactoring distinct when it would obscure a behavior change.

## Selected checks and existing debt

`any` or an equivalent unchecked escape is not acceptable for convenience. Prefer concrete domain/DTO types, schema inference, discriminated unions, generics or `unknown` with boundary narrowing. An unavoidable exception must explain why a stricter representation cannot model the value; it is not a way to avoid investigating an error.

Semantic constants have one runtime owner per concept: lifecycle values, event/error codes, permission keys, route segments, provider identifiers and shared storage/query keys must not drift across layers. Prefer finite constant objects/arrays with derived types when the language supports them, so validation, clients and producers consume the same values. Ordinary local literals do not need artificial abstraction; cross-boundary semantic values do.

Required lint/type/test checks are engineering constraints. Routine inline suppressions, disabled rules, skipped hooks and widened debt allowances are not fixes. An extreme unavoidable suppression requires explicit human approval for that exception, its reason and scope; an existing explicit user selection remains authoritative. Investigate a better boundary, type, helper or fixture before seeking an exception.

Offer mechanical naming, formatting and size checks as configurable tools. Adopters select applicable rules, scopes and enforcement; a repository can make its selected checks required under local policy. Explicit exclusions and justified file or pattern overrides should make exceptions reviewable. Agents must not expand exclusions, raise limits, disable selected rules or refresh a baseline merely to silence a failure.

When adopting checks into existing code, distinguish observed legacy debt from new regressions. An explicitly reviewed baseline can support gradual improvement without treating existing violations as clean code. Keep baseline updates visible, preserve the original evidence, and show which findings are accepted debt, new, worsened or resolved. Prefer a ratchet that makes progress durable over an allowance that grows silently. Concrete baseline, override and command behavior belongs to the selected tooling contract; this philosophy does not establish that every mechanism is implemented.

Verification: trace the main flow as a reviewer, inspect representative module boundaries and dependency direction, and review the diff against the contract and local conventions. Run selected formatting/lint checks and relevant behavioral, failure and compatibility tests. Keep behavior changes and structural refactoring reviewable as distinct steps. The framework does not impose TypeScript, arrow functions, a directory suffix scheme, or a package manager.
