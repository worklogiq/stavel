# Engineering foundation and design packets

<!-- mdcomposer:meta
title: "Engineering foundation and design packets"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

The [governing TASK](../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md)
selects exactly IDEA, TASK and DEFECT and retires native story output. This is the shared
design for repository adoption and artifact ownership. It proposes changes to the
[adoption architecture](adoption-architecture.design.md) and
[documentation hierarchy](../../../process/documentation-hierarchy.design.md).
Existing policy, snapshots and installed behavior remain unchanged by this draft.

## Focused amendment awaiting review

The [prior approval](../../capabilities/skill/guided-workflows/engineering-foundation-approval.decision.md)
binds the original sources retained in the implementation packet. On 2026-12-26 the
maintainer requested a limited return to DESIGN after independent PLAN review.
The current changes have no inherited approval. Preserve all three decisions below.
The original graph and its dependency-ready result remain historical planning evidence.
Hold execution pending amendment approval and separate PLAN reconciliation.

- Evaluate the [proposed Stavel governing intent](../../../philosophies/stavel-governing.philosophy.md)
  against both inadequate rigor and excessive burden. The [governing role](../../capabilities/cli/philosophies/concept-resolution.design.md#governing-philosophy)
  is optional for adopters. Use one effective reference per applicable scope and
  preserve the existing hierarchy. See [worked challenges](foundation-qualification.test-plan.md#governing-intent-qualification).
- Apply the [tooling principle](../../../philosophies/tooling.philosophy.md#delegate-specialized-operations)
  through [typed tool selection](../../capabilities/cli/work-management/external-tools.design.md).
  Supersede the built-in tracker client proposal. Keep authorization and recovery in Stavel.
- Full lifecycle enforcement remains required by the preset. [Selection and activation](../configuration/engineering-context.design.md#preset-activation-and-evidence)
  are separate decisions. Configuration alone cannot satisfy readiness.
- Require the local [association reader](../configuration/engineering-context.design.md#association-coverage)
  for unified context. Preserve disabled, external-only and uncertain states offline.
  See [qualification and PLAN impact](foundation-qualification.test-plan.md#plan-impact-of-the-focused-amendment).

The additional [release evolution proposal](../distribution/release-evolution.design.md)
is pending alongside these amendments. Preserve existing choices across upgrades.
Assess configuration even without an upgrade. Application of a release, pack,
preset or tool selection cannot stand in for authorization or proof. See the
[combined assessment](foundation-qualification.test-plan.md#consolidated-design-assessment)
for the latest proposed sequencing and intermediate safeguards.

## Packet and responsibility map

| Owner | Contract and handoff |
| --- | --- |
| This framework contract | Resolve the applicable disciplines, authoritative documents and missing obligations before starting or handing off work. |
| [Configuration and context](../configuration/engineering-context.design.md) | One offline query for configuration, owner, concepts, work and readiness. Guided, answer-file and scoped changes share checked effects. |
| [Capability declarations](capability-declarations.design.md) | Identify required and triggered roles, bind current sources and derive coverage before filtering previews. |
| [Philosophy resolution](../../capabilities/cli/philosophies/concept-resolution.design.md) | Resolve concepts, approved text and independently revisable source selections. |
| [Document integrity](../../capabilities/cli/markdown/document-integrity.design.md) | Preserve metadata meaning, isolate audiences and transport complete previews. |
| [Evidence continuity](../../capabilities/cli/work-management/evidence-continuity.design.md) | Preserve historical proof, identify stale dependencies and evaluate protected policy. |
| [Native work](../../capabilities/cli/work-management/native-engineering-work.design.md) | Validate identity, parentage, criteria, progress and closure against both storage backends. |
| [Tracker interoperability](../../capabilities/cli/work-management/tracker-interoperability.design.md) | Resolve external relationships, preserve independent state and constrain exchange. |
| [Story retirement](../../capabilities/cli/planning/story-retirement.design.md) | Eliminate new story outputs, preserve historical inputs and reconcile existing consumers. |
| [Guided workflows](../../capabilities/skill/guided-workflows/work-context.design.md) | Interpret the request, discover context and use the same checked operations at each checkpoint. |

The [audit matrix and qualification cases](foundation-qualification.test-plan.md) trace the
design to F01 through F35 and the existing backlog. [Operational safeguards](../distribution/operational-safeguards.design.md)
belong to distribution and repository administrators. Their evidence is independently
necessary for claims about installation or protected integration. They do not gate every
local engineering activity.

This amendment supersedes the earlier omission of a capability manifest. A folder scan
cannot distinguish ownership, deliberate inheritance and incidental proximity. Declare
stable bindings once and derive state. A second delivery manifest would duplicate
immutable execution pins and create conflicting completion claims. Leave those with the
existing packet. Preserve the original TASK as the design anchor. Apply the
[architecture](../../../philosophies/architecture.philosophy.md),
[ownership](../../../philosophies/capability-ownership.philosophy.md),
[documentation](../../../philosophies/documentation.philosophy.md),
[CLI](../../../philosophies/cli-tools.philosophy.md),
[security](../../../philosophies/security-and-privacy.philosophy.md) and
[verification](../../../philosophies/verification.philosophy.md) principles to the
corresponding boundaries. Configuration resolves applicability. Review establishes whether
the design actually preserves required mechanisms.

## Accepted design decisions

On 2026-12-25 the maintainer explicitly accepted these three choices in the DESIGN
readiness follow-up to the governing TASK. Acceptance is limited to these decisions.
The amended contracts await independent review. No release or administrative action
is authorized by this record.

| Decision | Selected behavior and reason |
| --- | --- |
| Public distribution | Reproducibly export approved, redistributable WorkLogiq material from its private source to an independent public pack with clean history. Preserve exact approved text and attribution. Public consumers need no private access. This avoids maintaining two divergent texts. |
| Engineering defaults | Warn by default for general engineering adoption, preserving checks-only use and local conventions. Explicit `--worklogiq-defaults` enforces the full applicable workflow with curated selections across products. This lets teams adopt incrementally while making the preset predictable. |
| Stavel protection | Require PRs and verified checks after confirming each runs on PRs. With only one eligible reviewer require zero human approvals to avoid self-approval deadlock. Require independent approval once another eligible reviewer is available. Verify eligibility and apply and verify settings separately. |

## Public product and adoption choices

A person can use the CLI without a model, account, tracker, private source or network.
The following paths apply the decisions above. No package, preset, repository or host changed as
a result of this document.

| Starting point | First useful result |
| --- | --- |
| Empty or undocumented | Present likely boundaries and a minimal public engineering profile. Confirm intent and show actual verification sources before seeding anything. An authoring-ready project may still need its first design. |
| Existing conventions | Bind authoritative documents, tests, policies, CI, roles and trackers in place. Entirely local opinions are valid. Show what is unresolved before suggesting any conversion. Checks-only remains an independent choice. |
| Explicit WorkLogiq selection | Expand --worklogiq-defaults through the same public pack interface. Select the entire approved public corpus unless narrowed by a profile or explicit exclusions. Require verified lifecycle activation before claiming enforcement. Never approximate an unavailable preset with generic or private content. |

Stavel must first explain itself using its actual CLI and skill capabilities, guided
workflows, shared contracts, legacy registry, edited templates, disabled checks and
installation boundaries. Compare a clean installed package with the checkout and
relocated skill on disposable repositories. A later consumer alignment depends on
qualified behavior, separately approved public content and reviewed previews for
each repository. Do not make a shared publisher, simultaneous consumer migration or
external service a condition of ordinary adoption.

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

This example selects Stavel's typed naming convention relative to the internal home.
Under [the public taxonomy](../../../process/documentation-taxonomy.policy.md#naming-and-roles)
and default@3 use plain filenames such as product.md with semantic kind metadata.
The role is the same. Keep pinned names and kinds until explicit migration. Create
destinations only when content exists.

```text
philosophies/
product/
  <product>.product.md
  capabilities/<capability>/capability.manifest.json
  capabilities/<capability>/<feature>/
  contracts/<shared-topic>/
  concepts/
  workflows/
architecture/
decisions/
infrastructure/
tooling/
process/
templates/
  design/
  execution/
dev/
  ideas/
  tasks/
  defects/
<owning-home>/execution/<initiative>/
_archive/
```

Publish curated output only under the configured public root, normally docs/public/.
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

## Adoption boundary

The [context contract](../configuration/engineering-context.design.md) owns setup,
explicit preview, policy precedence and reconfiguration. Reuse the applicability questions
in the [template exploration](../../capabilities/cli/planning/workflow-templates.recon.md).
Its local story output example is superseded. Require an accessible authoring path,
ownership, design and lifecycle routing, verification and applicable security guidance
for engineering readiness. An unsupported or missing mandatory discipline prevents a
positive claim. Disabled optional features are visible and independent. Never substitute a
distribution fallback for a missing explicit override. Distinguish missing existing coverage
from a missing ability to create it.

For a public TypeScript CLI bind relevant architecture, ownership, documentation, language
and code quality standards, CLI behavior, testing, security, dependency provenance and
distribution responsibilities. Omit unrelated browser or server disciplines with reasons.
A team can use its own guidance. [Pack paths](https://github.com/worklogiq/stavel/issues/20)
address source location. [Selection](https://github.com/worklogiq/stavel/issues/21) governs
applicability. Neither requires a pack to use local policy.

## Qualification boundaries

Test a fresh public CLI offline, a neutral checks-only repository, mapped feature and
contract owners, a custom template, a broken override, a relocated framework home and a
later UI addition. Verify source and installed help, rendered content, stale refusal, second
application, pins and modified-file preservation. A reviewer should reject an empty design
or renamed overview even when metadata passes. An agent trial should discover the governing
owners, explain exclusions, amend the right document and leave unrelated areas alone.
The [retirement design](../../capabilities/cli/planning/story-retirement.design.md) owns
compatibility cases and dependency order. No downstream repository change is implied.
