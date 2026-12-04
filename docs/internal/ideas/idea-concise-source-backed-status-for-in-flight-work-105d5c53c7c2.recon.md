# Concise source-backed status for in-flight work

<!-- mdcomposer:meta
title: "Concise source-backed status for in-flight work: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->



## Original idea

<pre>IDEA/EXPLORE: we need to make sure that we have a "status" command of sorts that can give stavel a summary of in-flight work and stuff, so that stavel can consistently search the repo for its indexes of plannign docs, etc, so that if someone wants a "overall status of projects" they can find it.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:56.843Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Selected delivery on November 30

The owner subsequently selected implementation of the readable status command. The [work-management owner](../product/capabilities/cli/work-management/work-management.design.md) describes the read-only interface and [release preparation verification](../product/contracts/framework/first-npm-release-preparation.verification.md) records actual checks and limitations. The original capture identity below is retained; capability work owns current implementation/closure state.

## Original research and recommendation

Observed: work list already resolves the configured registry and capability records, validates them and emits JSON with source hashes. It has no concise human summary, filters or status entrypoint. Before this capture, the observed open item was cli/repeat-initialization in verification/REVIEW.

Evidence: [Work reader](../../../src/work/work.service.ts); [CLI adapter](../../../src/cli/stavel.cli.ts); [Work ownership contract](../product/contracts/configuration/work-status.design.md).

Proposed: Provide a discoverable status command or work-summary facade over the existing reader: in-flight initiatives, mode/phase, implementation state, blockers, next action and owning plan/tracker links. Support configured roots, scopes and JSON; report missing/invalid sources distinctly. Do not maintain a second persisted status summary or infer state from document presence.

Next: Design the human output, filters, evidence-drift diagnostics and skill startup/status routing. Preserve source provenance and cross-check records before reporting completion.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-concise-source-backed-status-for-in-flight-work-105d5c53c7c2",
  "title": "Concise source-backed status for in-flight work",
  "originalText": "IDEA/EXPLORE: we need to make sure that we have a \"status\" command of sorts that can give stavel a summary of in-flight work and stuff, so that stavel can consistently search the repo for its indexes of plannign docs, etc, so that if someone wants a \"overall status of projects\" they can find it.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:56.843Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "user:2026-11-28:workflow-ideas-research:status-summary"
}
-->
