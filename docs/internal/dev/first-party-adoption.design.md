# First-party adoption of Stavel 0.5.0

<!-- mdcomposer:meta
title: "First-party adoption of Stavel 0.5.0"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-30
-->

**Proposed for independent DESIGN review.** The maintainer's 30 December adoption brief governs this engagement.
The [project profile](project-profile.overview.md) owns repository choices. This packet coordinates the
[CLI](../product/capabilities/cli/index.md) and [skill](../product/capabilities/skill/index.md).
No new delivery tracker, story, acceptance, policy activation or PLAN. Preserve the prior implementation,
integration and publication as historical work.

**Recommendation.** Retain default@3 and the current topics. Address missing answers separately from document
roles. Keep stable source paths and give each audience a coherent reading route. A reader should be able to
follow one decision from intent through its mechanism to an observable result. Reject both an untested shortcut
and extra ceremony that protects nothing.

## Evidence boundary

Clean source at `8829d54` before this packet, identical tree to release `b2c292b`. On Windows with Node
20.19.6, npm reported latest `@worklogiq/stavel@0.5.0` with registry integrity
`sha512-o8Qy+c/J52Jviq4PpfcQOPt6X8iaKwPNfpb0wxsOpIUCrtcIoGlwZ/yxva90BsW6vwRLK6XQNOmnTeXjOpuwzw==`.
Global package listing, executable and asset catalog agree on 0.5.0. Executing CLI SHA-256
`dbafa3aeba63919c06f6c3c890fdadf6104ddf60767ab6bcd0b08da9d848dc95`.
The cached npm archive matched the registry SHA-512 and all 517 regular files matched the global
installation byte for byte. The profile's package paragraph still names 0.4.0. Update its current
pointer separately while retaining the December 9 release evidence. Use the installed npm CLI below.

Both user skill launchers started at 0.4.0. Codex's old resolver refused unsupported philosophy fields.
Following the separate update instruction, managed preview, dry run and update used the saved Codex and
Claude Code selection. Both launchers now report 0.5.0 and inspection reports ready. This establishes
installed files only. A live host may still have older guidance loaded. No repository init is needed.

Compare the [first trial](../product/capabilities/skill/guided-workflows/first-adopter.verification.md),
[integrated diagnosis](../product/capabilities/skill/guided-workflows/integrated-qualification.verification.md)
and [context trial](../product/capabilities/skill/guided-workflows/context-exchange.verification.md).
Their candidate binaries, counts and fixture approvals are historical. Reproduce from the named tree
with the published distribution, before adding pages. Recount after every source change.

~~~text
stavel config explain
stavel config status
stavel inspect --target .
stavel questions --target .
stavel philosophies resolve
stavel capabilities list --status --json
stavel context --limit 100 --json
stavel check --context
stavel work list
stavel changes adopt --preview --all --json
stavel navigation --target . --json
stavel check --navigation
stavel docs index --root . --input docs/internal --dry-run --json
~~~

### Inventory and dispositions

Inventory has 213 rows (first page 100), complete inspection, authoring available, design and execution
readiness false. The warning inventory is advisory. The context check returned ok with no gate diagnostics
while retaining all findings inside context. It neither bars this proposal nor authorizes adoption.
The 34 prior findings reconcile to **33** on the published reader.

| Prior class | Current | Disposition |
| --- | ---: | --- |
| Required decisions | 10 | Same IDs in questions and context. Resolve from the matrix below |
| Unknown dependency | 1 | Source the parent placement decision |
| Role claims | 21 | Seven per owner. Assess sections before binding |
| Partial associations | 0 | Local coverage now complete. Eight historical entries still report never-verified |
| Delivery backlink | 1 | Skill references archived `first-npm-release-validation/packet.manifest.json`. Preserve as unverifiable history. Require original evidence if ever selected |

The [registry](../work-index.json) and both status files match 32 work items, 17 CLI and 15 skill,
26 completed and six planned. Five CLI items cover lint suppressions, version alias, typed adapters,
pack authoring and workflow templates. Skill retains optional practice packs. The first release and
consolidated TASK are closed. Preserve the original foundation packet on hold, successor evidence,
archived deliveries, IDs, acceptance hashes and separate work state. Keep the
[legacy ambiguities](../product/capabilities/skill/guided-workflows/legacy-inventory.verification.md)
unresolved unless a source establishes the story base or owner. No automatic relinking.

Read-only [GitHub open issues](https://github.com/worklogiq/stavel/issues?q=is%3Aissue%20is%3Aopen)
on 30 December returned twelve. Use these as review leads. The query does not confer tracker authority.

| Issues | Adoption relevance |
| --- | --- |
| #11, #20, #21 | Check profile/discovery, pack subdirectory and concept selection against actual support before relying on them |
| #7, #15 | Version alias and Windows onboarding. Check launcher precedence and Node version. Installed help advertises the alias |
| #12, #13 | Adapter enforcement stays optional. Separate mdcomposer qualification from navigation. Local #13-related TASK is complete while issue remains open |
| #23–27 | DEFECT, association, import, promotion and bulk tracking. Check current help and owner evidence before claiming gaps. No inferred link roles, synchronization or closure |

## Baseline and decisions

Recursive JSON comparison of the committed baseline (SHA-256
`9c203754b284d5bc40fbdd6d34a90cc50ec9022e6f3d89e2c5804b228070bbbe`) and installed
`config/default.profile.json` (`05e0045fc3f595bdd80078397c973aa97e37723daaea179ac41361c651ff57b8`)
found only these differences. Both profile schemas remain 1.

| Property | 3 to 4 | Consequence here |
| --- | --- | --- |
| version | 3 to 4 | New baseline identity and digest require a separately aligned migration |
| documentation.kinds | Insert architecture-diagram, backend-design, ui-design, accessibility-plan and help-documentation after project-phase-status | All five already resolve locally. Preserve local example and interface-design, typed naming and the story kind |
| documentation.ownershipRoots.defects | Absent to `docs/internal/dev/defects` | Same destination here. Without an explicit directory or root, `src/idea/policy.service.ts` falls back to the first documentation root plus `/dev/defects`. Recheck relocated roots. No directory creation from this comparison |
| workflow.stories | Remove ask-when-relevant and the design story template path | Local override still says ask with that path. Published resolver reports retired, requiresAmendment false. Preserve the selection as history |
| workflow.definitions.artifacts.artifact.story | Remove entire v2 story definition, including template, any surface, title/owner facts, five sections and suffix | No inherited generation contract on 4. Retain external inputs, links and legacy evidence. Never regenerate historical stories |

The release's runtime retirement applies even on 3. A pin cannot recover an old writer. No other baseline
change to enforcement, workflow or tools was found. No reason to couple the pin to answering questions.
All 18 change offers remain unreviewed. Inspect specific IDs with `stavel changes explain --id ID` and
distinguish impact, review and actual owner action. The all-offers preview grants none of them.

### Proposed answers

Judgment means a substantive choice beyond reusing accepted evidence. Even reuse needs actual alignment
before writing. References below are repository-relative or named owners in the profile.

| Catalog ID | Recommended value | Evidence and reason | Effect and compatibility | Judgment |
| --- | --- | --- | --- | --- |
| project.name | Stavel | Profile names the project | Supplies display identity. Keep scoped npm name | Reuse |
| project.intent | Help developers and coding agents preserve engineering intent and deliver verifiable maintainable software without imposing a stack or organization defaults. | Product overview and AGENTS specify audience and control | Guides alignment without exporting local policy | Confirm wording |
| project.owner | repository-maintainer | Profile names repository owner and uses this metadata role | Records decision authority without aliasing earlier owners | Reuse |
| workflow.mode | adopt | Existing profile, work and overrides demonstrate mature conventions | Retain current layout. No bootstrap or conversion | Confirm posture |
| documentation.taxonomy | default for this edit only | Current taxonomy already adds kinds and conventions | No new customization. Keep topic intact. Fresh setup would need explicit customization to recreate it | Confirm interpretation |
| documentation.audiences | public-and-internal | Both roots and default internal in taxonomy | Keeps both audiences. No reclassification or publication | Reuse |
| documentation.lifecycle | default | Five configured states, archive by location, separate status registry | No reinterpretation of completion or preserved planning digests | Reuse |
| data.ownership | Repository and capability owners control local configuration, work, evidence and archives. Scope writes to the selected repository with checked preimages, journals and recovery. Separate provider authority and receipts. | Migration surface and accepted migrations.preserve and writers.recovery | Records isolation and recovery without changing backend | Confirm scope |
| verification.commands | npm test, npm run check, git diff --check, focused behavior and recovery tests, npm run pack:check and installed CLI and skill checks for distribution changes. | AGENTS, package scripts and service test plan | Identifies required evidence. Does not certify a run | Confirm scope |
| tooling.modules | custom | Tooling topic selects Markdown, encoding, naming, size, formatting and ratchet rules | Preserve disabled API client/error, frontend errors/i18n, docs-impact, lifecycle-consistency and image-manifest checks. Avoid preset replacement | Confirm retention |
| verification.testPlacement → verification.testLayout | colocated → omit layout | Local testing philosophy, testing.placement, runner and tooling agree on colocated `**/*.test.ts` with ask fallback | Parent catalog ID differs from existing record. Custom alone requires layout. No test moves | Reuse |

### Published writer experiment

On a separate temporary Git root populated from 1,265 tracked files, the trial used the matrix values in an answers
object with `stavel config edit --answers FILE --decisions-v2 --preview`. No alignment produced
`input-required` for alignment alone. With fixture-only alignment but no schema flag the CLI refused
question metadata. With both, the preview proposed just `.stavel-config/decisions.config.json` from
`19ff9460f20e5a6ececa4253cb0da607a49768c4e25b4430646af3cebefd1f96` to fixture hash
`8e22a0e570b16671127860ca0c3c960a7d21885cab03c06cbbd6e8945f317180`.
All 11 original records survived exactly inside the 22 projected decisions, unresolved and unknown
lists emptied, before and after policy compared equal. This corroborates the earlier schema 1 to 2
preview. Different provenance changes the bytes. Discard fixture approvals. No apply, writer round trip
or backward compatibility claim. The temporary inputs matched the source base after the previews.

## Document ownership and navigation

### Match the 21 claims to content

Inspection identified 88 candidates and no active gaps at the top level. Each of the three owners still
lists product, requirements, design and test-plan gaps. Context additionally asks for accessibility,
documentation and help. Treat each cell as a candidate for review. Even CLI design reads missing because no role
is bound. Use the schema 1 capability declaration described in the [CLI contract](../../public/framework-cli.contract.md).
Keep CLI and skill as capabilities and guided-workflows as the skill's feature. Use stable IDs, parent,
maturity and activation evidence. Scope each role to a real file or unique section with owner and reviewed
root. Verify metadata, coverage, revision and acceptance independently. Refuse ambiguous anchors, empty
headings and stale sources. Never promote a draft by binding it.

| Role | CLI | Skill | Guided workflows |
| --- | --- | --- | --- |
| Product | cli.overview.md, Purpose and audience | Skill index plus skill scope in product overview | Feature index for scope, verify outcomes in requirements |
| Requirements | Public framework-cli contract plus feature requirements | SKILL.md routing obligations plus common lifecycle policy | guided-workflows.requirements.md |
| Design | cli.design.md and feature links | Skill index describes delegation. Check the boundary with export and installation owners | guided-workflows.design.md |
| Test plan | service-verification.test-plan.md | Foundation qualification matrix for packaged and host routes | guided-workflows.test-plan.md |
| Documentation | Public configuration and installation guides | skill-installation.guide.md | Public workflows guide and prompts |
| Help | Framework CLI contract checked against live help | SKILL.md invocation and discovery | Mode index and DESIGN prompt checked against actual interaction |
| Accessibility | Verify non-color output, text diagnostics and noninteractive parity | Verify readable invocation, keyboard and plain-text fallback | Verify grouped questions, explicit answers and recoverable prompts |

First review existing design and test-plan matches. For composite cells designate one owning section with
links to the others. Where SKILL.md lacks canonical metadata, use a governed contract that describes it.
Verify whether skill-wide design, requirements and help are sufficient beyond the single feature.
Accessibility has general philosophy but no demonstrated surface-specific acceptance in this inventory.
Add concrete checks in existing owner plans where absent. Avoid 21 new files or counting one generic
statement three times. Keep declared alternate roots narrow. Test missing, stale and cross-owner bindings.

### What failed

Navigation refused with **710** findings against 698 in the integrated checkpoint. This is a net change,
not a claim that every old finding survived. The direct helper separately returned 112 findings on 90 paths
(109 public-to-internal proposals and three unresolved local placeholders). Never sum the two reports.
Reprojection with this draft and its contributor listing returned 711. The only new finding was the
draft's own missing internal ancestor at the public framework root. Keep that finding visible.

| Projection class | Count | Disposition |
| --- | ---: | --- |
| First failing ancestor | 437 across 44 paths | 123 need internal ancestry at the public framework root, 24 need public ancestry at the internal dev index, 290 hit other parents. 153 archive pages overlap these groups |
| Destination outside projection | 109 | Includes 27 each to CONTRIBUTING and the design and execution-plan templates. Preserve evidence and distinguish valid repository references from publishable links |
| Public target unqualified | 83 | Check each rendered target in the selected distribution. No public fallback into private material |
| Raw template dependency | 49 | Keep source templates separate from their rendered outputs. Validate actual substitutions and resulting anchors |
| Stale or unreviewed dependency | 9 | Recheck composition inputs and provenance before refreshing any generated block |
| Directory in file position | 2 | Preserve historical links to skill and source directories. Do not claim projected file verification |
| Home and Up | 14 | Seven pairs at philosophies, process, prompts, templates and its design, execution and profiles indexes |
| Discovery | 6 | Link process from framework home, default conventions, extension and handoff from process, 0.2 and 0.3 under prior public releases |
| Ambiguous label | 1 | Distinguish the two Corrective PLAN links at guided-workflows by PR review versus TASK completion |

### Proposed reading routes

1. **Consumers.** Keep `docs/README.md` as the source map and `docs/public/index.md` as the user front
   door for installation, configuration, workflows, CLI contract, troubleshooting and release history.
   Retain `docs/internal/index.md` as the public portable framework home. Its process, philosophy and
   template branches serve adopters. Route public dev guides directly through a curated framework section.
   A public path may never traverse a maintenance index.
2. **Maintainers.** Route AGENTS and the contributor guide to `docs/internal/dev/index.md` as the existing
   contributor home. It should connect the profile, ownership map, active contracts, work registry and
   historical evidence. Product indexes own capability routes. Feature indexes explain boundaries and
   link canonical design, decisions and checks. Use the nearest meaningful owner for Up, then the
   contributor home. Preserve absolute source identities and keep public output independent.
3. **History.** Present packet identity, status, acceptance and archive links from an authored historical
   section at the owning feature or contract. Treat sealed manifests, slices and evidence as linked
   records outside generated menus. Keep hash checks and diagnostics on source references. Do not edit
   retained bytes or add a directory index per slice. A valid history link can remain unavailable in
   a public projection. Report that limitation separately.
4. **Composition.** Authors own ordering, rationale, labels and direct listings. Generators own only
   marked regions. Apply narrow route corrections only after checking actual audiences, parent chains,
   imports and catalog membership. Recompute the graph since a first failure can mask later ancestors.
   The prior 20-link trial supports a bounded repair, with no proof the entire graph will pass.

**Product limitation.** The 0.5.0 physical same-audience index requirement cannot represent both homes
at the same path. Swapping the root audience just transfers failures. Prefer explicit audience-specific
Home and parent mappings to existing pages for mixed trees, with today's physical rule as fallback.
Require a unique reachable home, direct discovery, no cycles, no audience crossing and no silent path
fallback. Let an existing archive owner list historical entrypoints without editing each sealed page.
This is proposed CLI navigation work. Until supported, keep residual diagnostics visible. An alternative
physical split would require coordinated change of the framework entrypoint, catalog, imports, pinned
references and downstream links. Its compatibility cost outweighs a cleaner directory tree.

**Distribution boundary.** The installed npm docs tree contains 112 Markdown files, the refreshed Codex
framework docs tree 102. The ten npm-only pages here are the docs map, public index, configuration,
installation, troubleshooting, workflows and four release notices. Both carry the portable internal
index. Neither carries the filled profile, local governing draft or first-adopter report. Compare
`config/assets.catalog.json` deliveries, package inventory and clean skill export separately. Never
require a missing public index in offline skill navigation. Exercise rendered links in each actual tree.
Keep local policy, operational state and this packet out of exports.

## Philosophy applicability

The [constitution](../process/development-constitution.policy.md) and accepted repository policy remain
in force. The [governing text](../philosophies/stavel-governing.philosophy.md) and profile retain draft
language. The [consolidated decision](../product/capabilities/skill/guided-workflows/consolidated-foundation.decision.md)
settled the identified text for its scope. The repository now binds that exact local source and decision
as accepted `stavel.intent`. The resolver reports effective. This brief independently repeats the principle.
Clarify present authority in the live profile after review. Editing the pinned draft would invalidate its
digest. Preserve the earlier scope and approval evidence.

| Subjects | Applicability and evidence |
| --- | --- |
| CLI and testing | Both verified by resolution for the observed CLI surface. Exercise help, JSON, exit codes, refusal, colocated tests and package boundaries |
| Architecture and ownership | Bound locally. Review adapters versus shared services, feature ownership and one authoritative source per responsibility |
| Verification and security | Bound locally. Test stale inputs, scoped writes, path escapes, credentials, journals and independent recovery evidence |
| Documentation and tooling | Bound locally. Review audiences, metadata, rendered portability, selected rules and maintenance cost |
| AI collaboration and product intent | Apply accepted guidance to both human and host flows. Verify decisions and uncertainty survive handoff |
| Data and persistence | Apply to local work, settings, receipts, locks and recovery. Omit database operations absent a database |
| Code quality, delivery and observability | Apply proportionately to TypeScript, npm and offline diagnostics. Check reproducible packaging and actionable, redacted errors. No hosted telemetry required |
| Interfaces and accessibility | Apply to terminals, Markdown and conversational prompts. Omit browser layout, visual component systems and frontend-specific automation without such a surface |
| Hosted backend, tenancy and infrastructure | Omit server deployment, service availability and tenant isolation obligations for the standalone package. Reassess on a new hosted surface or provider trust boundary |

Only CLI and testing appear in the verified subject output. Other bindings or relevant guidance do not
establish resolver coverage. Explain the difference before adding bindings or formal omissions.
Keep repository-specific TypeScript, colocation, legacy work, guard settings and governing intent local.
No shared packs are selected. A future approved pack needs an identified release and source, applicable
passages, explicit precedence and resolution of overlaps with accepted local owners. Inspect and preview
the pinned selection, verify offline integrity, local additions and rollback, then seek separate adoption
authority. No dependence on unpublished WorkLogiq material.

## Adoption experience and product work

A developer can start at public configuration help and use status for open questions, explain for
effective values, questions for applicability and changes for release offers. An agent should resolve
the selected package and repository first, inspect scoped JSON and page through the inventory using the
returned cursor for the same revision. Read actual linked text before making a coverage claim. Both
should inspect tooling selections, work participation, guard choices and review policy individually.
These controls have different owners. A disabled rule, a warning gate and an unverified claim are
different states. Retain existing disabling and protected main. Do not change any to improve a count.

| Product gap or investigation | Smallest correction and proof | Repository responsibility |
| --- | --- | --- |
| Mixed-audience ancestry cannot share a physical index | Validate the explicit routes proposed above on a mixed tree and refuse a private public-parent edge | Curate meaningful homes, listings and distinct labels |
| Context collapses unbound roles into “missing” | Surface the existing role observation reason and declaration location alongside next action. Compare unbound, missing file and missing fragment | Review candidate passages and bind only supported coverage |
| Old skill rejected current fields | Show running distribution and managed skill versions with recovery guidance on schema refusal. Reproduce with old and current readers | Inspect saved selection and restart hosts when needed |
| Catalog parent differs from testing.placement | Suggest the existing record with its source for confirmation. Never silently map a custom layout | Confirm the parent and preserve existing evidence |
| Release offers, pin and retirement are easy to conflate | Link change explanations to effective overrides and compatibility previews. Show story retirement on both pins | Record decisions independently and keep the old pin |
| Direct helper proposes inappropriate Home links | Document the projection boundary at the command entry. Preserve delegated output and refusal | Use audience-aware previews and validate rendered destinations |

Only the first is a structural blocker for the proposed routes. The other observations warrant scoped
usability checks before opening product work. No tracker mutations or new runtime mechanisms here.

## Migration, verification and recovery contract

- Start from a fresh clean task branch and record package identity, source hashes, current policy,
  work IDs, packet manifests, evidence and guard state. Separate configuration, role bindings,
  navigation and any future baseline migration into independently reversible changes.
- Use actual owner attribution for each answer and complete alignment. Repeat the schema preview,
  compare every retained record, baseline and effective rule, and test supported readers and writers
  in an isolated copy. Withhold schema migration if a required writer drops metadata. A later checked
  edit requires its own current approval digest. Refuse a changed source or expired preview.
- Validate role declarations through inspection and context, then review authored routes in source,
  packed npm and offline export. Use navigation dry-run only on a valid projection. Never replay the
  broad helper output. If a future baseline change is selected, use the explicit upgrade option on a
  separately aligned migration plan, dry-run it and compare actual precedence and recovery.
- Preserve preimages. The published edit preview directs recovery through `migrate rollback` with the
  resulting journal before intervening edits. For journaled changes test interruption, resume and rollback against that
  operation's journal. For nonjournaled edits restore only reviewed preimages when postimages still
  match. On drift stop and reconcile with the owner. Verify restored hashes, effective choices, work
  and navigation. Do not use skill update to reverse policy or assume every preview has an inverse.
  Any AI-assisted semantic migration needs visible warning and source attribution before changes.

### Acceptance for eventual adoption

1. An independent developer and an agent can identify both versions, explain the pin, find unanswered
   decisions, applicable subjects, disabled rules and owners, and locate preview and recovery paths
   without editing configuration. Check host invocation separately from installed file versions.
2. Approved answers clear only the ten gaps and conditional unknown. No test moves, implicit checks,
   changed overrides, story creation, lost decisions or unapproved offer adoption. Verify refusal of
   missing alignment, incompatible schema and stale evidence.
3. Each role has inspected support or an explicit remaining content gap. Trace one CLI behavior and
   one guided interaction from requirement through design to a failing and passing behavioral check.
   Test ambiguous sections and accessible text-only recovery.
4. Traverse both audiences from their homes in each delivered tree. Require no private public edges,
   unresolved rendered placeholders, orphaned live pages or ambiguous labels. Reconcile diagnostics by
   path, rule and message. Keep historical exceptions visible and unresolved product limits explicit.
5. Compare work, protected branches, archived bytes and acceptance records against the preimages.
   Exercise rollback and a second no-op preview. Run the verification matrix above plus packaged CLI,
   export and offline link checks for distribution changes. Structural success alone cannot accept intent.

## Maintainer decisions for independent review

- Confirm or amend the proposed answer set together, particularly intent, persistence, verification,
  adoption posture and retention of the effective taxonomy and modules. Separately decide whether to
  allow schema 2 after compatibility testing. Recommend retaining baseline 3.
- Endorse stable source paths with two audience routes and separate product treatment of ancestry,
  or accept the larger cost of physical relocation. Confirm shared owner sections and accessibility
  obligations before binding them.
- Confirm the live profile should explain the scoped governing approval and current binding while
  leaving pinned sources intact. Defer pack selection until an approved version exists.

**Next action:** Independent DESIGN review against the named source and published package. Record
disagreements and outstanding evidence before considering PLAN. No implementation or publication approval.
