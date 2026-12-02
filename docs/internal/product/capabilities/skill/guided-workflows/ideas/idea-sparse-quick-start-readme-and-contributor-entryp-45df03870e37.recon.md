# Sparse quick-start README and contributor entrypoint with public documentation

<!-- mdcomposer:meta
title: "Sparse quick-start README and contributor entrypoint with public documentation: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: we need to make sure that our "Readme" is sparse, and gets a user running quickly, providing the basic commands, and POINTS to developer contribution guidelines. We also need a contributing.md that does the same BUT we need a robust set of public documentation that is linked to from the readme (and could eventually be part of a website) and that documentation will document the configurations, etc - troubleshooting steps and such</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:54.222Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: README mixes onboarding, contributor commands and internal contracts. CONTRIBUTING.md is absent. The public index exposes only installation and the CLI contract; reusable public configuration and guard guidance already exists elsewhere.

Evidence: [README](../../../../../../../README.md); [Public index](../../../../../../public/index.md); [Configuration contract](../../../../../dev/configuration.contract.md); [Git guards guide](../../../../../dev/git-guards.guide.md).

Proposed: Keep README sparse: purpose, truthful quick start, basic commands, public documentation and contributor links. Add a concise host-named CONTRIBUTING.md. Curate navigable public installation/upgrade, workflow, configuration/reference and troubleshooting guides that can later feed a website. Reuse canonical public owners instead of duplicating policy.

Next: Plan a documentation-only information architecture and command examples against actual shipped behavior. Preserve the current pre-publication limitation; do not imply npm publication.

See the [research overview](../workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-sparse-quick-start-readme-and-contributor-entryp-45df03870e37",
  "title": "Sparse quick-start README and contributor entrypoint with public documentation",
  "originalText": "IDEA: we need to make sure that our \"Readme\" is sparse, and gets a user running quickly, providing the basic commands, and POINTS to developer contribution guidelines. We also need a contributing.md that does the same BUT we need a robust set of public documentation that is linked to from the readme (and could eventually be part of a website) and that documentation will document the configurations, etc - troubleshooting steps and such",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:54.222Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:public-docs"
}
-->
