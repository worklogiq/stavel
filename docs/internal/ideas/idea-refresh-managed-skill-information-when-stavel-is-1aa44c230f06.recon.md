# Refresh managed skill information when Stavel is upgraded

<!-- mdcomposer:meta
title: "Refresh managed skill information when Stavel is upgraded: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->



## Original idea

<pre>IDEA: we need to make sure that when people install the newest version, we update the new skill informaion.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:50.686Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## November 30 research follow-up

The [global installation and multi-agent skill recon](../product/capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md) incorporates the subsequent global npm/default, optional project dependency, Claude and other agent availability discussion. It provides official host paths and precedence, managed export/update alternatives, local freshness evidence and a bounded packed global-install trial. This supplements the original capture without approving implementation or replacing its identity.

## Quick research and recommendation

Observed: Package scripts have no install/update skill hook. exportSkill builds a complete standalone skill, but refuses a destination whose existing bytes differ; that preservation rule prevents an in-place version refresh.

Evidence: [Package scripts](../../../package.json); [Export operation](../../../src/export/export.service.ts); [Installation guide](../../public/skill-installation.guide.md).

Proposed: Design a managed refresh using installed version/manifest provenance, preview and recovery. Update framework-owned assets while detecting local changes; report conflicts instead of replacing custom instructions. Keep repository baseline upgrades separately aligned.

Next: Design the supported host locations, install scopes, update trigger and missing/modified-manifest behavior; coordinate with the init-install idea.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-refresh-managed-skill-information-when-stavel-is-1aa44c230f06",
  "title": "Refresh managed skill information when Stavel is upgraded",
  "originalText": "IDEA: we need to make sure that when people install the newest version, we update the new skill informaion.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:50.686Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "user:2026-11-28:workflow-ideas-research:skill-refresh"
}
-->
