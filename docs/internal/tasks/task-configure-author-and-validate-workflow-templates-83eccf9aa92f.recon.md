# Configure, author and validate workflow templates

<!-- mdcomposer:meta
title: "Configure, author and validate workflow templates: Actionable task"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-19
-->

## Original request

<pre>People and agents need to know which documents a complete design packet requires. Let teams declare which templates apply to each phase and why. Provide sensible defaults, a stable CLI to discover and edit templates, a TEMPLATE workflow and validation that distinguishes obligations from recommendations. Keep the rendered documents useful to human readers.</pre>

## Intended outcome

Design a versioned repository-owned template contract for people, agents and automation. Begin with DESIGN packets and show how the same model applies to stories. Review the contract before implementing new commands.

## Acceptance

- Resolve stable template identities, phase, repository path, human-readable intent, applicability and required or recommended status. Demonstrate defaults and overrides for UI, backend, combined and story work.
- Specify discovery and safe add and update operations through one versioned CLI contract and a TEMPLATE mode using it. Include compatibility with the artifact catalog, configured story selections, local edits and external inputs.
- Show how DESIGN discovers and follows the selection. Define precedence, migration, distribution, conflict handling and diagnostics. Packet validation must distinguish missing or invalid required outputs from recommendations and explain what still needs human review.
- Exercise representative UI, backend and story cases through normal CLI and agent entry points. Review generated examples and instructions for meaningful headings, whitespace, lists, context and readable decisions. Record open questions before approving implementation.

## Source and next action

maintainer:2026-12-09:workflow-template-contract:public-summary

Captured: 2026-12-19T23:01:18.653Z.

Review the outcome and acceptance, then select authorized execution. Capability work owns lifecycle state; capture alone does not authorize implementation or external issue creation.

<!-- stavel:task
{
  "schemaVersion": 1,
  "id": "task-configure-author-and-validate-workflow-templates-83eccf9aa92f",
  "title": "Configure, author and validate workflow templates",
  "originalText": "People and agents need to know which documents a complete design packet requires. Let teams declare which templates apply to each phase and why. Provide sensible defaults, a stable CLI to discover and edit templates, a TEMPLATE workflow and validation that distinguishes obligations from recommendations. Keep the rendered documents useful to human readers.",
  "source": "maintainer:2026-12-09:workflow-template-contract:public-summary",
  "capturedAt": "2026-12-19T23:01:18.653Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "2026-12-09-workflow-template-contract",
  "outcome": "Design a versioned repository-owned template contract for people, agents and automation. Begin with DESIGN packets and show how the same model applies to stories. Review the contract before implementing new commands.",
  "acceptance": [
    "Resolve stable template identities, phase, repository path, human-readable intent, applicability and required or recommended status. Demonstrate defaults and overrides for UI, backend, combined and story work.",
    "Specify discovery and safe add and update operations through one versioned CLI contract and a TEMPLATE mode using it. Include compatibility with the artifact catalog, configured story selections, local edits and external inputs.",
    "Show how DESIGN discovers and follows the selection. Define precedence, migration, distribution, conflict handling and diagnostics. Packet validation must distinguish missing or invalid required outputs from recommendations and explain what still needs human review.",
    "Exercise representative UI, backend and story cases through normal CLI and agent entry points. Review generated examples and instructions for meaningful headings, whitespace, lists, context and readable decisions. Record open questions before approving implementation."
  ]
}
-->
