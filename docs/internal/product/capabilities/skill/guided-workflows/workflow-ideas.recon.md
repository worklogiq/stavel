# Workflow and onboarding ideas research

<!-- mdcomposer:meta
title: "Workflow and onboarding ideas research"
kind: recon
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

The owner's 2026-11-28 IDEA/EXPLORE request authorized quick research with subagents and durable idea capture. Three independent read-only research slices inspected installation, workflow/tracking, and public documentation/guards. This pass records proposals; it does not select designs or implement features.

## Existing register and source-backed discovery

Yes, ideas are already registered. The [work registry](../../../../work-index.json) contains capability/status-file pointers only. [Skill status](../skill.status.json) and [CLI status](../../cli/cli.status.json) own work state; there is no separate idea-only register. The supported idea operation preserves original text/source in one recon record and registers workType=idea. The owner's [2026-12-02 decision](../../../../decisions/shared-ideas-home.decision.md) selects the shared [internal ideas home](../../../../ideas/index.md) for this repository and new default-profile adopters, superseding the original owner-local placement recommendation. A directory and a register serve different purposes and can coexist.

The read-only command node dist/stavel.cli.cjs work list --target . returned valid source-backed records. Before these captures, six items were registered and only cli/repeat-initialization remained open. Historical design prose sometimes says these commands are proposed; current implementation and delivery evidence establish that IDEA and work list are delivered. The new status proposal improves presentation/discovery over that existing mechanism.

## Captured proposals

The November 30 follow-up adds [global npm CLI and multi-agent skill availability](./global-installation-and-skill-availability.recon.md), with its own source-preserving idea below. It links the existing installation/refresh proposals and preserves all prior work identities.

Each linked record preserves the original request, source and stable identity, then adds observed evidence, recommendations and unresolved boundaries. The capability status files remain the lifecycle owners; this table is navigation only.

| Captured idea | Accountable owner |
| --- | --- |
| [Global npm CLI and discoverable portable skill across AI agents](../../../../ideas/idea-global-npm-cli-and-discoverable-portable-skill-a-8ee9d28fd544.recon.md) | skill / guided-workflows |
| [Refresh managed skill information when Stavel is upgraded](../../../../ideas/idea-refresh-managed-skill-information-when-stavel-is-1aa44c230f06.recon.md) | cli |
| [Install the selected host skill during init](../../../../ideas/idea-install-the-selected-host-skill-during-init-c07a28878428.recon.md) | cli |
| [TASK workflow for actionable work alongside IDEA](../../../../ideas/idea-task-workflow-for-actionable-work-alongside-idea-fe774546d112.recon.md) | skill / guided-workflows |
| [Optional issue tracking with editable IDEA and TASK templates](../../../../ideas/idea-optional-issue-tracking-with-editable-idea-and-t-5cfa5c44cb7f.recon.md) | skill / guided-workflows |
| [Sparse quick-start README and contributor entrypoint with public documentation](../../../../ideas/idea-sparse-quick-start-readme-and-contributor-entryp-45df03870e37.recon.md) | skill / guided-workflows |
| [README Mermaid diagram for the recommended workflow](../../../../ideas/idea-readme-mermaid-diagram-for-the-recommended-workf-a7ff10a31a44.recon.md) | skill / guided-workflows |
| [Concise source-backed status for in-flight work](../../../../ideas/idea-concise-source-backed-status-for-in-flight-work-105d5c53c7c2.recon.md) | cli |
| [Configurable issue and task links in Markdown metadata](../../../../ideas/idea-configurable-issue-and-task-links-in-markdown-me-e179b5fdce09.recon.md) | skill / guided-workflows |
| [Review lifecycle metadata and checklist consistency before commit](../../../../ideas/idea-review-lifecycle-metadata-and-checklist-consiste-2fc72e932556.recon.md) | cli |
| [First-class owner-local ideas directories in the documentation taxonomy](../../../../ideas/idea-first-class-owner-local-ideas-directories-in-the-4efba81797b5.recon.md) | skill / guided-workflows |

## Alignment and useful next step

TASK makes sense as an actionable-work intake distinct from a thought; both should use the existing register. An IDEA-to-TASK transition should retain identity and provenance rather than create duplicate work. The owner's December 2 addition to the [TASK idea](../../../../ideas/idea-task-workflow-for-actionable-work-alongside-idea-fe774546d112.recon.md) includes a first-class shared `docs/internal/tasks/` home, analogous to the selected shared ideas home, with configurable placement and taxonomy/navigation support for Stavel and new adopters. Capability status files retain lifecycle ownership; directory indexes do not become separate backlogs. TASK directory support remains future design scope.

The tracking request already supplies two product choices: external tracking is disabled by default, and first applicable use asks unless answered. Keep unanswered versus explicitly disabled distinct, provide editable IDEA/TASK templates, and reuse recorded choices. No provider or project was selected and no external action is authorized by this research. The metadata request's unfinished “configurable so that” condition remains open. The trailing “ALS” supplied no additional requirement.

GitHub supports Mermaid in Markdown ([official documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)). The requested future onboarding flow is:

~~~mermaid
flowchart LR
    I["IDEA"] --> D["DESIGN"]
    T["TASK (proposed)"] --> D
    E["EXPLORE"] --> D
    D --> P["PLAN"] --> X["EXECUTE"] --> C["REVIEW / CLOSE"]
~~~

This is a proposed documentation diagram, not a new mode contract. Current REVIEW supports closure; CLOSE is an outcome until explicitly designed as a mode. Detailed workflow guidance still owns proportional paths, EXPERIMENT and VIBE.

Suggested next selection: design managed skill installation/refresh together; then TASK plus tracking/metadata; then status and lifecycle review. Public onboarding can be a separate documentation slice using only delivered commands, updating the diagram as modes become supported. No implementation order is accepted by this suggestion.

## November 28 verification

- npm test: 394 tests; 393 passed, zero failed, one skipped.
- npm run check: zero diagnostics. git diff --check also passed for tracked changes.
- Actual work list discovers all ten captures. Focused verification checked their original-text payloads, unique identities, unchanged request-ID retries, CLI dry-run preservation, and preservation of all six prior work items and the pointer-only registry.
- Independent read-only integration review checked request coverage, canonical source fingerprints, record references, local links and the distinction between proposals and shipped behavior. Display metadata uses the client's November 28 date; capturedAt retains the capture operation's UTC timestamp.

These checks validate the repository and capture behavior, not the proposed features. The original ten proposals remain IDEA/planned with implementation not started. The task branch is docs/workflow-ideas-research; design selection is the durable next step. No commit, push, issue creation, host skill replacement or publication was performed.

## November 30 follow-up

The subsequent release-preparation task produced [draft release requirements](../../../contracts/framework/first-npm-release.requirements.md), local installation/initialization/onboarding designs and a [verification record](../../../contracts/framework/first-npm-release-preparation.verification.md). Installation, refresh, global availability and public-onboarding ideas now have design work; the explicitly selected readable status and README diagram have bounded implementation/verification. Read current capability status rather than treating the earlier planned-state snapshot as current.

The [global CLI and multi-agent skill recon](./global-installation-and-skill-availability.recon.md) owns the subsequent npm/global, optional local dependency, Claude and other host research, isolated global-install experiment, current check results and unresolved design decisions. The additional linked proposal also remains IDEA/planned; all eleven capture identities and links were independently reviewed.
