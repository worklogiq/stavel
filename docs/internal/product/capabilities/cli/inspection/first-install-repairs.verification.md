# First-install scan, CLI and setup-repair verification

<!-- mdcomposer:meta
title: "First-install scan, CLI and setup-repair verification"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Authority and provenance

Source: the owner's Windows/Claude first-install report and 2026-12-03 instruction to work the open backlog in VIBE with delegated implementation. The semantic source changes are AI-assisted and nondeterministic. Their concrete diff, behavioral tests and limitations require review; deterministic plan application does not prove the selected repair correct. No commit, push, host-home replacement or publication was performed by this slice.

## Delivered boundaries

The [filesystem owner](../services/filesystem/filesystem.design.md) defines iterative asset walking and Git-aware working-tree inventory. Inspect/questions and repository Markdown checks use the shared inventory. Ignored state is omitted without walking its tree, tracked deletions are omitted and untracked source remains visible. Disappearing inputs refuse with the filename. Optional --progress sends scan counts to stderr without corrupting stdout JSON. This repairs the identified recursive result-spreading and null-digest mechanisms; it is not a measurement on the adopter's original repository.

CLI --version/-v prints the installed version; contextual help emits readable text unless --json is selected. Apply help and refusal explain the original-folder binding and recovery-journal implications. Retargeting remains unsupported. The [checking owner](../checking/checking.design.md) defines optional --managed-only attribution, retaining full checks as the default and preserving framework structure/routing/integrity checks in the scoped view.

The [initialization owner](../initialization/initialization.design.md) extends repeat setup's preserving previews to missing exact manifest-pinned assets and supported work-schema migration. Doctor and init share pinned-byte recovery even after a document's target was relocated. Existing amendments are untouched. Every setup gap must be repairable before generic init completion is offered. Missing editable templates, custom product records, unknown work inventories and unavailable original bytes retain specific gaps instead of receiving invented replacements. Healthy manual adoption remains supported without creating a manifest.

## Executed evidence

On Windows with Node 24.23.0, isolated esbuild-bundled filesystem, decisions, checking, initialization and doctor suites ran together: **51 cases, 50 passed, zero failed, one expected Windows permission skip**. Raw local receipt: .stavel/runtime/vibe-scan/services-rerun.log. The runner used source services and temporary real filesystems; actual built adapter checks remain part of integrated verification.

Relevant independent assertions cover a synthetic 150,000-file directory that previously exceeded spread argument limits; real Git ignored/untracked/tracked-ignored/deleted names and nested targets; no-write inspect/questions; a file deleted between inventory and hashing; full versus managed-only legacy/managed link diagnostics; exact relocated doctor restoration; init preview and dry-run preservation; apply/readiness, rollback and stale-preview refusal; work-schema migration and rollback; unchanged custom files and unsupported editable-owner reconstruction.

An isolated reproduction of the old output.push(...subtreeNames) mechanism with 150,000 names on Node 24.23.0 produced RangeError: Maximum call stack size exceeded. The repaired walker regression accepts that width. Receipt: .stavel/runtime/vibe-scan/spread-reproduction.json. This isolates argument spreading from directory depth; the original adopter crash is still supported by their report rather than a run on their private repository.

The initial combined run caught two newly introduced issue templates without required metadata and an alignment-refusal precedence regression. The templates were corrected by their owner and alignment is now validated before setup-repair preview. The rerun above includes those corrections. Actual first/repeat CLI timings, full-suite results and final packed artifact identity are owned by integrated VIBE verification; this local pass does not imply a platform matrix or native agent invocation.

A final filesystem-only run passed all 13 cases, including invalid-Git-state and unavailable-Git regressions. A detected Git repository that cannot be read, including when the Git executable is unavailable, refuses with a located diagnostic instead of silently entering its ignored data through the fallback walker. Raw local receipt: .stavel/runtime/vibe-scan/filesystem-final.log.

## Remaining external acceptance

INIT-04 still requires observed discovery/reload and actual invocation of the complete selected skill before adoption and after combined init. Published Claude sole-copy invocation testimony and earlier native Codex project evidence qualify their stated artifacts/profiles; they do not prove a newly changed candidate's before/after host behavior. Onboarding onb-04 depends on that genuine upstream closure; rel-02 depends on all integrated upstream gates; rel-03 requires a frozen final candidate and its declared matrix. GitHub's actual diagram rendering is distinct from successful local parsing/rendering. Historical npm 0.1.0 publication is complete, while these source changes cannot be republished as the same version or accepted from historical artifact hashes.
