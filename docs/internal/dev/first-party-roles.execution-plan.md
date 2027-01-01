# First-party document role reconciliation

<!-- mdcomposer:meta
title: "First-party document role reconciliation"
kind: execution-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

The maintainer approved the [adoption design](first-party-adoption.design.md) for PLAN on
31 December. This is the role slice for independent review. No declaration, document acceptance
or execution authority follows from this assessment.

## Reading the matrix

The 0.5.0 inventory reports seven unbound roles for each owner below. Inspection reports four core
gaps per owner. Context adds documentation, help and accessibility. Treat a missing binding as a
routing problem until the content has been read. Each link identifies an existing source and its
current state. The proposed change describes what that owner can substantiate. A gap stays open when
only a principle, historical precedent or incomplete passage exists.

Use the linked document's repository-relative path for a whole-file binding when several sections
supply the role. A section link below locates the evidence to inspect first. Use a fragment as the
actual binding only if its subtree alone suffices. The observer excludes the selected heading itself.
Preserve accepted and hash-bound sources. Put any necessary additions in the closest editable owner
document, with links back to immutable sources. Never infer acceptance from a locator.

A whole-file heading comparison of the first linked source in each row against the corresponding
0.5.0 role titles and aliases in `config/artifacts.catalog.json` found just one matching heading,
“Acceptance coverage” in the guided test plan. This is a structural comparison before any binding.
Review the actual passages below before proposing narrow aliases for equivalent headings. Do not
change shared defaults, map unrelated headings or edit sealed documents to improve a score.

## CLI capability

| Role | Existing source and coverage | Proposed binding or correction | Required verification |
| --- | --- | --- | --- |
| product | Active [CLI overview](../product/capabilities/cli/cli.overview.md) identifies users, deterministic behavior and the limit of agent modes | Bind the overview. Check how the current command families map to owners and outcomes | Compare help to inspection, recovery and the distinction between CLI plan and agent PLAN |
| requirements | Accepted [CLI contract](../../public/framework-cli.contract.md#exit-and-side-effect-boundaries) defines exit and effect guarantees. Its guided commands section specifies unresolved input | Bind the whole contract. Check constraints and exclusions against feature requirements before claiming completeness | Exercise aligned preview, refusal and unresolved guided input. Compare exits, diagnostics and unchanged files |
| design | Draft [adapter and services](../product/capabilities/cli/cli.design.md#adapter-and-services) assigns validation, orchestration and effects | Locate the full design as draft. Verify the service map is current and record missing ownership separately | Trace init through the adapter and coordinator to child failure, comparing API and terminal behavior |
| test-plan | Draft [service plan](../product/capabilities/cli/service-verification.test-plan.md#delivery-acceptance) names behavioral tests and preservation obligations | Bind the plan as draft. Reconcile dated evidence with the current service inventory | Select an owned service, run a positive and stale-input case and verify preimages and exit codes |
| documentation | Active [configuration guide](../../public/configuration.guide.md#find-effective-choices) connects policy owners and effective values | Use the guide for configuration. Complete the CLI documentation role with release, discovery and package-boundary obligations in the CLI overview if uncovered | Follow the public route to the contract and verify effective values and links in the installed package |
| help | Active [troubleshooting guide](../../public/troubleshooting.guide.md#preview-before-changing-anything) explains preview, scope, guided exits and recovery limits | Use the guide with the contract and actual command help. Check prerequisites and remedies for supported launchers | Have a user recover from a wrong scope using only text help and verify no write |
| accessibility | Accepted [interface and effect contracts](../philosophies/cli-tools.philosophy.md#interface-and-effect-contracts) cover terminal and automated decisions. Terminal accessibility evidence is incomplete | Add a scoped terminal section to the service plan and bind that section after review | Exercise keyboard input, cancellation, non-color errors, readable redirected output and headless no-wait behavior |

## Skill capability

| Role | Existing source and coverage | Proposed binding or correction | Required verification |
| --- | --- | --- | --- |
| product | Active [current capabilities](../product/product.overview.md#current-capabilities) identifies the agent surface and delegates orchestration | Inherit the canonical product overview from `product`. Check skill-specific outcomes against the skill index | Trace a developer from purpose to skill to feature without assigning deterministic CLI operations to the agent |
| requirements | Accepted [framework requirements](../product/contracts/framework/framework.requirements.md) CF-07–09 and the managed setup amendment cover standalone use, preservation and authority | Bind the existing requirements. Check current host routing against the governed invocation guide and add missing obligations at the skill owner | Use a relocated offline export and verify preserved instructions, no checkout dependency and no automatic host replacement |
| design | Accepted [package and authority](../product/contracts/framework/framework.design.md#package-and-authority) establishes catalog-based export and a shared runtime for the initial design | Keep this as architectural evidence. Reconcile current lean delivery and managed updates in the [skill owner](../product/capabilities/skill/index.md) before binding a current design section | Compare actual catalog delivery with clean export, stale selection, user additions and interrupted update recovery |
| test-plan | Draft [qualification matrix](../product/contracts/framework/foundation-qualification.test-plan.md#independent-qualification-scenarios) compares human, API and installed skill trials. F35 distinguishes loaded identity | Bind the matrix as draft for relevant trials. Add missing host-specific checks without reopening old results | Compare packed, installed and invoked guidance. Keep invocation unknown without independent host evidence |
| documentation | Accepted [installation guide](../../public/skill-installation.guide.md) covers selection, refresh, recovery and verification | Bind the full guide. Review publication boundaries and offline destinations separately | Compare npm and standalone routes and follow recovery instructions in an isolated home |
| help | Accepted [invocation section](../../public/skill-installation.guide.md#invoke-the-installed-skill) names Codex and Claude Code forms and warns about copy selection | Use that governed section with the guide's runtime and recovery instructions. Keep host files outside the binding roots | Try both invocation forms in qualified hosts and distinguish a stale host from an incorrect CLI version |
| accessibility | Accepted [accessibility guidance](../philosophies/interfaces-and-accessibility.philosophy.md#accessibility-in-design-and-completion) covers keyboard and non-color cues. Host-specific scope and evidence are absent | Bind a reviewed text interaction section in the skill owner after documenting supported controls and host limitations | Check plain-text invocation, reading order, keyboard-only selection and a screen-reader pass where available. Identify untested host controls |

## Guided workflows feature

| Role | Existing source and coverage | Proposed binding or correction | Required verification |
| --- | --- | --- | --- |
| product | Accepted [authority and purpose](../product/capabilities/skill/guided-workflows/guided-workflows.requirements.md#authority-and-purpose) identifies users, adaptation and verified delivery | Use this feature-specific purpose with the [feature index](../product/capabilities/skill/guided-workflows/index.md). Complete feature boundaries there if the passage is insufficient | Trace setup through handoff and verify shared service ownership remains with CLI |
| requirements | Accepted [observable requirements](../product/capabilities/skill/guided-workflows/guided-workflows.requirements.md#observable-requirements) include lifecycle readiness and scoped customization | Bind the full requirements. Reconcile superseded obligations with current decisions through references | Exercise GW-10 and GW-14 using missing inputs, an explicit selection and a task-only amendment |
| design | Accepted [shared engine](../product/capabilities/skill/guided-workflows/guided-workflows.design.md#shared-engine-and-responsibilities) maps terminal and skill inputs to the same session | Bind the full design with current amendments. Flag historical story behavior as retired in live guidance | Compare a terminal and agent decision on the same repository. Confirm neither regenerates native stories |
| test-plan | Draft [independent agent trial](../product/capabilities/skill/guided-workflows/guided-workflows.test-plan.md#independent-agent-trial) covers relocation, stale evidence and preserved mechanisms | Bind the full draft. Distinguish planned cases from executed evidence | In an isolated authorized trial, have an independent reviewer inspect actual reads and a refused transition on stale evidence |
| documentation | Active [workflows guide](../../public/workflows.guide.md#begin-with-the-selected-repository) routes from installed skill to repository instructions and modes | Use the full guide for user workflows. Check delivery and link coverage against the portable prompt index | Follow setup through DESIGN and REVIEW from npm. Use the shipped prompt index offline without requiring the npm guide |
| help | Accepted [mode index](../process/prompts/index.md) explains mode selection and inherited authority. Per-mode recovery lives in the prompts | Bind the index with links to specific prompts. Reconcile missing prerequisites or recovery at their prompt owners | Compare CLI help with agent PLAN and REVIEW, including incomplete evidence and no automatic implementation |
| accessibility | Accepted [conversation guidance](agent-questions.guide.md#conversation) covers numbered fallback, explicit choices and interruption. Accessible recovery checks remain missing | Add a feature-specific section to the guided test plan covering answer order, correction and resume. Bind only after substantive review | Repeat a grouped question in text-only and native Q&A, interrupt, resume and verify silence selects nothing |

## Execution and review boundary

1. Reproduce `stavel inspect --target .` and `stavel context --stage plan --json` on one clean revision.
   Save the preimages, states and existing owner graph. Compare each proposed reference with the effective
   artifact sections and aliases. For example, the guided test plan contains “Acceptance coverage”.
   Its “Failure, state and execution boundaries” needs inspection against “Failure and recovery”.
   The 0.5.0 checker requires one matching heading with real content. A semantically related heading
   alone cannot satisfy that test. Document any unmatched titles separately from missing substance.
2. Test declarations in isolation before any separately authorized repository edit. Follow the
   [declaration contract](../product/contracts/framework/capability-declarations.design.md#declaration-contract)
   and preserve the taxonomy's existing owner IDs, parents, paths and canonical product reference.
   Use one schema 1 declaration per existing owner, inline or via a reviewed manifest. Keep maturity
   and activation evidence separate from document state. Do not redeclare the existing feature under
   skill, invent an approval or activate additional checks. If declaration changes would enable new
   enforcement, retain the proposed mappings for owner review and stop that change.
3. Resolve each reference under approved documentation roots. Use `product` as the upstream provider
   for the inherited skill product role. A shared locator requires one provider. Reject conflicting
   providers, sibling inheritance, absent upstream roles, duplicate anchors, placeholders and paths
   to raw host files. Exercise a missing section and a changed source hash. Preserve reviewed revisions.
4. Repeat inspection and scoped context for each owner. Compare binding, applicability, current
   acceptance, section coverage and independent substantive review separately. Require one positive
   trace and a counterexample per claim. Report every residual gap with its owner. A reduction in the
   inventory count alone proves no improvement in quality. The navigation product change is independent.
5. Restore only the selected declaration and editable owner changes against verified postimages.
   Stop on drift. Check original owner graph, role findings, work registry, accepted sources and
   packet hashes. Keep history, the baseline and unrelated overrides unchanged.
