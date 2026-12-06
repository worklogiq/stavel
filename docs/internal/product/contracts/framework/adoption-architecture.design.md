# Adoption and workflow architecture refinement

<!-- mdcomposer:meta
title: "Adoption and workflow architecture refinement"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-06
-->

## Authority, intent and current boundary

Source: user:2026-12-05:refine-stavel-architecture, the complete revised VIBE brief supplied at C:/Users/steve/.codex/attachments/c43a2b08-b9fd-4608-ada5-e6cb4c1a022a/Pasted text.txt. It supersedes the earlier simplification brief. This record owns reconciled findings and architecture proposals; the linked implementation plan owns delivery planning and actual execution evidence. It is not a standalone verification artifact or a replacement work database.

Stavel is a repository-native development management framework. Engineering governance, product/project management, native work capture, roadmaps, dependencies, execution coordination, orchestration, status and external-system integration remain intentional capabilities. Participation in native tracking is optional when sufficient authoritative context already exists. Simplification concerns duplicated authority and unnecessary artifacts, not removal of those capabilities.

The user explicitly requires meaningful PLAN before implementation, followed by EXECUTE in STRICT MODE. Existing sufficient plans may satisfy PLAN after readiness assessment. VIBE composes these activities rather than bypassing them. Strongly recommend the complete applicable lifecycle, reuse authoritative external stories/designs/plans, and do not force recreation or registration merely to invoke a mode.

Do not modify MenuLogiq/Fortitune, replace the real installed skill, publish, deploy, commit, push or merge under this task. Isolated fixtures, source implementation and verification are authorized. Preserve selected Git protection and all meaningful ownership, concurrency, recovery, baseline and evidence guarantees. No stories or standalone verification files are needed for this initiative.

## Implemented architecture endpoint

The December 6 continuation implements the selected architecture in the working tree on refactor/workflow-and-adoption-refinement. The older audit and candidate descriptions below explain the design history; they do not describe outstanding implementation decisions. The completed execution record (see Historical context) owns actual qualification, failed checks, remediation, independent review and remaining limits. No publication, installed-skill refresh or reference-repository migration is implied.

One asset catalog (schema 2) declares stable identity, destination, ownership, selection and purpose. A shared classifier serves complete offline skill delivery and repository adoption, including schema 1 compatibility. New default@2 selects lean delivery, nine core customizable templates and optional specialized templates. Adoption manifest 3 distinguishes managed files from mutable repository template seeds; ordinary refresh preserves local policy/templates. Coherent local navigation links to selected local authority or registered offline stavel://framework sources. Explicit lean migration retires only provably unchanged unused assets, retains historical pins and local modifications, and prevents resurrection. Legacy profile/manifest interpretation remains available until selected migration.

The new baseline contains the exact 53 active document kinds, four active execution patterns, four archive-only kinds, two archive patterns and 88 source-role suffixes. The first-dot parser preserves dotted kinds; archive exceptions require actual configured containment. Semantic artifact responsibilities map to these accepted filename forms rather than inventing kinds. New owner roots include concepts, infrastructure and tooling. Baseline 1 and this checkout's pinned policy remain unchanged.

Native participation is selected through workflow.work.participation; new lean setup is on-demand. workflow.work.backend selects markdown or legacy-json. Explicit versioned Markdown work tables own capture identity, original intent, current accountable record, coordination and lifecycle history. An execution plan's bounded delivery table owns its graph; slices own execution results; progress is derived rather than dual-written. Existing list/status/JSON operations report the selected canonical sources. Duplicate IDs, ambiguous owners and conflicting authorities refuse. Source inventories include newly discovered native records in stale-plan checks. The checked writer, locks, journals and exact recovery preimages remain shared infrastructure.

Packet schema 2 and typed SourceReference v1 support exact file, bounded section, verified Git commit/blob, and retained content-addressed objects. Bounded evidence uses stable stavel:evidence delimiters with hashes outside the body. Committed matching inputs use verified Git references; unavailable or uncommitted inputs use deduplicated exact-byte fallback objects under .stavel-config/evidence/sha256. Reads never manufacture source evidence. Generic mutation schema 4 and work schema 2 seal the references and discovery readsets; legacy formats retain their validators. Missing or tampered historical sources refuse. Archive location events preserve frozen legacy JSON bytes while checked current references follow relocated records.

Explicit native migration validates the projected identity/dependency/authority graph and freezes legacy sources before transferring current authority. Unsupported, unavailable, shared or ambiguous mappings remain actionable refusals; automatic reactivation of closed frozen legacy work is not supplied. Roadmaps and optional phase-status retain their meaningful document responsibilities; this change does not invent another roadmap reporting engine or external provider integration.

New story policy ask-when-relevant is distinct from legacy ask. Explicit ask/always/never and pinned selections retain their meanings. PLAN and strict EXECUTE remain mandatory; selected review policy determines required approval. External work context remains authoritative without native registration. Reference philosophies and templates retain conditional normative engineering detail; semantic review remains necessary for actual target adaptation.

## Interrupted work audit (historical)

Repository source baseline: 77261f7d438b0c0abae764a53eef08ab160629e4. Current task branch: feat/adoption-simplification. Earlier uncommitted work comprises the --v bugfix task, philosophy-sharing idea, structured-response exploration/candidate and their status/navigation/origins edits. These remain separate accepted captures; do not discard or treat them as implemented features.

The interrupted first iteration also left partial updater changes in CLI dispatch/help, managed CLI types/rendering and initialization stale guidance. They were inspected, not assumed complete. At the revised-brief audit, managed-skills.cli.ts referenced a new output module not yet present, and no updater tests had completed. Preserve and finish that bounded change through the plan below; do not claim the partial tree builds or that any user skill has refreshed.

## Reconciled source findings (initial audit)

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

## Selected requirements and design development

Provenance: source comparisons are observed facts; the initial architecture and migration mappings below were AI-authored semantic proposals against the revised brief. Those selections are nondeterministic judgments. Hash-checked application can be deterministic without proving the selected transformation correct. Selected implementations and isolated migration evaluations are reported at the endpoint and in the execution record; no real adopter migration or reference-repository conversion was applied.

### Composable workflows and minimum implementation discipline

Selected by the revised user brief: modes accept sufficient external or existing authoritative context. Native IDEA/TASK registration and predecessor invocations are not gates for EXPLORE/DESIGN/PLAN/REVIEW. PLAN and strict EXECUTE remain required implementation activities. Planning sufficiency includes outcome, scope, requirements, philosophies, accepted design/intent, defining mechanisms, dependencies, boundaries, acceptance, verification and material risks. Small work can state these concisely; significant changes need durable design and coherent execution slices.

EXECUTE assesses an existing plan rather than demanding a Stavel packet. Material design/planning defects return affected work to DESIGN/PLAN; routine decisions within accepted scope remain delegated. Verification remains required without a separately invoked REVIEW. Closure reports actual evidence and limitations; archive only delivery artifacts after real completion. Existing configured story policies retain their meaning; the new default uses ask-when-relevant.

### Explicit distribution ownership

Selected structure: retain one canonical asset registry with typed ownership and explicit inclusion/purpose for each destination. The owner answered "One registry with explicit destinations" to the architecture question (user:2026-12-05:asset-destination-selection). Derive the complete offline skill package separately from the repository-owned adoption selection. Framework prompts/manuals/examples/catalogs remain available in the package. Repository output includes coherent local philosophies/policies, navigation, instructions/configuration and selected mutable templates; runtime data retains its managed locations. Do not add overlapping registries or classify every exported asset as adopted content.

A coherent implementation must update navigation/link rewriting, planning, manifest ownership, check/readiness, template sourcing and restoration together. Merely skipping guides would break inherited links. Existing ownership declarations must be explicitly retired in a selected migration so repeat init/repair cannot recreate removed content. New lean defaults must not silently replace an existing pinned configuration or delete modified/unowned files.

The implemented type shape, core membership and baseline/version transition are stated at the endpoint above. Organizational roots establish architecture, product/capabilities, concepts/contracts, infrastructure, tooling and packaging, philosophies, decisions, dev, process, selected templates and archive navigation without fictitious capabilities.

Concrete candidate: registry schema 2 assigns a stable asset ID/source/kind and discriminated delivery records. Skill delivery belongs to Stavel and keeps complete packaged references. Repository delivery identifies target, core/on-demand selection, mutable seed behavior and a concrete project-purpose reason. Runtime delivery identifies an enabled owning feature such as Git protection; journals/receipts/locks remain service outputs, not static catalog entries. One classifier/resolver should serve export, planning, template sourcing and restoration, with an explicit schema 1 compatibility adapter.

Selected baseline transition: default@2 for new taxonomy/adoption semantics, independently versioned from package/catalog/manifest. Preserve old pinned bytes and format 2 manifests until selected migration. Lean manifest 3 owns delivered-file identity/integrity without copying configuration decisions. Newer ownership formats make older CLIs refuse safely. The nine selected core templates are product, requirements, design, decision, test plan, execution plan, execution slices, macro execution and execution prompt; specialized templates remain available on demand.

Link resolution must distinguish mapped local references from supporting framework references. The current Markdown rewriter treats mapping values as filesystem paths and cannot safely accept HTTPS targets. Add typed reference handling or a focused preceding rewrite, preserving fragments/reference definitions and refusing unresolved targets. Mandatory local engineering authority must remain available without a hidden network prerequisite. Generate local indexes/routing/CONTRIBUTING for the selected footprint rather than copying Stavel navigation. Do not embed personal skill-installation paths in committed adopter docs.

Selected native activation: the owner chose "Activate native tracking on demand" (user:2026-12-05:native-tracking-on-demand). New lean init must not create management records just to enable development workflows. Explicit IDEA/TASK capture or selected native management can activate the needed tracking; preserve existing native installations and their data. This selects activation timing, not a new storage schema or permission to migrate history.

AD-1 must reconcile participation readiness consistently: initialization currently seeds a registry, checks it unconditionally and can restore/migrate it. Gate those effects/checks on selected native participation or an existing legacy native installation without removing its management capabilities. Define the shared selector with WM-1 rather than adding independently interpreted switches. Architecture/infrastructure ownership and capture must not fall back to manufacturing a capability merely to satisfy the old store.

### Work authority and integration

Selected after discussion: when native management is selected, give each fact one canonical owner. An initiative execution plan owns delivery scope/dependencies; slices own actual results; optional phase-status records own useful coordination; roadmaps own cross-initiative direction. IDEA/TASK records retain identity and meaningful capture. External trackers may own story identity/assignment/sprint status while repository docs own accepted technical intent/evidence. Status/boards derive from those sources with transient JSON and optional reconstructible caches.

JSON remains appropriate for uniquely owned configuration, manifests, integrity data, recovery and intentionally selected management records. Assess packet manifest responsibilities individually; do not remove integrity just because serialization is JSON. A storage migration must preserve IDs/history/dependencies/closure/failures/archive links, protect concurrent edits, and select a single authority rather than dual-write indefinitely. Inline execution evidence needs bounded immutable content identities or an equivalent non-circular integrity design; do not disable validation or rewrite historical pins.

The initial proposal withheld substantive storage replacement pending discussion. The owner's subsequent answers selected the canonical-record architecture and Git references with retained fallback objects; the implemented endpoint records that selection. Migration remains explicit. Architecture, concepts, infrastructure and tooling can own work without manufacturing a permanent capability.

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

The initial Stavel-only kinds were authorization-matrix, example, execution-slice, experiment, interface-design, observability-plan, story and verification. Their semantic responsibilities remain supported through conforming default@2 output forms or explicit legacy configuration. Parser, generator, schema, metadata, artifact representation and archive validation now share the selected naming semantics; committed baseline 1 remains unchanged.

## Implementation plan

The completed execution record (see Historical context) owns coherent delivery slices, readiness, actual results, review and limitations. Enduring architecture decisions and unresolved proposals remain here.

## Evaluation design

Use isolated cases for greenfield lean adoption; actual MenuLogiq-reference inheritance; mature-system preservation; external story/design/plan entry without native registration; insufficient plan refusal/preparation; strict mechanism preservation and legitimate design amendment; native project management and external tracker authority; component/capability/initiative distinction; meaningful design content; closure/archive preservation; managed updates and repeat adoption/migration.

For semantic trials, give a fresh agent the selected complete export, realistic user intent and minimum raw artifacts, without this document's expected answer. Record actual reads, artifacts, commands and diffs, then use an independent reviewer against the acceptance. Tests may prove parser/routing/preservation/packaging behavior; they cannot establish useful architecture or faithful agent behavior by themselves. The earlier external-work-item workflow trial and later response-format trial completed as recorded by their owners; they do not verify the still-changing lean adoption, work backend or versioned evidence implementation. The active execution record owns subsequent actual trial results.

## Previously open decisions (resolved December 6)

At the earlier iteration endpoint, core seeds, work authority/evidence and the future story default required discussion. The December 6 continuation below records the selected answers and ensuing implementation scope. The owner has selected one registry with explicit destinations and on-demand native activation. Native management stays powerful but optional, JSON is not categorically forbidden, and PLAN/EXECUTE/STRICT are mandatory. Do not reopen these settled requirements.

## December 6 continuation: selected scope and work-authority design

Source: user:2026-12-06:resolve-remaining-architecture, the full revised VIBE brief at C:/Users/steve/.codex/attachments/59a89e4f-a4b2-44a6-864b-bcb714d5d061/Pasted text.txt. This continues the same initiative. The earlier interrupted-work findings remain historical observations; WF-1, UP-1 and the later response-format integration have actual evidence in their owning records. The current branch is refactor/workflow-and-adoption-refinement. No new commit, push, merge, publication, installed-skill mutation or reference-repository modification is authorized by this continuation.

The core selection is now settled: product specification, requirements, design, decision and test-plan templates; execution plan, execution slices, macro execution and execution prompts. Specialized templates stay offline in the complete distribution and become repository-owned only when selected. Existing customization takes precedence. A product overview is a concise entrypoint, not a second independently maintained product specification. The existing single-slice task template does not replace the missing slice-index and execution-prompt responsibilities.

New baseline default@2 selects ask-when-relevant stories, explicit asset destinations and the exact audited naming convention. Explicit ask retains its existing per-PLAN meaning; always and never remain intact. Existing pinned baseline 1 is not rewritten. Review requirements come from effective repository policy; the default substantial-design recommendation is not an approval gate.

### Legacy and selected canonical authorities

The owner selected derived progress from these canonical records on December 6. The endpoint above describes the implemented representation; execution evidence establishes its tested boundaries.

| Fact | Legacy authority | Selected authority |
| --- | --- | --- |
| Capture identity, original request, provenance, external association | Capability work record plus referenced capture Markdown | Capture Markdown owns stable ID, request and relationships once |
| Work lifecycle, phase, blockers, next action, history | Capability status JSON | Current accountable execution/capture record; derive delivery progress from slices, with explicit coordination pause/cancel/closure on plan |
| Slice membership, dependency graph and design/review inputs | Packet manifest | Execution plan owns declared graph and scope; structured metadata makes relationships machine-readable |
| Slice execution status, checks, review and result | Embedded stavel:execution slice record | Slice remains owner; preserve useful record protocol and evolve it explicitly |
| Macro table and aggregate reports | Derived from manifest and slices | Derived from plan graph and slices, never a second editable lifecycle ledger |
| Acceptance of a document | mdcomposer metadata, separate from execution | Keep document acceptance separate from execution progress |
| Initiative milestones, assignments and coordination | Mixed records, capability blockers/nextAction | Optional project-phase-status owns coordination only when useful, without duplicating slice lifecycle |
| Baseline/configuration, file ownership, integrity pins | Configuration and manifests | Retain uniquely owned structured data; no serialization ban |
| Writer locks, snapshots and recovery receipts | Runtime locks/journals | Ignored runtime state remains service-owned and recoverable |
| Historical implementation/design evidence | Whole-file hashes, copied frozen inputs | Versioned references to bounded evidence and exact design bytes, with availability enforced |

### Proposed developer experience and representation

Example, not new CLI behavior: a native checkout captures `TASK` for checkout validation. The capture could live under docs/internal/tasks/checkout-validation.recon.md and carry a compact versioned stavel:work block with role capture, stable ID CHECKOUT-12, original source and its execution-plan relationship. It preserves original intent rather than also maintaining a second delivery-state field.

PLAN creates docs/internal/architecture/execution/checkout-validation/checkout-validation.execution-plan.md only when that scope warrants a durable plan. It owns outcomes, acceptance, required mechanism, dependencies and links to two slice records. Slice files use the accepted execution-prompt filename form and own their execution blocks and observed results. The macro-execution file presents a derived table. A small defect can retain capture and bounded execution in sections of one record with distinct roles instead of producing this entire set.

Proposed representative output using the existing command surface:

```text
stavel work list
CHECKOUT-12  active  1/2 slices complete  next: reject invalid batch before writes

stavel status --json
{ "state": "ready", "items": [
  { "id": "CHECKOUT-12", "status": "active", "completedSlices": 1,
    "totalSlices": 2, "sources": ["...execution-plan.md", "...execution-prompt.md"] }
] }
```

These are proposed output examples, not recorded executions or a finalized JSON schema. The existing legacy CLI continues reading its selected backend until an explicit migration. Capture-to-plan promotion preserves the capture identity; existing external story IDs remain external, with technical plan/evidence linked rather than a replacement story. Closed status derives from completed accepted slices plus successful explicit closure checks; a percentage or document state alone cannot close work. Archival rebases owner references and preserves identities, checks and failures.

Discovery should inspect configured roots, using Git inventory including untracked eligible records where available and an ignore-aware filesystem fallback otherwise. Only explicit versioned role/identity metadata registers work; ordinary design documents do not become work items automatically. Duplicate identities and conflicting declared authority refuse instead of choosing arbitrary winners. Ignored indexes are reconstructible caches, never a second authority. Architecture, infrastructure, tooling and concepts can own initiatives without capability fiction. Existing commands retain their roles; no provider integration or report-command proliferation is required.

Mutations use the existing checked planning/application boundary: resolve all contributing source bytes, hash inputs, validate identity/graph/authority, acquire applicable locks, revalidate and journal effects before writes. A derived macro refresh is checked against the same inputs. Unrelated concurrent edits are preserved; changed authority sources cause stale-plan refusal. Recovery restores exact preimages, not regenerated prose. Complete source sets appear in machine-readable reports so a cached or incomplete result is distinguishable from complete discovery.

### Selected evidence and historical-reference direction

Use an explicitly delimited versioned evidence section with stable evidence ID and deterministic exact-byte content hashing. A slice result refers to that section's identity/hash; the hash sits outside the bounded body, avoiding whole-document self-reference. Reports retain failed commands, remediation, review and source identity. Updating unrelated prose leaves sealed evidence valid; amending sealed evidence creates a new version and retains the earlier bytes. Closure checks resolve the actual body and verify its hash rather than trusting a claimed result.

For committed design input, a reference can record Git object/revision, repository-relative path and independent SHA-256 of the resolved bytes. Verify actual Git content and digest without network. Git history is not an availability guarantee: shallow clones, pruning, missing repositories and offline use require an explicit source-unavailable refusal or an exact retained object. Uncommitted inputs cannot truthfully cite HEAD. A recommended fallback is deduplicated tracked content-addressed objects only for unavailable/uncommitted source versions or explicitly portable closure. These objects hold exact source/evidence bytes; they are not competing editable philosophy/design documents. No permanent copy is required for every ordinary design revision.

The owner selected Git references with retained fallback objects on December 6. Retaining every historical input object was considered but not selected as the default. Missing source remains an explicit unavailable/refusal result; Git identity alone does not prove availability. The endpoint above identifies the implemented store, delimiter protocol and schema versions; the execution record distinguishes positive, refusal, tamper and recovery checks from semantic trials.

Existing packets retain their legacy validator and original hashes. Explicit migration must first validate every existing proof, preserve IDs/history/dependencies/closure/failures/archive mappings, then produce one new authority through a previewable, hash-bound, journaled plan. Do not dual-write capability lifecycle forever or infer historical approval from a new format. Leave unmappable or unavailable historical sources in the supported legacy backend with an actionable reason; do not rehash to hide drift. New-format ownership versions must make older CLIs refuse safely.

### Shared native-participation boundary

The shared selector is workflow.work.participation with on-demand and native values. New lean init selects on-demand; ordinary engineering modes and read-only reports do not create management records. Explicit native setup or the first native IDEA/TASK activates the selected backend through a checked operation. An existing registry remains an active legacy installation and is never disabled merely because a new package default says on-demand. Missing legacy configuration retains its accepted behavior. Selector and backend are separate concerns, so adoption does not implement an incompatible second store. The execution record owns actual backend and migration qualification, including safe refusal limits; the design alone establishes no passing claim.

## Historical context (archived)

The [architecture refinement execution record (archived)](../../../_archive/product/contracts/framework/execution/architecture-refinement/architecture-refinement.execution-plan.md) owns the completed plan, implementation results, failed checks, remediation, independent review, distribution qualification and remaining limits.
