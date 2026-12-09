# Origins and extraction decisions

<!-- mdcomposer:meta
title: "Origins and extraction decisions"
kind: "overview"
state: "accepted"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-04"
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

Stavel generalizes the documentation and AI-development practices developed for MenuLogiq, at the repository owner's request. The portable text and tools were written for this package; this is not a dump of an application's internal documentation or code. No claim of measured effectiveness is made from that provenance.

## December 3 code-readability exploration

The owner requested renewed comparison with MenuLogiq's code-structure philosophy and code tools. The inspected checkout was `C:/Users/steve/Projects/menulogiq`, HEAD `e01c01e49a40e4565abed3bebae87ce36eb31c98`; the selected tracked source files had no local modifications. Sources are `docs/internal/philosophies/code-structure.philosophy.md`, `docs/internal/philosophies/file-naming.philosophy.md`, `tools/code/file-length.linter.js`, `tools/code/code-file-names.linter.cjs` and `tools/code/lint.js`.

The [code-quality philosophy](../philosophies/code-quality.philosophy.md) now makes readable progression, whitespace, small cohesive modules and owned type contracts explicit. Those general principles come from the source philosophy and the owner's current instruction. Stavel's implemented responsibility directories and types-file convention stay in its local profile. MenuLogiq's application roots, React/container conventions, arrow-function preference, command names and fixed thresholds are not exported as universal requirements. Source text contains encoding artifacts; the amendment preserves the underlying meaning rather than reproducing those artifacts.

MenuLogiq's filename linter has a legacy allowlist with stale-entry checks, while its file-length command uses a default 500-line warning and optional warning-count budget. These are reference implementations inspected during exploration, not newly copied Stavel tools. Stavel now provides configurable glob limit overrides, file/line-width debt ratcheting and the optional `stavel lint` command, documented in the [portable linting guide](../../public/linting.guide.md). Existing code-quality/catalog membership supplies the portable philosophy; no new asset or application-specific tool was silently added to exports.

## December 5 structured execution-response exploration

Source: user:2026-12-05:explore-structured-execution-responses. At the same clean MenuLogiq commit e01c01e49a40e4565abed3bebae87ce36eb31c98, the owner requested comparison of execution-slice and chat-response templates. Inspected sources are docs/internal/prompts/execution-strict-mode-c.prompt.md, execution-script-executor.prompt.md, execution-script-guide.prompt.md and execution-script-author.prompt.md, plus docs/internal/templates/execution/execution-prompt.template.md, execution-slices.template.md, macro-execution.template.md and project-phase-status.template.md. Their actual response patterns are embedded in the STRICT prompt; the guide prompt explicitly consumes executor replies to propose continuation prompts.

The source-only response exploration at docs/internal/_archive/product/capabilities/skill/guided-workflows/structured-execution-responses.recon.md and its owner-local candidate template capture that reporting/handoff concept. They do not import MenuLogiq's app-specific checks or blanket blocking policy. No new portable asset, active prompt change, accepted response configuration or native-agent behavior claim is introduced in this exploration. Portable extraction, skill routing and real host verification remain a subsequent selected slice.

## December 5 architecture-refinement instruction

Source: user:2026-12-05:refine-stavel-architecture. The source-only architecture refinement at docs/internal/product/contracts/framework/adoption-architecture.design.md reconciles actual MenuLogiq/Fortitune evidence and the interrupted implementation. The owner explicitly preserves native project management as a core capability while making participation in its storage optional. Workflow policy and mode/skill guidance now establish sufficient PLAN followed by strict EXECUTE as the minimum implementation boundary, including VIBE, and accept sufficient authoritative external context without duplicate native registration. These are direct user requirements, not claims that MenuLogiq alone establishes the desired framework architecture.

The broader distribution, taxonomy/naming, evidence/storage and adopter-migration proposals remain separately identified in that owner. Existing pinned baselines and historical evidence have not been migrated merely by changing guidance. Framework manuals legitimately remain Stavel-owned; the proposed adoption correction must distinguish those from repository-owned policies instead of deleting the source framework knowledge.

## December 6 execution-response integration

Source: user:2026-12-06:implement-structured-execution-responses. Archived MenuLogiq auth-boundary, core-entity-tag-library, workflow-template-parameters and service-oriented-express-runtime-split execution prompts require a status-first report with changed files, slice-specific results, commands, governing docs/boundaries and actual tracker synchronization. Stavel now keeps that shared chat structure in the already packaged STRICT prompt; the source skill, EXECUTE, VIBE and template navigation route to it. COMPLETE/PARTIAL/BLOCKED retain Stavel's scoped outcome meanings rather than importing OK or a blanket stop policy.

The owner-selected cadence applies after code changes, including incomplete iterations; requirements discussion can remain conversational. No new document kind, runtime schema, catalog entry, adopter file, tracking requirement or per-response artifact was added. The former owner-local candidate is deprecated, leaving one canonical format. Runtime/export checks and observed agent use remain distinct evidence; the actual source-only execution record is docs/internal/_archive/product/capabilities/skill/guided-workflows/structured-execution-responses.recon.md.

## Extraction map

| Source family in MenuLogiq | Portable owner | Deliberately left local |
| --- | --- | --- |
| AGENTS and canonical-document rules | [Constitution](../process/development-constitution.policy.md), [adoption](framework-adoption.guide.md) | App paths, commands, and local precedence |
| AI assistance and execution prompts | [AI collaboration](../philosophies/ai-collaboration.philosophy.md), [modes](../process/prompts/index.md) | Persona names and project-specific execution invariants |
| Product and project management | [Product intent](../philosophies/product-intent.philosophy.md), [lifecycle](../process/development-lifecycle.policy.md) | Restaurant/SaaS priorities and issue taxonomy |
| Code structure and naming | [Code quality](../philosophies/code-quality.philosophy.md) | Language-specific styles/source suffixes and fixed thresholds; default documentation taxonomy is now portable |
| Domain core, adapters, backend, API architecture/client/docs | [Architecture](../philosophies/architecture.philosophy.md) | Express, React Query, Zod, package names, route/header contracts |
| Data model and database | [Data and persistence](../philosophies/data-and-persistence.philosophy.md) | PostgreSQL schemas, tenant columns, sharding strategy |
| Frontend, UX engineering, accessibility, testing IDs | [Interfaces and accessibility](../philosophies/interfaces-and-accessibility.philosophy.md) | UI stack, component suffixes, admin selector mandates |
| Testing | [Verification](../philosophies/verification.philosophy.md) | Specific runners and inconsistent historical runner references |
| Observability | [Observability](../philosophies/observability.philosophy.md) | Provider, telemetry library, header format |
| Infrastructure as code | [Delivery](../philosophies/delivery-and-infrastructure.philosophy.md) | Terraform, hosting/DNS providers, environment names |
| Developer tooling | [Tooling](../philosophies/tooling.philosophy.md) | Package manager, wrapper names, browser harness |
| Public docs and linking policy | [Documentation](../philosophies/documentation.philosophy.md) | Public-help renderer, embed syntax, company publication model |
| Design/execution template families | [Templates](../templates/index.md) | IAM, tenant, billing, and app-specific fields |
| Consistency/security audits | [REVIEW](../process/prompts/review.prompt.md), [security](../philosophies/security-and-privacy.philosophy.md) | Blanket whole-repository audits for every small task |

## Deliberate improvements during generalization

- One consistent lifecycle phase vocabulary and separate working modes.
- Required algorithms and mechanisms protected from silent simplification.
- A research route that separates conformance from demonstrated value.
- Routine reversible choices remain autonomous; only material contract decisions block dependent work.
- Current explicit user instructions and existing authorization retain precedence.
- Proportional documentation rather than mandatory full packets for minor changes.
- Distinct accepted intent, observed behavior, proposals, and implementation evidence.
- Structural tooling explicitly does not certify semantic compliance.

An earlier experimental WARP adoption remains outside this restart. It is historical context, not evidence that WARP's runtime or development problems are solved. Downstream adaptations should preserve their own existing owners and carry only shareable material upstream.


## Stavel extraction scope

The owner's 2026-11-25 instruction broadened extraction to MenuLogiq-derived documentation taxonomy, generic mdcomposer mechanics, configurable Markdown policy checks, optional JavaScript/TypeScript rules, question-led bootstrap/adoption/migration and contribution profiles. Package consumers retain their own source conventions and operational authority. The [complete philosophy matrix](philosophy-extraction.overview.md) records all source families and discrepancies.

Standalone mdcomposer owns generic composition/index/navigation/metadata/link mechanics. Stavel owns methodology, aligned project decisions and selected policy checks. MenuLogiq remains an independently configured consumer; its runtime, seeds, provider operations and business rules are not exported into this framework.

The explicit asset catalog excludes this package's filled profile, requirements/design, local decisions and historical execution evidence. The predecessor's 57-path rename map is retained only as historical provenance, outside the runtime and portable exports. Earlier measured claims remain historical evidence; Stavel requires its own verification.

On 2026-11-26 the owner selected a fresh Stavel 0.1.0 repository and Git history on main. The implementation originated from the complete predecessor snapshot 962f647; its full Git history, installation and CI evidence were backed up before retirement. The current product uses only Stavel interfaces, without predecessor command aliases or automatic legacy adoption. MIT attribution and accepted portable principles are preserved.

Later on 2026-11-26 the owner selected product as the configurable capability-document home instead of imposing MenuLogiq's platform category. This source repository's documentation and active directory-based execution packet moved to docs/internal/product. Executable default-profile role changes and configurable adopter placement remain planned; the local move alone does not establish those capabilities. Historical path maps retain their original destinations.


The owner's subsequent 2026-11-26 correction identified the existing CLI as a sibling capability and guided workflows as a skill feature. Source docs were reorganized accordingly with preserved references. The new portable [ownership philosophy](../philosophies/capability-ownership.philosophy.md) and [CLI philosophy](../philosophies/cli-tools.philosophy.md), plus source skill discovery guidance, originate from that explicit correction rather than a claimed new MenuLogiq extraction. The asset catalog includes those generic philosophies. Filled CLI feature/service designs, test-gap matrix and source status records remain local. Structured ownership diagnostics and missing service tests remain planned; documentation presence does not establish agent behavior or service coverage.


The owner then selected colocated tests specifically for Stavel and configurable test placement for adopters. Existing suites moved beside their public API/rule/package owners; generic defaults remain repository-following. The portable [placement guide](test-placement.guide.md), optional decision and typed testing policy originate from that instruction. Inspection supplies heuristic evidence and aligned init persists policy; automatic language recommendations/enforcement remain planned. The filled local testing philosophy is excluded from adopter assets.


The owner's subsequent mode correction separates DESIGN documentation, PLAN execution setup and EXECUTE implementation, broadens EXPERIMENT to learning/POCs and defines VIBE as the combined philosophy-preserving workflow. Source prompts, CLI help and skill help routing now express that direction. The follow-up instruction makes PLAN ask about stories by default and adds an overridable init-seeded story template. The new portable [story guide](story-workflow.guide.md) and template originate from these explicit choices. Story kind registration now uses the existing default profile as the canonical fallback registry, removing the drift previously reproduced in the public validator. Deterministic story/packet orchestration and enterprise tracker integration remain separate work.

## Guided workflow implementation extraction

On 2026-12-02 the owner selected a shared docs/internal/ideas home for this repository and new default-profile adopters. The portable taxonomy, IDEA prompt and configuration guidance now distinguish document placement from capability-owned lifecycle state. Existing owner-relative overrides and pinned baselines remain supported. This is a direct Stavel product choice, not another MenuLogiq extraction; the filled local migration decision and idea records remain excluded from portable assets.

IDEA capture and local commit/push guards originate from the owner's 2026-11-27 instructions after a protected-branch workflow violation. They are new Stavel mechanisms, not a further MenuLogiq extraction. The portable IDEA prompt, guard guide and standalone runner are explicit catalog members. Filled idea/design/execution records remain local; the runtime invokes no model or target application commands.

The owner's accepted execution answers add pinned repository policy, topic overrides, stable artifact/section/question amendments, guided sessions, pointer-owned work, reviewed repairs and packet lifecycle operations. Generic design fields were compared with MenuLogiq templates for backend responsibilities, architecture, accessibility, authorization, observability and documentation/help. The portable assets contain generic prompts and no MenuLogiq tenant/business/provider/host or frontend-library conventions. mdcomposer remains the separate canonical Markdown engine. The new [provenance guide](change-provenance.guide.md) and [commit conventions](commit-conventions.guide.md) originate from explicit owner instructions. Source config, filled designs/status and trial evidence remain outside portable skill membership; runtime state stays outside committed policy.


## Publisher onboarding and portable navigation

The owner's first-release execution instruction adds source/package onboarding and contribution guides. Those publisher-specific routes are not adopter policy. The explicit catalog now maps the generic [portable public navigation](portable-public-guides.overview.md) to the adopter's public index, while the source/package public index retains installation and contribution navigation. Catalog-relative links are rewritten through the selected adopter taxonomy; standalone skill exports retain the generic source owner and its complete portable references. No source CONTRIBUTING.md, filled local profile, release draft or execution evidence becomes an adopter asset.


## December 3 VIBE workflow and tool extension

Source: user:2026-12-03:vibe-open-work-items. The portable catalog now includes TASK and PHILOSOPHY prompts, a repository-editable task template and separate issue templates. TASK retains capability-owned lifecycle and uses a configurable shared tasks home; PHILOSOPHY updates relevant policy and navigation. Optional linting, ignore-aware repository inventory and adoption taxonomy customization extend the existing CLI. These changes are AI-assisted selections, not an automatic extraction of MenuLogiq application conventions. Current scoped evidence belongs to the open-work VIBE verification; no new npm publication or unmeasured host parity is implied.


## December 6 architecture continuation and reference fidelity

Source: user:2026-12-06:resolve-remaining-architecture. MenuLogiq e01c01e49a40e4565abed3bebae87ce36eb31c98 remains the read-only reference; relevant philosophy files were clean at comparison. Restored applicable normative detail from its code-structure, domain-core, backend-technical, adapters, api-client and UXE technical guidance within Stavel's existing canonical philosophy owners. The adaptation preserves IO-free selected cores, explicit dependency/configuration boundaries, authoritative backend rules, shared schemas/constants/clients, normalized errors, correlation, frontend composition/i18n/accessibility and strict type/lint discipline. It deliberately does not import MenuLogiq package paths, providers, tenant headers, ID algorithms or UI/tooling choices as universal requirements. Source text contains encoding defects; those bytes are not copied into policy.

The user-selected core now includes slice-index and execution-prompt responsibilities alongside the existing product/requirements/design/decision/test-plan, execution-plan and macro templates. Component README defaults retain the actual What is this?, How to run locally and Canonical documentation headings. New baseline default@2 owns selected exact naming and context-sensitive story/adoption defaults; baseline 1 and historical pinned evidence remain immutable. These are AI-assisted semantic adaptations under the explicit brief; mechanical checks cannot prove the source-to-policy mapping faithful. Current architecture design/active plan own implementation readiness and observed outcomes rather than these extraction notes.

### Historical lint extraction

The owner selected MenuLogiq tools/code/code-file-names.linter.cjs at clean commit e01c01e49a40e4565abed3bebae87ce36eb31c98 as the source of 88 default terminal suffixes for the optional combo-kebab source style. Stavel adds configurable local roles explicitly; it does not claim MenuLogiq enforces this stricter identifier casing. At that historical revision, root stavel.lint.json controlled optional tools and embedded ratchet debt; the December 9 consolidation below supersedes that authority. Stavel's selected Prettier dependency/configuration and its filled lint baseline remain local; neither is an adopter requirement. Source: user:2026-12-03:lint-config-ratchet-prettier.

## December 9 product-neutral policy separation

Source: user:2026-12-09:philosophy-driven-governance-and-ecosystem-cutover. The 0.4.0 iteration retires MenuLogiq's source-role vocabulary and application-specific document kinds as universal Stavel defaults. The generic mechanisms (typed/plain naming, scoped roles, archive semantics, explicit profiles, ratchets) remain. Stavel's own accepted taxonomy/roles are explicit local overrides; reusable WorkLogiq preferences belong to the private philosophy pack and its selectable canonical configuration fragments. Historical extraction evidence above remains provenance, not current consumer policy. Root independent lint configuration and embedded operational debt are replaced by the existing canonical tooling topic and a referenced separate baseline. AI-authored local cutover mappings are nondeterministic; checked application and tests establish concrete preservation, not semantic certainty.


## Public distribution boundary

The December 9 configuration/profile cutover retains this document as source-checkout extraction history. Its personal source paths, local execution references and consumer reconciliation records are not portable inputs. Complete skill exports derive `ORIGINS.md` from the already catalogued public [extraction overview](philosophy-extraction.overview.md), preserving portable attribution with the same source in checkout and npm exports. A source absent from the selected catalog cannot fall back to local origin history. Original LICENSE and bundled third-party notices retain their exact bytes. Npm membership includes catalog-selected internal guidance and public documentation; local work and recovery evidence stays in its existing owners.
