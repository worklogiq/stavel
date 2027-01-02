# Guided workflows feature

<!-- mdcomposer:meta
title: "Guided workflows feature"
kind: overview
state: active
audience: internal
owner: repository-maintainer
updated: "2026-12-31"
-->

Guided workflows owns conversational setup/customization and agent lifecycle behavior within the skill capability. The sibling CLI capability owns its command features and service contracts; shared configuration and distribution topics live under contracts. The [capability status file](../skill.status.json), indexed by the pointer-only [work registry](../../../../work-index.json), owns current work state, phase and next action.

| Canonical owner | Responsibility |
| --- | --- |
| [Requirements](./guided-workflows.requirements.md) | Observable outcomes and accepted intent |
| [Design](./guided-workflows.design.md) | Shared engine, state and representative flows |
| [Work context](work-context.design.md) | [Original approval](engineering-foundation-approval.decision.md) and [consolidated approval](consolidated-foundation.decision.md) |
| [Optional PR review and owned guard coverage](work-context.design.md#optional-pr-review-and-owned-guard-coverage) | [PR review corrective plan](optional-pr-review.execution-plan.md) and [CLI contract](../../../../../public/pr-review.contract.md) |
| [TASK completion amendment](../../cli/work-management/task-completion.design.md) | [TASK completion corrective plan](task-completion.execution-plan.md) and [qualification](task-completion.verification.md) |
| [Engineering foundation PLAN](execution/engineering-foundation/engineering-foundation.execution-plan.md) | [Slice tracker](execution/engineering-foundation/engineering-foundation.macro-execution.md) and original audit coverage preserved on hold |
| [Consolidated PLAN](consolidated-foundation.execution-plan.md) | [Selection precursor](successor-selection.execution-plan.md), [selected execution tracker](execution/engineering-foundation-successor/engineering-foundation-successor.macro-execution.md), [first-adopter evidence](first-adopter.verification.md), [integrated qualification](integrated-qualification.verification.md) and [historical reconciliation](historical-reconciliation.verification.md) |
| [Delivery workflows](./delivery-workflows.design.md) | EXPLORE, EXPERIMENT, DESIGN, PLAN, EXECUTE/STRICT, VIBE and REVIEW |
| [Decision register](./guided-workflows.decision.md) | Selected behavior and amendment sources |
| [Test plan](./guided-workflows.test-plan.md) | Behavioral, failure/recovery, packaging and agent acceptance |
| [Delivery verification](./guided-workflows-delivery.verification.md) | Actual local results, limitations and historical packet navigation |

Execution packets live under each working owner while active. Closed packets move as a unit into the configured archive mirror; canonical feature requirements/design remain here. Work state is read from its owning records, not inferred from document acceptance or a generated tracker.

## First npm release preparation

The [execution coordination plan](./execution/first-npm-release/first-npm-release.execution-plan.md) links four owner-local packets and 18 planned slices. It records actual design-selection provenance, the owner's task-scoped execution-slices-only choice, cross-packet evidence gates and meaningful readiness separately from the packet reader's local dependency eligibility.

The [draft release requirements](../../../contracts/framework/first-npm-release.requirements.md) and [test plan](../../../contracts/framework/first-npm-release.test-plan.md) coordinate managed installation/refresh, bounded initialization, [public onboarding](./public-onboarding.design.md) and distribution. The owner additionally selected the README Mermaid diagram and readable status command for delivery. Capability work records retain their own states; this proposal does not authorize publication or declare the remaining installer features complete.

## IDEA capture and research

The [philosophy pack workflow](philosophy-packs.design.md) reconciles the existing shareable-pack idea with the approved WorkLogiq initiative. Its CLI feature owns read-only pack inspection; composition/adoption/update remain explicit implementation slices.

The [canonical response format](../../../../process/prompts/strict.prompt.md#response-format) now owns status-first code-change reporting for STRICT, EXECUTE and VIBE. The earlier candidate is superseded; source prompts/skill route to the same packaged definition.

The [global installation and multi-agent skill recon](./global-installation-and-skill-availability.recon.md) extends installation/upgrade ideas with npm global use, optional project dependencies and skill discovery for Claude, Codex and other agents.

The [workflow and onboarding ideas research](./workflow-ideas.recon.md) links source-preserving captures for skill installation/refresh, TASK, optional issue tracking, public docs, status, metadata, lifecycle review and ideas taxonomy. These are proposals; capability-owned records retain their state.

[IDEA mode](./idea-capture.design.md) now has shared CLI/skill capture and registration. The [delivery verification](./ideas-delivery.verification.md) records actual implementation, checks and limitations; the capability status file owns current work state.

## Historical context (archived)

The [structured execution-response record](../../../../_archive/product/capabilities/skill/guided-workflows/structured-execution-responses.recon.md) preserves the MenuLogiq comparison and implementation evidence.

### Guided workflows draft packet

This retained navigation anchor identifies the original draft packet. The requirements, design and decisions above remain canonical; the historical packet links below preserve its preparation and execution evidence.

- [Execution coordination packet](../../../../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/index.md)
- [Coordination graph](../../../../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/guided-workflows.execution-plan.md)
- [Canonical packet manifest](../../../../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/packet.manifest.json)
