# Adopt the qualified published mdcomposer dependency

<!-- mdcomposer:meta
title: "Adopt the qualified published mdcomposer dependency: Actionable task"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-09
externalIssues: [{"provider":"github","id":"13","url":"https://github.com/worklogiq/stavel/issues/13","relationship":"tracks"}]
-->

## Original request

<pre>Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.</pre>

## Intended outcome

Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.

## Acceptance

- Audit vendored tarballs, file/sibling inputs, frozen locks, build docs and provenance; choose the qualified registry version.
- Verify fresh install, composition behavior, executable and portable skill parity; preserve the bundled runtime closure.
- Retire obsolete archives only when replacement, retention needs and recovery are verified.

## Source and next action

user:2026-12-09:worklogiq-ecosystem-backlog

Captured: 2026-12-09T10:40:46.383Z.

Review the outcome and acceptance, then select authorized execution. Capability work owns lifecycle state; capture alone does not authorize implementation or external issue creation.

<!-- stavel:task
{
  "schemaVersion": 1,
  "id": "task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246",
  "title": "Adopt the qualified published mdcomposer dependency",
  "originalText": "Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.",
  "source": "user:2026-12-09:worklogiq-ecosystem-backlog",
  "capturedAt": "2026-12-09T10:40:46.383Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "ecosystem-20261209-published-mdcomposer-adoption",
  "outcome": "Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.",
  "acceptance": [
    "Audit vendored tarballs, file/sibling inputs, frozen locks, build docs and provenance; choose the qualified registry version.",
    "Verify fresh install, composition behavior, executable and portable skill parity; preserve the bundled runtime closure.",
    "Retire obsolete archives only when replacement, retention needs and recovery are verified."
  ]
}
-->
