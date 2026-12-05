# Readability and optional linting verification

<!-- mdcomposer:meta
title: Readability and optional linting verification
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

Source: user:2026-12-03:vibe-open-work-completion, continuing the [exploration](readable-code-and-optional-linting.recon.md). AI-assisted source repair is nondeterministic agent judgment. [Design](linting.design.md) and the concrete diff identify its scope; no agent self-assessment establishes product semantics.

Focused source tests were bundled with the existing local esbuild and exercised with Node's test runner. Results observed during this iteration:

| Owner | Result and exercised contract |
| --- | --- |
| lint.service.test.ts | 4 passed: explicit preview/apply, observed-file staleness, new/growing/replacement debt, tighten-only, policy mismatch, removed tools/no writes, selected-path findings/no unrelated resolved debt. |
| rules/typescript.rule.test.ts | 2 passed: empty/500/501/terminal newline/CRLF, Python applicability, profile fallback, ordered glob/exact overrides, exclusions, -1 and invalid limits. |
| rules/lifecycle-consistency.rule.test.ts | 1 passed: opt-in advisory, active/draft cases, fenced/template exclusions, changed paths and unchanged original bytes. |
| rules/shared.service.test.ts | 8 passed: glob semantics, real sorted collection, exclusions, containment, junction refusal and diagnostic locations. |
| effects/effects.service.test.ts | 4 passed: actual provenance, stale/binary mutation refusal, checked application, rollback and input binding after decomposition. |
| planning/planning.service.test.ts | Initial 8/10 passed; two failures exposed new issue-template metadata defects in parallel work. After those templates were fixed, the custom-template case passed. Combined-init CLI case still returned incomplete in a run concurrent with source edits/older built adapter; integration must rebuild and rerun before claiming closure. No timeout or expected-result relaxation was applied. |

`tsc -p tsconfig.json` passed after source decomposition, new public type exports and subsequent review fixes. The standard package build, normal full npm suite, repository check, relocated export and adapter probes are integration obligations; this record does not invent their results.

Independent review of the root TASK/tracking implementation found and repaired: possible pending-receipt overwrite during a concurrent retry; complete-receipt overwrite after changed pending state; multiline external-metadata corruption; missing explicit pending reconciliation; task-promotion destination overwrite; task template identity-block injection; and hardcoded promotion owner. Tracking's seven focused cases and TASK's three cases passed after fixes. Provider callbacks were local test boundaries, with no actual external messages or issues created.

No committed baseline pins, adopter rule enablements, global skill installation, Git guard settings or publication were changed by this lint/refactor work. Custom exports still include disabled tool implementations. Structural checks cannot prove readability, actual host behavior or external-provider semantics.


## Subsequent single-file adoption

The results above retain the prior separate-baseline implementation snapshot. The owner's subsequent clarification selects stavel.lint.json with embedded, active-rule-version-bound debt, configurable MenuLogiq suffixes and independent line-width checks. The [local adoption verification](lint-adoption.verification.md) owns current integration, local Prettier and real debt reduction. New configuration/legacy/mechanical/policy/checking focused cases passed38/38; historical counts above are not overwritten.
