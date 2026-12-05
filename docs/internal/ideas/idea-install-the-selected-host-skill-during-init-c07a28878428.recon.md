# Install the selected host skill during init

<!-- mdcomposer:meta
title: "Install the selected host skill during init: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->



## Original idea

<pre>IDEA: we need to make sure that when someone runs "init" that the skill is installed.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:51.490Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## November 30 research follow-up

The [global installation and multi-agent skill recon](../product/capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md) incorporates the subsequent global npm/default, optional project dependency, Claude and other agent availability discussion. It provides official host paths and precedence, managed export/update alternatives, local freshness evidence and a bounded packed global-install trial. This supplements the original capture without approving implementation or replacing its identity.

## Quick research and recommendation

Observed: Init manages repository adoption and selected Git guards, not host skill installation. A healthy repeat init can return already-initialized before doing further setup. Current public guidance treats skill installation and repository adoption as separate choices.

Evidence: [Guided init](../../../src/guided/guided.service.ts); [Installation guide](../../public/skill-installation.guide.md).

Proposed: Make init ensure the complete skill is installed for the selected host/scope, including on repeat initialization. Reuse explicit saved choices and preserve customized installations. Show repository and host-destination effects in preview/dry-run; distinguish unsupported host setup from healthy repository adoption.

Next: Design the host/scope selection and explicitly amend the installation/adoption relationship. Link managed refresh rather than inventing another installer.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-install-the-selected-host-skill-during-init-c07a28878428",
  "title": "Install the selected host skill during init",
  "originalText": "IDEA: we need to make sure that when someone runs \"init\" that the skill is installed.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:51.490Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "user:2026-11-28:workflow-ideas-research:init-skill"
}
-->
