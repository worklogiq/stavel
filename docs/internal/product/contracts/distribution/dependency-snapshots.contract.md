# Prepublication dependency snapshots

<!-- mdcomposer:meta
title: "Prepublication dependency snapshots"
kind: contract
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

Public npm publication and its release pipeline are deferred by the user. The framework therefore builds against a repository-contained npm package snapshot of mdcomposer under tools/vendor. The package lock records the snapshot integrity. A fresh checkout does not require a sibling checkout, npm login or an unpublished registry version. The published framework artifact bundles its executable dependencies and has no runtime package dependencies.

The snapshot is a temporary package delivery mechanism. mdcomposer's source remains owned by its separate public repository. Do not edit the archive or copy its implementation into the framework. To refresh it, validate mdcomposer, create its npm pack artifact, copy that artifact into tools/vendor, update the dependency and lock, and rerun framework package and standalone-skill checks. Record the source commit and SHA-256 alongside the archive.

The MenuLogiq integration uses the same approach through temporary pnpm overrides while retaining intended public version declarations. Its local policy supplements remain owned by MenuLogiq.

The [initial release input selection](initial-release-inputs.decision.md) retains this reproducible build snapshot for Stavel's 0.1.0 candidate; upstream mdcomposer publication is not required first. Keep the archive until an actual upstream replacement is explicitly selected and qualified. If selected, use its exact published version, regenerate package-lock.json and reverify bundled runtime/notices and clean installation. Publishing Stavel alone does not remove a required source build input.

Later consumer override cleanup remains owned by that consumer and its authorized release task. A successful local snapshot install does not establish registry availability, publishing access or consumer migration. This initial release selection changes no archive bytes, source ownership or refresh obligations.
