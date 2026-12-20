# Offline tooling input

<!-- mdcomposer:meta
title: "Offline tooling input"
kind: "overview"
state: "draft"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-19"
-->

The [vendor inventory](vendor/README.md) records the independently produced Markdown dependency used to build this checkout. Follow it to compare the revision and digest before replacing an archive. Reconcile the dependency declaration and lockfile in the same change, then repeat [build and distribution checks](../scripts/README.md).

Keep application code and local scripts with their own owners. A missing archive requires the approved pinned input. Never substitute local sibling source for an installed consumer check. Keep the [product packaging boundary](../docs/internal/dev/project-profile.overview.md#local-repository-organization) intact.
