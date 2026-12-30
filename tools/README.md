# Historical tooling inputs

<!-- mdcomposer:meta
title: "Historical tooling inputs"
kind: "overview"
state: "draft"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-28"
-->

The [vendor inventory](vendor/README.md) preserves historical Markdown engine builds and recovery inputs. Current source builds use the exact registry version from the [dependency contract](../docs/internal/product/contracts/distribution/dependency-snapshots.contract.md). Update the dependency and lock together and repeat [build and distribution checks](../scripts/README.md).

Never substitute local sibling source for an installed consumer check. Keep the [product packaging boundary](../docs/internal/dev/project-profile.overview.md#local-repository-organization) intact.
