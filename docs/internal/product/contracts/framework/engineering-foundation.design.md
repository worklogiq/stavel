# Engineering foundation and design packets

<!-- mdcomposer:meta
title: "Engineering foundation and design packets"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
-->

The [governing TASK](../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md)
selects exactly IDEA, TASK and DEFECT and retires native story output. This is the shared
design for repository adoption and artifact ownership. It proposes changes to the
[adoption architecture](adoption-architecture.design.md) and
[documentation hierarchy](../../../process/documentation-hierarchy.design.md).
Existing policy, snapshots and installed behavior remain unchanged by this draft.

## Packet and responsibility map

| Owner | Contract and handoff |
| --- | --- |
| This framework contract | Resolve the applicable disciplines, authoritative documents and missing obligations before starting or handing off work. |
| [Native work](../../capabilities/cli/work-management/native-engineering-work.design.md) | Validate identity, parentage, criteria, progress and closure against both storage backends. |
| [Tracker interoperability](../../capabilities/cli/work-management/tracker-interoperability.design.md) | Resolve external relationships, preserve independent state and constrain exchange. |
| [Story retirement](../../capabilities/cli/planning/story-retirement.design.md) | Eliminate new story outputs, preserve historical inputs and reconcile existing consumers. |
| [Guided workflows](../../capabilities/skill/guided-workflows/work-context.design.md) | Interpret the request, discover context and use the same checked operations at each checkpoint. |

These documents form one proposed DESIGN packet. The table supplies navigation without
creating a new manifest, acceptance record or implementation plan. Apply the
[architecture](../../../philosophies/architecture.philosophy.md),
[ownership](../../../philosophies/capability-ownership.philosophy.md),
[documentation](../../../philosophies/documentation.philosophy.md),
[CLI](../../../philosophies/cli-tools.philosophy.md),
[security](../../../philosophies/security-and-privacy.philosophy.md) and
[verification](../../../philosophies/verification.philosophy.md) principles to the
corresponding boundaries. Configuration resolves applicability. Review establishes whether
the design actually preserves required mechanisms.

## Why valid repositories diverged

The [product home decision](../../../decisions/product-documentation-home.decision.md)
generalized application-specific platform, module and edge groupings into product behavior
and shared contracts. The [shared ideas decision](../../../decisions/shared-ideas-home.decision.md)
then selected a common ideas home without changing capability authority. The reviewed
repositories retain several legitimate arrangements. Some keep designs in scoped domains
with specialist templates. Others nest features under capabilities, keep registers at the
internal root or map status files under configuration. A shared philosophy source distributes
selected principles independently of consumer layout. None of those paths establishes
universal authority. Preserve semantic owners across layouts.

Configuration-only use can resolve a neutral profile, local naming and selected checks with
no baseline installation, philosophy selection or template inventory. On-demand capture
can still succeed. A product owner mapped to a development directory and an allowlist
admitting recon and story but excluding design can pass the selected checks while lacking
a viable architectural authoring path. The presence of an installed skill, an overview,
a substantive execution plan or many copied philosophies cannot establish readiness.

## Proposed conventions

For new aligned engineering adoptions use the following relative to the selected internal
home. These are destinations when content exists. Do not create an empty tree.

```text
philosophies/
product/
  capabilities/<capability>/<feature>/
  contracts/<shared-topic>/
templates/
  design/
  execution/
dev/
  ideas/
  tasks/
  defects/
```

Keep **feature ownership under a capability**. A sibling product/features directory can
present a feature index or hold explicitly mapped feature documents with a capability parent.
A flat bucket alone loses that parent. Current artifact owner validation enforces containment
and canonical overrides can reuse existing documents but cannot create missing mapped ones
arbitrarily. Prefer the nested default. Require a checked mapping extension for new sibling
placement, with containment inside the product, unique owner and collision checks. Never
drop a parent to pass validation. One small CLI can document genuine capability and feature
boundaries in one design without a separate directory per command.

Prefer dev for the three shared capture homes together. They remain discoverable before the
contributor knows an owner. This would amend the existing shared ideas default. Respect
explicit owner-relative overrides first, then configured shared homes, then the selected
baseline's fallback. Add a validated defect route alongside ideas and tasks. Include selected
homes in work discovery without narrowing prior roots. A shared folder does not own status.
Pinned consumers and Stavel itself retain existing paths until explicit reviewed adoption.
A layout change is independent of retiring stories and independent of backend migration.

Retain architecture for cross-cutting system designs, infrastructure for runtime concerns,
tooling for build concerns, decisions for shared decisions and process for lifecycle policy.
Keep developer procedures under dev and curated public documentation under the public root.
Use existing mapped equivalents. Archive holds history, never a second current authority.

## Ownership and template selection

Resolve existing canonical material first. A role can be a bounded section of an existing
owner when its policy permits. Preserve real acceptance, audience, naming and provenance.
An existing authored document need not be regenerated to match a newer template.

| Responsibility | Authority and appropriate starting point |
| --- | --- |
| IDEA, TASK, DEFECT | Native item owns identity, intent, applicable acceptance, relationships, lifecycle and tracking. Existing idea and task capture templates use recon. Add defect capture and optional reviewed issue draft support. No supplementary work synopsis. |
| Philosophy, policy, profiles | Philosophy owns principles and required mechanisms. Policy owns scoped process obligations. Profiles select application and enforcement. Reuse philosophy, project-profile and language-profile templates. |
| Product, overview, roadmap | Product owns audience, scope and outcomes. Overview or component README explains the existing system. Roadmap describes direction without committing delivery. Reuse product, product-overview and component templates where applicable. |
| Requirements and contracts | Requirements own normative behavior, constraints and acceptance definitions. Contracts own stable interfaces and compatibility. Reuse requirements and interface templates. A TASK selects criteria by reference and records work-specific additions. |
| Design and decisions | Capability or feature design owns architecture, flows, rationale, alternatives and consequences. Shared topics own common contracts once. Decisions record actual selections and supersession. Reuse design, architecture diagram, interface, backend and decision templates. |
| Specialist designs and plans | Select UI behavior, accessibility, authorization, observability, help, documentation, public documentation or test planning only for affected surfaces. Reuse corresponding specialist templates or relevant design sections. |
| Recon, experiment, verification | Recon records observations. Experiments test hypotheses. Verification binds results and limits to acceptance and revision. Use the existing execution templates and keep routine captures out of Git. |
| Execution plan, slices and coordination | Plan owns sequencing, dependencies and qualification. Slice owns a coherent endpoint, checks and delivery evidence. Macro, slice collection and phase status coordinate progress where selected. Execution prompts guide activity. None independently closes work. |
| Guide, runbook, example | Repeatable procedure, operational recovery or illustrative usage. Link the authoritative contract and actual result. A procedure never certifies a run. |
| Templates, prompts and indexes | Authoring defaults, agent behavior and navigation respectively. They cannot confer approval or become a parallel specification. |

The [template index](../../../templates/index.md), design subindex, artifact catalog and
portable asset list cover different sets. For example the design template exists, specialist
templates can be absent from navigation, and philosophy has a source template without a
matching general artifact ID. The product overview cannot serve every overview. Add lightweight
guide, general overview and contract guidance where no suitable source exists. Supply policy,
UI, roadmap, runbook, example and phase-status guidance through selected sections or explicit
local sources when applicable. Require a dedicated template only for genuinely distinct
repeated structure. Reconcile navigation, renderer support and portable membership separately.
For each selected obligation report the existing source, catalog identity if any, navigation
entry, authoring guidance and availability in a relocated distribution. An absent registry
entry differs from a missing file. Test both before suggesting a new template.
Do not require a new document kind for each engineering concern.

## What constitutes sufficient DESIGN

A packet is the smallest connected set of authoritative designs that explains the change.
For small behavior within an existing design, amend the affected section. A trivial editorial
change can need no design. For a new standalone utility one product design can suffice.
Split only where responsibilities, consumers or evolution differ. A substantial architectural
change needs a discoverable design owner even when an excellent overview or retrospective
already exists. Accept equivalent external designs when accessible and sufficient.

For each affected outcome a reviewer must be able to follow the following chain.

1. Identify the actual product, capability, feature, owner, affected users, applicable work
   and governing requirements. Mark current observations, proposals, accepted decisions and
   unresolved authority separately.
2. Trace a representative operation across entrypoints, data, domain decisions, dependencies,
   interfaces, persistence, failures and recovery. Name who owns each fact and what is derived.
3. Explain behavioral guarantees, mandatory mechanisms, applicable philosophies and tradeoffs.
   Address relevant security, privacy, compatibility, migration, concurrency and operational
   effects. Explain consequential omissions.
4. Connect acceptance to observable examples, refusal paths and verification boundaries.
   Record dependencies and open choices. Link other designs instead of duplicating them.
5. At a later PLAN, identify the selected designs, revisions and actual review state, then
   map outcomes to coherent slices and qualification. Invalidate affected readiness on drift.
   DESIGN must be able to finish before any slice exists. Preserve existing section identities
   and amendments when revising the design template's current verification-and-slices wording.

## Initialization, inspection and upgrade

Extend the existing resolver, artifact catalog, inspection, questions, init, doctor and check
services. The [template exploration](../../capabilities/cli/planning/workflow-templates.recon.md)
is useful for applicability and authoring. Its story-generation example is superseded here.
Do not invent another configuration file or require a template editor for readiness.

1. Resolve baseline, selected subjects, repository topics, scope and authorized task choices.
   Inventory actual entrypoints, tests, owner mappings, configured document kinds, canonical
   paths, templates, references, local amendments, installed assets and native participation.
   Read-only inspection never activates a backend or installs a pack.
2. Distinguish intentional tooling-only operation from engineering adoption. Preserve the
   former without implicit rules or scaffolding. Report its limits on a substantial DESIGN
   request. For engineering use, propose applicable responsibilities from observable surfaces,
   ask only unresolved material choices and reuse local equivalents. Never infer that an
   absent file was intentionally excluded.
   Engineering adoption requires ownership, lifecycle and design routing, a usable
   authoring path, verification and applicable security principles. Require a reason
   and decision source for each exclusion. An omitted or unresolved required discipline
   blocks the affected engineering readiness claim even if configuration parses.
3. For a TypeScript CLI include architecture, ownership, documentation, code quality, relevant
   TypeScript guidance, CLI contracts, testing, security, dependency provenance and release
   qualification. Require an accessible source for each selected obligation, including
   local policy or reviewed public guidance where no bundled subject exists. Exclude UI or
   server disciplines without evidence of those surfaces. Reassess on new surfaces.
   [Selective adoption](https://github.com/worklogiq/stavel/issues/21) should supply subject
   choices, dependencies and pins. [Pack paths](https://github.com/worklogiq/stavel/issues/20)
   affect acquisition only. Neither blocks an offline public foundation.
4. Present each obligation with reason, owner, source and revision, requirement level,
   applicability, availability and remedy. Distinguish satisfied, intentionally excluded,
   unresolved, missing and conflicting. Separate references from true dependencies.
   A selected discipline must resolve offline through local material or a complete pinned
   distribution. Public setups must work without private credentials, private links or
   publisher filesystem paths.
5. For each role resolve explicit repository overrides and amendments before applicable
   pinned sources and permitted complete-distribution fallback. Do not conceal a missing
   selected override by fallback. Verify supported kind, naming, owner, permissions, editable
   template, required sections, renderability and link targets. Respect independently
   disabled checks. Show existing documents to maintain separately from missing outputs.
6. Fresh init previews the aligned minimum including lifecycle routing and usable design
   support. Existing adoption and upgrades preview only scoped changes with inputs, authored
   differences, conflicts, retained assets and recovery. Keep policy, package, skill,
   templates, profile updates and work migration independent. Never expand a pinned selection
   on refresh. Repeat must produce no changes.

Proposed CLI behavior uses config explain for provenance, artifacts list for availability,
artifacts plan for an owner-aware preview, doctor for gaps and check for selected mechanical
rules. Scope diagnostics to the requested mode and emit the same reason, affected path,
severity and safe next action for humans, JSON and the skill. An invalid mapping or missing
required design fails the affected readiness claim. An optional template gap is advisory.
Do not fail tool-only use for missing engineering assets. A missing future design during
initialization is different from an inability to author one.

## Qualification boundaries

Test a fresh public CLI offline, a neutral checks-only repository, mapped feature and
contract owners, a custom template, a broken override, a relocated framework home and a
later UI addition. Verify source and installed help, rendered content, stale refusal, second
application, pins and modified-file preservation. A reviewer should reject an empty design
or renamed overview even when metadata passes. An agent trial should discover the governing
owners, explain exclusions, amend the right document and leave unrelated areas alone.
The [retirement design](../../capabilities/cli/planning/story-retirement.design.md) owns
compatibility cases and dependency order. No downstream repository change is implied.
