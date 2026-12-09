# Single-file lint configuration and local adoption

<!-- mdcomposer:meta
title: "Single-file lint configuration and local adoption"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Owner clarification and selected scope

Source: user:2026-12-03:lint-config-ratchet-prettier. The owner clarified that the unfinished configurability discussion concerns lint tools, filename suffixes and file-specific ratchets. Route that clarification here; do not invent an additional external-issue metadata requirement. The existing provider-neutral metadata implementation remains delivered under its original evidence.

Select an optional, easy-to-find root stavel.lint.json containing naming suffixes, source scopes, rule toggles, glob/file overrides and embedded ratchet debt. Retain legacy layered/external-baseline behavior when that file is absent. Combo-kebab offers the actual MenuLogiq terminal list; source naming and document taxonomy remain separate choices. File length means physical line count; line width means columns on a line. Both have independently configurable enablement, limits, exclusions and overrides.

MenuLogiq reference: tools/code/code-file-names.linter.cjs at clean commit e01c01e49a40e4565abed3bebae87ce36eb31c98. Its actual list has 88 terminals. Stavel's local config explicitly adds cli, rule, tool and fixture for its existing implementation/test roles. MenuLogiq's original identifier casing is broader; strict combo-kebab casing is the owner's selected Stavel style, not a claim that MenuLogiq already enforces it.

Root-file settings edits must work directly, including disabling/re-enabling a tool or adding a suffix. Active per-rule version and numeric debt protections remain; normal lint never rewrites allowances. Explicit baseline capture/tightening previews and checked application update that same file. Keep framework structure/routing/link checks and inherited documentation checks when local code tooling is selected.

## Local formatter and gradual decomposition

The owner explicitly selects Prettier for Stavel only. Pin its dev dependency and use local .prettierrc.json/.prettierignore with format/format:check commands. Format source, tooling and local lint settings; preserve pinned configuration, archived evidence and documentation bytes. Export neither this project's formatter policy nor its filled lint/debt settings as adopter defaults.

Warning: module decomposition and configuration choices are nondeterministic AI-assisted transformations. Source: the owner's instruction above. The concrete diff, AST/canonical-output comparison and behavioral tests are bounded evidence, not proof of all application semantics.

Initial Prettier application formatted 89 source/tooling files. Canonical esbuild output was identical for all 89 before/after; the raw receipt is .stavel/runtime/lint-refinement/format-equivalence.json. Physical layout exposed lifecycle at 1927 lines and Git guards at 1511. Split those responsibilities into focused modules, preserve compatibility exports, types, hashes, recovery and guards, and track other existing production/test debt explicitly rather than compressing it to pass.

The [lifecycle evidence](lifecycle-structure.verification.md) owns its focused decomposition. Final source lint baseline, guard evidence, full tests/checks, formatting and actual command/refusal checks will be recorded here after execution. The optional language/framework best-practice philosophy packs are a separate captured IDEA, not an implemented language pack.

## Integrated results

The local root settings enable combo-kebab naming, a 500-line file ceiling and a separate 120-column width ceiling. All three tools are independently selectable; the complete 88-role default and four local additions are visible in naming.suffixes. File/glob overrides, exclusions and -1 exemptions live alongside the embedded debt in [the current tooling topic](../../../../../../.stavel-config/tooling.config.json). [The public guide](../../../../../public/linting.guide.md) documents editing, precedence, disabling/re-enabling and explicit capture/tightening. Source settings are opt-in; this local adoption does not select Prettier or these filled debt allowances for other repositories.

The first reviewed baseline contained 96 findings: 24 file-length and 72 line-width entries, with no naming debt. After the [inspection decomposition](../inspection/inspection-structure.verification.md), an explicit checked --tighten application removed the two resolved decisions.service.ts entries. The final baseline contains **94 findings: 23 file-length and 71 line-width**. Normal lint reports zero active findings. These allowances retain real outstanding debt; this delivery does not claim that every repository file is under the selected ceilings. New files and growth beyond retained allowances fail.

In addition to inspection, the [lifecycle decomposition](lifecycle-structure.verification.md) and [Git guard decomposition](../initialization/git-guard-structure.verification.md) replaced the large implementations with cohesive directories, canonical types and compatibility facades. Their production collaborators are each below 500 lines. Guard tests were relocated into four colocated suites with all 29 original named cases/assertions preserved. Historical declaration/hash receipts remain historical; affected navigation links now point to the appropriate current suite. Existing production/test files elsewhere retain their reviewed debt for future reductions.

Executed on Windows with Node 24.23.0:

- Full npm test rebuilt the distribution and completed **541 cases: 540 passed, zero failed, one existing Windows permission skip**. This includes package/declaration/export preservation and the new root-settings, width and check-integration coverage.
- npm run check passed after repairing four stale links caused by the guard test relocation. Its format:check passed; framework/routing/document checks and the root lint gate returned zero diagnostics and accepted the 94 reviewed entries without rewriting debt.
- Eleven actual CLI fixture probes passed: retained debt, one-line growth refusal, disable/re-enable, -1 exemption, a newly overlong file, unknown suffix refusal, suffix-list augmentation without recapture, width failure, independent width disable and a glob width override. Ordinary lint preserved the captured baseline bytes/data. The fixtures use the real repository settings/debt in isolated targets.
- A fresh export-skill dry-run and apply both passed. The resulting 121 files contain neither the local formatter policy, filled stavel.lint.json nor Prettier runtime. Prettier remains a development dependency only. No personal host skill was replaced.
- git diff --check passed. Focused module results and bounded AST/differential checks remain in the linked owner records. Earlier host-validation receipts describe their earlier candidate; they do not validate this changed candidate in Claude or another host.

Raw local receipts are under .stavel/runtime/lint-refinement: npm-test.log, npm-check.log, cli-knob-probes.json, export-boundary.json, before-tighten.json, tighten-application.json and after-tighten.json. The code and durable evidence are reviewable on the task branch; no commit, push, merge or publication was performed.

## Separate future idea

Captured [optional best-practice philosophy packs for languages/frameworks](../../../../ideas/idea-optional-best-practice-philosophy-packs-for-lang-0f5feed5fb8a.recon.md) with the owner's original wording and stable work identity. It remains a planned IDEA. This delivery adds no language pack and makes no new external issue or provider selection.

## Subsequent source structure correction

This record preserves the earlier bounded lint/formatter increment and its 94-entry snapshot. The owner's later correction reopened the structural portion: [current source structure verification](structure-followup.verification.md) owns the repository-wide directory/type extraction, removed root shims, explicit debt relocation/tightening and current integrated evidence. Do not interpret the older examples or test results here as verification of the later candidate.

## Superseded configuration representation

The verified December 3 representation above is historical. The December 9 consolidation retires independent root lint policy and preserves its actual settings/debt through the canonical tooling topic and referenced operational baseline. The [configuration execution owner](../../../contracts/configuration/repository-configuration.design.md) and [current lint guide](../../../../../public/linting.guide.md) own the resulting contract; earlier source identities and counts remain evidence of their original bytes.
