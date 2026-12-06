# Adoption and workflow architecture refinement

<!-- mdcomposer:meta
title: "Adoption and workflow architecture refinement"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-05
-->

## Authority, intent and current boundary

Source: user:2026-12-05:refine-stavel-architecture, the complete revised VIBE brief supplied at C:/Users/steve/.codex/attachments/c43a2b08-b9fd-4608-ada5-e6cb4c1a022a/Pasted text.txt. It supersedes the earlier simplification brief. This record owns reconciled findings and architecture proposals; the linked implementation plan owns delivery planning and actual execution evidence. It is not a standalone verification artifact or a replacement work database.

Stavel is a repository-native development management framework. Engineering governance, product/project management, native work capture, roadmaps, dependencies, execution coordination, orchestration, status and external-system integration remain intentional capabilities. Participation in native tracking is optional when sufficient authoritative context already exists. Simplification concerns duplicated authority and unnecessary artifacts, not removal of those capabilities.

The user explicitly requires meaningful PLAN before implementation, followed by EXECUTE in STRICT MODE. Existing sufficient plans may satisfy PLAN after readiness assessment. VIBE composes these activities rather than bypassing them. Strongly recommend the complete applicable lifecycle, reuse authoritative external stories/designs/plans, and do not force recreation or registration merely to invoke a mode.

Do not modify MenuLogiq/Fortitune, replace the real installed skill, publish, deploy, commit, push or merge under this task. Isolated fixtures, source implementation and verification are authorized. Preserve selected Git protection and all meaningful ownership, concurrency, recovery, baseline and evidence guarantees. No stories or standalone verification files are needed for this initiative.

## Interrupted work audit

Repository source baseline: 77261f7d438b0c0abae764a53eef08ab160629e4. Current task branch: feat/adoption-simplification. Earlier uncommitted work comprises the --v bugfix task, philosophy-sharing idea, structured-response exploration/candidate and their status/navigation/origins edits. These remain separate accepted captures; do not discard or treat them as implemented features.

The interrupted first iteration also left partial updater changes in CLI dispatch/help, managed CLI types/rendering and initialization stale guidance. They were inspected, not assumed complete. At the revised-brief audit, managed-skills.cli.ts referenced a new output module not yet present, and no updater tests had completed. Preserve and finish that bounded change through the plan below; do not claim the partial tree builds or that any user skill has refreshed.

## Reconciled source findings

| Class | Actual evidence | Conclusion and boundary |
| --- | --- | --- |
| Current implementation defect | src/planning/catalog-assets.service.ts copies every catalog asset except the hook runtime; src/export/assembly.service.ts packages the same catalog list. src/planning/documents.service.ts remaps public guides beneath internal guides. | Skill availability is wrongly treated as adopter ownership. This still exists in 0.2.0 and also existed in 0.1.0. |
| Concrete adoption outcome | Fortitune at 5e27094088ec8451a37fbc78e11fd153a620909d has @worklogiq/stavel0.1.0 in package, installed dependency and adoption manifest. The manifest owns 108 files, including generic manuals/examples/catalogs and the two relocated public guides. | Confirmed framework generation, distinct from agent-authored capability choices. The local feedback file exists but is neither exhaustive nor proof of every generating mechanism. |
| Naming defaults and generation defect | Current Stavel 35 document kinds versus MenuLogiq 53 active kinds; dotted kinds are rejected/flattened by naming and metadata generation. Legacy kinds have no archive-context gate. The 88 source-role suffixes were preserved. | Restore selected exact documentation conventions and archive restrictions across schema/generation/validation. Do not remove source roles or useful semantic artifact responsibilities. |
| Ownership mechanism and agent interpretation | IDEA/TASK capture restricts owners to capability/feature with a capability ancestor. Packet placement already permits arbitrary safe owner paths. Fortitune's platform-foundation mapping and detailed adaptation ledgers were selected by the adopting agent. | Correct capture/owner support and semantic guidance; do not claim the framework generated that entire hierarchy or required every provenance patch. |
| Persistent representation | src/work/reader.service.ts requires pointer registry plus capability status JSON; summaries derive from those declarations, not Markdown. The registry itself contains no duplicate lifecycle values. | Preserve project management while reconsidering its authoritative storage. Native registration must not become a prerequisite for standalone engineering activities. |
| Evidence representation | slice-transition.service.ts rejects packet plan/macro/slice files as evidence; execution evidence hashes whole files. PLAN does not itself automatically generate artifact.verification. | Extra result-file pressure comes from evidence restrictions plus STRICT guidance. Removing a template alone cannot safely provide inline evidence. |
| Version/integration distinction | Fortitune's governance.service.mjs pins the SDK to exactly0.1.0; managed skills already support explicit refresh with ownership/recovery. | An adopter-specific exact-version wrapper is not proof that runtime and baseline versions must always match. Package upgrade, skill refresh, local dependency update and baseline migration are separate. |
| Agent-quality gap | Existing test plans describe agent trials, while structural checks mostly prove filenames/links/state contracts. | Meaningful ownership, philosophy fidelity, plan sufficiency and design content require actual agent outcomes and independent review. |

Reference audit: MenuLogiq local HEAD e01c01e49a40e4565abed3bebae87ce36eb31c98 differs from live main 82022177c26ee0cfe1eeedf937aee236ef40c07d, but the review verified identical Git blobs for all 23 philosophy-directory files and both actual naming linters. The source-code linter is tools/code/code-file-names.linter.cjs; the referenced check-code-file-names.js path is stale. Preserve source intent, not stale links or corrupt source bytes. The infrastructure philosophy contains source corruption and testing guidance contains conflicting runner references; these need explicit scoped adaptation rather than blind copying or generic weakening.

Concurrent reference correction: a later read-only observation found substantial uncommitted Fortitune corrections, including a component rename, changes to its governance wrapper/package and relocation/removal of the former scratch feedback path. The exact-version rejection and manifest counts above describe the inspected committed/adoption snapshot, not a promise about its continuously changing working tree. Use committed 5e270940 (and original adoption 12de014a46fdd12ddf9a782151f0017143ef27b9 where relevant) for reproducible historical comparisons. This Stavel initiative did not make those reference edits.

## Selected requirements and design proposals

Provenance: source comparisons are observed facts; the architecture and future migration mappings below are AI-authored semantic proposals against the revised brief. Those selections are nondeterministic judgments. Hash-checked application can be deterministic without proving the selected transformation correct. No adopter migration or historical evidence conversion has been applied here.

### Composable workflows and minimum implementation discipline

Selected by the revised user brief: modes accept sufficient external or existing authoritative context. Native IDEA/TASK registration and predecessor invocations are not gates for EXPLORE/DESIGN/PLAN/REVIEW. PLAN and strict EXECUTE remain required implementation activities. Planning sufficiency includes outcome, scope, requirements, philosophies, accepted design/intent, defining mechanisms, dependencies, boundaries, acceptance, verification and material risks. Small work can state these concisely; significant changes need durable design and coherent execution slices.

EXECUTE assesses an existing plan rather than demanding a Stavel packet. Material design/planning defects return affected work to DESIGN/PLAN; routine decisions within accepted scope remain delegated. Verification remains required without a separately invoked REVIEW. Closure reports actual evidence and limitations; archive only delivery artifacts after real completion. The existing configured story policy remains unchanged pending the requested discussion of defaults.

### Explicit distribution ownership

Selected structure: retain one canonical asset registry with typed ownership and explicit inclusion/purpose for each destination. The owner answered "One registry with explicit destinations" to the architecture question (user:2026-12-05:asset-destination-selection). Derive the complete offline skill package separately from the repository-owned adoption selection. Framework prompts/manuals/examples/catalogs remain available in the package. Repository output includes coherent local philosophies/policies, navigation, instructions/configuration and selected mutable templates; runtime data retains its managed locations. Do not add overlapping registries or classify every exported asset as adopted content.

A coherent implementation must update navigation/link rewriting, planning, manifest ownership, check/readiness, template sourcing and restoration together. Merely skipping guides would break inherited links. Existing ownership declarations must be explicitly retired in a selected migration so repeat init/repair cannot recreate removed content. New lean defaults must not silently replace an existing pinned configuration or delete modified/unowned files.

Exact type shape, core template membership and baseline/version transition are proposed design details to reconcile before adoption implementation. New organizational roots establish architecture, product/capabilities, concepts/contracts, infrastructure, tooling-and-packaging, philosophies, decisions, dev, process, selected templates and archive navigation without fictitious capabilities.

Concrete candidate: registry schema 2 assigns a stable asset ID/source/kind and discriminated delivery records. Skill delivery belongs to Stavel and keeps complete packaged references. Repository delivery identifies target, core/on-demand selection, mutable seed behavior and a concrete project-purpose reason. Runtime delivery identifies an enabled owning feature such as Git protection; journals/receipts/locks remain service outputs, not static catalog entries. One classifier/resolver should serve export, planning, template sourcing and restoration, with an explicit schema 1 compatibility adapter.

Candidate baseline transition: default@2 for new taxonomy/adoption semantics, independently versioned from package/catalog/manifest. Preserve old pinned bytes and format 2 manifests until selected migration. A lean manifest should own delivered-file identity/integrity once rather than repeat configuration/decision JSON. Newer ownership formats must make older CLIs refuse safely. Candidate core templates: product, requirements, design, decision, test plan, execution plan and slice/prompt; other templates remain available on demand. Core membership and native-participation activation are still proposed.

Link resolution must distinguish mapped local references from supporting framework references. The current Markdown rewriter treats mapping values as filesystem paths and cannot safely accept HTTPS targets. Add typed reference handling or a focused preceding rewrite, preserving fragments/reference definitions and refusing unresolved targets. Mandatory local engineering authority must remain available without a hidden network prerequisite. Generate local indexes/routing/CONTRIBUTING for the selected footprint rather than copying Stavel navigation. Do not embed personal skill-installation paths in committed adopter docs.

Selected native activation: the owner chose "Activate native tracking on demand" (user:2026-12-05:native-tracking-on-demand). New lean init must not create management records just to enable development workflows. Explicit IDEA/TASK capture or selected native management can activate the needed tracking; preserve existing native installations and their data. This selects activation timing, not a new storage schema or permission to migrate history.

AD-1 must reconcile participation readiness consistently: initialization currently seeds a registry, checks it unconditionally and can restore/migrate it. Gate those effects/checks on selected native participation or an existing legacy native installation without removing its management capabilities. Define the shared selector with WM-1 rather than adding independently interpreted switches. Architecture/infrastructure ownership and capture must not fall back to manufacturing a capability merely to satisfy the old store.

### Work authority and integration

Proposed, pending discussion: when native management is selected, give each fact one canonical owner. An initiative execution plan can own delivery scope/dependencies; slices own actual results; optional phase-status records own useful coordination; roadmaps own cross-initiative direction. IDEA/TASK records retain identity and meaningful capture. External trackers may own story identity/assignment/sprint status while repository docs own accepted technical intent/evidence. Status/boards can derive from those sources with transient JSON and optional reconstructible caches.

JSON remains appropriate for uniquely owned configuration, manifests, integrity data, recovery and intentionally selected management records. Assess packet manifest responsibilities individually; do not remove integrity just because serialization is JSON. A storage migration must preserve IDs/history/dependencies/closure/failures/archive links, protect concurrent edits, and select a single authority rather than dual-write indefinitely. Inline execution evidence needs bounded immutable content identities or an equivalent non-circular integrity design; do not disable validation or rewrite historical pins.

No substantive storage replacement or automatic migration is selected by this proposal. The owner explicitly requested architectural discussion first. Architecture, concepts, infrastructure and tooling must be able to own work without manufacturing a permanent capability.

### Engineering reference inheritance and document quality

Selected: an explicitly chosen reference takes precedence over generic starting guidance. Read actual documents and enforcement, preserve normative strength and applicable detail, adapt only project-specific content, use one local philosophy authority and concise source/revision provenance. No mandatory per-file patch/diff/JSON ledgers. Technology-specific guidance applies when relevant rather than becoming a universal stack choice.

Document responsibilities remain distinct: product purpose/outcomes; behavioral requirements; architectural mechanisms/design; authoritative contracts; interaction/accessibility/UI expectations; enduring test plans; accepted decisions; delivery plans/results. Improve templates and guidance without creating a full packet for trivial work. Meaningful component READMEs explain responsibility/interfaces/dependencies/operation without declaring every component a capability. Mermaid architecture/data relationships apply where they clarify the actual system.

The complete philosophy review found meaningful retained behavior in tooling, product purpose, persistence ownership, verification and the recent code-readability amendment. Concrete guidance was weakened around convenience any/type escapes, lint-bypass authority, semantic constants, selected IO-free domain cores, shared clients/schemas/errors, thin transports, normalized errors, correlation and relevant frontend accessibility/i18n/composition boundaries. Restore applicable normative detail without imposing provider/package/tenant/runner choices universally. MenuLogiq's API-architecture and frontend-architecture documents are pointers, not reasons to create duplicate policy owners. Its project-management practice demonstrates owner-relative initiatives/phase status/boards rather than proving Stavel should remove management capabilities.

### Exact reference filename baseline

Observed MenuLogiq active registry (53 kinds), from tools/docs/file-names.linter.js:

```text
accessibility-plan, api-access-matrix, api-notes, app-access-matrix,
architecture-diagram, backend-design, board, canvas.design, contract,
current, cutover, dashboards-and-alerts, decision, design,
documentation-plan, devtool, draft, execution-plan, execution-prompt,
execution-slices, guide, guidelines, help-documentation, high-level.design,
iam, iam-access-matrix, iam-execution-plan, integration.contract,
integration-notes, issues, macro-execution, matrix, otel-instrumentation,
overview, persistence, philosophy, policy, product,
product-ux-requirements, profiles, project-phase-status, prompt,
public-docs.design, roadmap, recon, req, requirements, runbook,
tech-design, template, test-plan, testing-guide, ui-design
```

Anchored allowed type patterns:

```text
^execution-slice-[a-z0-9-]+\.prompt$
^slice-\d{2}-[a-z0-9-]+\.execution-prompt$
^slice-\d+-execution\.prompt$
^[a-z0-9-]+\.execution-prompt$
```

Archive-only exact types are execution-script, execution-macro.prompt, otel-dev and debug-events; archive-only patterns are ^phase-\d{2}\.execution-script$ and ^slice-\d{2}\.execution-script$. Eligibility depends on actual configured archive containment. Parse the identifier at the first dot and retain the complete remaining type. Source documentation exceptions are README.md and index.md; Stavel host-required additions must be explicit scoped exceptions with their own rationale.

Current Stavel-only kinds are authorization-matrix, example, execution-slice, experiment, interface-design, observability-plan, story and verification. Their semantic responsibilities must not be discarded merely to restore naming. Configure conforming output names or deliberate amendments. A versioned baseline transition must update parser/generator/schema/metadata/artifact representations and archive validation together; do not silently change committed baseline 1.

## Implementation plan

The owner-relative [implementation plan](execution/architecture-refinement/architecture-refinement.execution-plan.md) owns coherent delivery slices, readiness, actual results, review and limitations. Enduring architecture decisions and unresolved proposals remain here.

## Evaluation design

Use isolated cases for greenfield lean adoption; actual MenuLogiq-reference inheritance; mature-system preservation; external story/design/plan entry without native registration; insufficient plan refusal/preparation; strict mechanism preservation and legitimate design amendment; native project management and external tracker authority; component/capability/initiative distinction; meaningful design content; closure/archive preservation; managed updates and repeat adoption/migration.

For semantic trials, give a fresh agent the selected complete export, realistic user intent and minimum raw artifacts, without this document's expected answer. Record actual reads, artifacts, commands and diffs, then use an independent reviewer against the acceptance. Tests may prove parser/routing/preservation/packaging behavior; they cannot establish useful architecture or faithful agent behavior by themselves. No semantic trial has yet completed for these proposed changes.

## Decisions still to resolve

Discuss before implementing: exact delivery-record/core seed selection; canonical work-authority/migration boundaries; and future story-generation default. The owner has selected one registry with explicit destinations and on-demand native activation. The revised brief also settles that native management stays powerful but optional, JSON is not categorically forbidden, and PLAN/EXECUTE/STRICT are mandatory. Do not reopen those settled requirements.
