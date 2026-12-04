# Human-readable source structure and optional ratcheted linting

<!-- mdcomposer:meta
title: Human-readable source structure and optional ratcheted linting
kind: recon
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Task and ownership

Source: user:2026-12-03:explore-readable-code-and-optional-linting. The owner selected EXPLORE: revisit MenuLogiq's code-structure philosophy/tools, make Stavel code readable as a progression of small concepts, prefer planning/effects module directories with owned types, and explore optional bundled lint tools, configurable limits/exclusions/overrides, ratcheting and a `stavel lint` entrypoint.

The [code-quality philosophy](../../../../philosophies/code-quality.philosophy.md) now states the requested human-readability principles. The [local profile](../../../../dev/project-profile.overview.md) records Stavel's intended TypeScript module direction. Checking owns the proposed lint entrypoint and selected-rule behavior. Shared configuration owns rule/override/baseline schemas, filesystem owns reusable inventory, and source module owners retain their behavior/contracts. This is one accountable exploration; a source-file split does not manufacture a product feature per file.

The philosophy amendment is delivered documentation. The refactor, new lint command and new configuration behavior are not implemented or accepted technical designs by this EXPLORE record. No adopter files, source modules, tool dependencies, baseline pins or enabled-rule selections were changed.

## Inspected sources

MenuLogiq checkout: `C:/Users/steve/Projects/menulogiq`, HEAD `e01c01e49a40e4565abed3bebae87ce36eb31c98`; the selected tracked files were clean. Read its `docs/internal/philosophies/code-structure.philosophy.md`, `file-naming.philosophy.md`, `tools/code/file-length.linter.js`, `code-file-names.linter.cjs`, filename legacy allowlist and `lint.js`.

MenuLogiq explicitly advocates small focused files, intent-revealing small functions, responsibility-bearing suffixes, readable composition and colocated tests. Its approximate 100-line aspiration and 500-line warning are distinct. The length linter scans code extensions, correctly handles a terminal newline, warns at 500 by default and can fail on a warning-count budget. The filename tool supports an exact/directory-prefix legacy allowlist and detects stale entries. Its wrapper aggregates workspace, documentation and code checks. The observed tools do not provide the requested per-file numeric ratchet or ordered glob threshold overrides. Avoid importing its app roots, frontend stack, suppressions or command names into portable defaults.

For the named Clean Code influence, Robert C. Martin's primary [organization discussion](https://blog.cleancoder.com/uncle-bob/2015/04/15/DoesOrganizationMatter.html) considers decomposition, modular organization and the learning cost of navigation. The useful direction here is cohesive organization and readable composition, with concrete boundaries, rather than an arbitrary file-count target. No book passages were copied or universal function-size requirement adopted.

## Stavel measurements

The bounded inventory covers `src/**/*.ts`: 36 production files and 29 source test files, excluding dependencies/generated output and the root package test. Two production files and one source test exceed 500 physical lines. Physical counts here exclude the empty split element after a final newline.

| File | Physical lines | Blank lines | Longest line | Lines containing multiple executable statements |
| --- | ---: | ---: | ---: | ---: |
| src/lifecycle.service.ts | 626 | 7 | 677 | 181 |
| src/git-guard.service.ts | 518 | 12 | 585 | 172 |
| src/planning.service.ts | 464 | 13 | 708 | 107 |
| src/work.service.ts | 458 | 8 | 400 | 130 |
| src/managed-skills.service.ts | 350 | 3 | 757 | 78 |
| src/configuration.service.ts | 339 | 4 | 655 | 130 |
| src/effects.service.ts | 45 | 1 | 412 | 8 |

The multiple-statement count uses TypeScript AST start lines for declarations/control flow/expressions/returns/throws. It is an exploratory density signal, not a proposed semantic-quality score. Planning already passes a physical 500-line ceiling while requiring substantial mental unpacking. Effects is short enough that readability and ownership matter more than raw length. src/framework.types.ts holds 27 top-level type/interface declarations in 75 physical lines and no blank lines; moving all types into another catch-all file would retain that problem.

Planning currently combines aligned-answer configuration, validation, taxonomy/path remapping, metadata/lifecycle transformation, rendering, operation assembly and plan integrity. Effects combines provenance, input binding and checked mutation-plan construction with a long inline options shape. Actual imports include planning -> effects, effects -> planning and planning -> git-guard -> effects/planning. Preserve validation while moving shared plan integrity/descriptor contracts to a deliberate common boundary; directory moves alone do not remove those cycles.

## Existing lint behavior: code and actual probes

The built library already supplies opt-in `source-naming` and `file-length` rules through `checkPolicy`; `check` and `rules list` are the CLI surfaces. Both rules are disabled in this checkout's resolved pinned configuration. `stavel lint --target . --json` currently refuses as an unknown command. No ESLint/Prettier runtime integration is configured by Stavel's own package.

| Capability/probe | Observed result |
| --- | --- |
| Profile source.maxLines=500, enabled length rule without rule.maxLines | The rule reports its own fallback threshold of 250; the profile value is not consumed. |
| Explicit rule.maxLines=500 | Threshold 500 is used. A 501-line file with terminal LF is reported as 502. |
| Exact boundary: 500 physical lines with terminal LF | Incorrectly reports 501 and warns against threshold 500. |
| rule.maxLines=-1 | Flags every nonempty TS file; it is not a disable/exclusion sentinel today. |
| source.scopes exact file with rule.maxLines=750 | Overrides the global 500 limit in the library probe. Existing scopes use literal path/prefix matching. |
| source.scopes key src/*.ts | Does not glob-match; the long file still warns at 500. |
| rule.exclude using **/long.service.ts | Excludes the matching file. The shared matcher supports *, ** and ?. |
| Rule false | Produces no findings for that rule. |
| Proposed rules.file-length.overrides array | Silently ignored by the current engine; no such contract is implemented. |
| Python file of 501 physical lines | Ignored by the current JS/TS source-rule extension filter. |

The current engine also provides glob allowlists, explicit scan roots, nested source rule overrides and global ignore patterns. Source tests/specs/messages are excluded by default. It has no source-debt baseline, per-file no-growth comparison or stale source-allowlist reporting. Current checkPolicy errors/warnings follow severity; a length warning alone does not fail its ok result.

Evidence receipts are `.stavel/runtime/code-quality-explore/inventory-and-probes.json` and `line-boundary.json`. Probes used newly owned temporary fixtures and the existing built rules library, without changing this repository's policy. Source owners: [TS rules](../../../../../../src/rules/typescript.rule.ts), [collection/globs](../../../../../../src/rules/shared.service.ts), [policy selection](../../../../../../src/rules/policy.service.ts), [configuration](../../../../../../src/configuration/configuration.service.ts).

## Proposed source structure

Use a narrow module entrypoint with collaborators grouped by real responsibility. A candidate shape, for DESIGN to refine:

```text
src/planning/
  planning.service.ts          createPlan orchestration and public module entry
  planning.types.ts            planning-owned input/context/result shapes
  answers.schema.ts           answer validation
  configuration.mapper.ts     selected decisions to repository configuration
  documents.service.ts        document composition and metadata transformation
  paths.mapper.ts             asset/taxonomy path mapping
src/effects/
  effects.service.ts           checked mutation-plan assembly and input binding
  effects.types.ts             effect-specific options/change contracts
  provenance.service.ts        provenance classification and warnings
```

Tests remain beside their source owners. The public package exports, CJS/ESM behavior, declaration compatibility, plan serialization/digests, stale-input refusals, journals, guard descriptor validation and complete standalone exports must remain intact. Shared types and plan integrity need one explicit owner below their consumers; retain current canonical definitions until that design/migration is selected. Compatibility re-exports can support a staged move without duplicating definitions. Avoid moving validation away from the authoritative effect boundary or adding a file for every trivial helper.

Formatting is a first-class part of review: normal multiline expressions/control flow, whitespace between logical steps and orchestration that names the progression. Format and decompose selected modules in bounded reviewable slices. A format-only change and a behavior change should have separable evidence. Do not compress code to fit a ceiling. A formatter transition may require an explicitly reviewed baseline transition, since existing physical line counts can rise without adding behavior.

## Proposed lint contract

- `stavel lint` evaluates all enabled registered lint tools over the repository inventory within each tool's selected scope. Changed-only operation, if supplied, is an explicit optimization with equivalent ratchet obligations. Read-only invocation creates no files, downloads no tools and does not bootstrap adoption.
- Reuse resolved repository policy, stable check identities and the existing rule engine. Keep one enabled-rule selection; do not create a second unrelated lint rule list. `check` retains framework readiness/routing responsibilities and shares relevant rule behavior rather than acquiring conflicting defaults.
- Ship useful filename and physical-length tools as selectable built-ins. Naming and line counting can be language-independent over configured code extensions; language-specific semantic checks retain their actual supported applicability. Show unsupported/skipped scopes honestly.
- Use one inventory with pruning before descent. Reuse the [large-scan work](../../../../ideas/idea-gracefully-handle-ignored-directories-and-large-cf2eb687749a.recon.md) rather than introducing another recursive, ignore-insensitive whole-folder scan. Define tracked/untracked/ignored and non-Git behavior, contained paths, generated/runtime exclusions, read-error locations and progress for large scans.
- Define a single canonical default length (500 is the owner's example and the existing profile value), physical-line counting, empty files and LF/CRLF behavior. Prefer explicit excludes or enabled=false for disabling a rule; decide whether -1 should be a compatibility alias normalized to that same state. Validate positive limits and reject other invalid numbers. Existing negative behavior is a reproduced defect, not an adopted contract.
- Support per-rule excludes and ordered glob/exact-file overrides. Recommended precedence: rule defaults, then matching overrides in declaration order; last match wins. Put exact-file exceptions after broader patterns. Explain effective values and their source for a file. Define the supported glob syntax and normalize repository-relative separators across platforms.
- Keep rule disabling, file exclusion, legitimate threshold overrides and legacy debt baselines distinct. Overrides/exclusions need reasons and review under the selected policy. Detect invalid options, unknown enabled tools, malformed patterns and stale exceptions rather than silently ignoring them. Required framework concerns remain owned by their separate contracts.
- Human readability and concept ownership remain review obligations. A selected existing formatter can enforce layout; a max-line rule cannot prove cohesive design. Do not silently add a formatter dependency, arbitrary external-command runner or plugin system to this scope.

The following is a proposed configuration shape, NOT usable new syntax in the current CLI. Reuse the existing rules section; place lint-wide baseline metadata in the tooling topic rather than duplicating rule selection:

```json
{
  "schemaVersion": 1,
  "source": {
    "roots": ["."]
  },
  "rules": {
    "source-naming": {
      "enabled": true,
      "exclude": ["src/generated/**"]
    },
    "file-length": {
      "enabled": true,
      "severity": "error",
      "maxLines": 500,
      "exclude": ["src/generated/**"],
      "overrides": [
        {
          "files": ["src/legacy/**"],
          "maxLines": 650,
          "reason": "Reviewed transitional legacy scope"
        },
        {
          "files": ["src/legacy/large-parser.service.ts"],
          "maxLines": 750,
          "reason": "Specific approved exception"
        },
        {
          "files": ["**/*.test.ts"],
          "maxLines": 750,
          "reason": "Reviewed fixture/scenario scope"
        }
      ]
    },
    "frontend-i18n-copy": false
  },
  "tooling": {
    "lint": {
      "baseline": ".stavel-config/lint-baseline.json",
      "ratchet": "no-new-or-worse"
    }
  }
}
```

This illustrates the requested 500/750/global/pattern/file/exclusion controls, not selected final values or a schema amendment. Keep source/document naming independent. Define test/generated scopes explicitly and preserve existing accepted configuration behavior through any versioned change.

## Ratcheting and open choices

Recommended baseline: identify debt by stable rule ID and normalized file path, store the relevant numeric metric for length, and bind the baseline to its policy/rule versions. Existing 640-line debt under a 500-line rule can be accepted at 640 while a new 501-line file or growth to 641 is rejected. A fixed warning-count budget cannot prevent one resolved violation from being exchanged for a new one.

Baseline creation must be explicit and previewable. Normal lint is read-only. A tighten-only update can lower allowances and remove resolved entries; accepting growth, changing rule versions/formatting policy or carrying debt across renames needs an explicit reviewed transition. Report accepted debt, active/new/worsened/resolved findings separately. Decide how ratchet failures interact with warning severity and exit codes; opting into a gate should not silently escalate an unrelated warning policy.

Two focused product choices were asked during EXPLORE and remain pending unless the owner answers: (1) block new violations plus per-file growth, versus new violating files only; (2) disable a tool in config, versus also physically omit its implementation from custom exports. The recommendations are per-file no-new-or-worse and configuration disabling. Silence does not accept those choices. Bundled-code omission, if selected, requires distribution/runtime closure design; ordinary disabling already has a working mechanism.

Remaining technical DESIGN work: final schema and validation, exact precedence/glob semantics, disabled/empty-rule behavior, missing configuration and standalone lint use, versioned baseline identity/rename/tightening, default and diagnostic exit behavior, formatter adoption, compatibility with current check/API defaults, shared plan/type ownership and a staged refactor contract. No story decision is needed during EXPLORE.

## Verification and next action

Read-only source inspection, AST inventory, eight library option probes, a terminal-newline boundary probe and actual unknown-lint refusal establish the observations above. They do not implement lint, prove architectural quality or certify a refactor. MenuLogiq's application lint wrapper was inspected, not executed against its working tree.

The normal `npm test` runner was invoked through the already verified Node 24.23.0/npm runtime with its actual npm environment: all 494 cases completed, 493 passed, zero failed and one platform case was skipped. The source test runner, assertions and time limits were unchanged. This is a current passing supported-runtime run; it does not retroactively change the earlier recorded Node 20 timeout results. `npm run check` returned zero diagnostics and `git diff --check` passed.

An actual fresh standalone export passed its no-write preview and wrote 114 files on application. The exported code-quality philosophy contains the new readable-progression section. The filled local profile and this private recon are absent from that export, as required by catalog ownership. No installed personal skill or committed baseline was changed. The full test log and receipt hashes are retained under `.stavel/runtime/code-quality-explore/` alongside the inventory/probe receipts.

Next: resolve the two material choices, then DESIGN the checking/configuration/inventory contract and a small planning/effects pilot with behavior-preservation acceptance. Use existing rule infrastructure, fix the reproduced threshold/counting/option-validation gaps in the selected implementation scope, and retain current known test limitations separately. Capability status owns the lifecycle and next action; this document is not a second backlog.


## VIBE delivery after this exploration

The measurements/proposals above describe the pre-implementation exploration. Under user:2026-12-03:vibe-open-work-items, the selected optional lint engine/configuration/ratchet and planning/effects module pilot were implemented. The [current design](linting.design.md), [focused evidence](readable-code-linting.verification.md) and [integration evidence](../../skill/guided-workflows/open-work-vibe.verification.md) own the resulting behavior and verification. Existing larger source modules remain visible debt; neither line counts nor this delivered pilot establish repository-wide human readability. Capability work owns actual completion and separate release qualification.
