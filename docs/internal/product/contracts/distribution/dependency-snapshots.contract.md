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

## December 7 platform composition candidate

The WorkLogiq migration selects `tools/vendor/worklogiq-mdcomposer-0.1.1-platform.0.tgz`, SHA-256 `a050e546c5985353019c40188568168301d29ebc96e83772d955f0dec141ff04`. It was built from the independent mdcomposer checkout on `feat/platform-composition-contract`, based on source commit `d5bd0b7b73a4ed14793cda379eb28228082787ab` plus the locally maintained M1 changes; those changes are not represented as an upstream committed release. The candidate version is not published to npm.

The implementation and fresh reviewer independently ran 53 passing tests, including the corrected unselected-import mapping regression, offline packed installation and relocated skill. Linux qualification remains open. This was the first selected candidate; the M1.1 successor below is now selected. The older vendored artifact remains available as historical/recovery input. Private product/philosophy material is excluded from this generic dependency artifact.

M1.1 selects `tools/vendor/worklogiq-mdcomposer-0.1.1-platform.1.tgz`, SHA-256 `9b26cd31ff5d0df2c51991893542d09684ffc69f0c0d688d1230be6b9b1fef02`, from the same source branch/base plus reviewed local M1.1 changes. It adds the pure AST import-region inspection contract, preserves exact UTF-16 offsets and UTF-8 identities, and fixes authored inline marker examples. A fresh reviewer independently passed all 60 current mdcomposer tests and the offline packed helper case. Stavel's manifest and lock select this exact successor. It remains an unpublished candidate; source provenance, Linux and complete refreshed integration qualification are distinct from that selection.

December 9 requalification identifies those changes at clean committed mdcomposer source `2cd412df2f49c6a28e181091ff1a1e9e4aceccff`. `npm run check` passed TypeScript checking and all 60 tests, including offline packed installation and relocated skill execution. A direct archive-versus-rebuild comparison found identical `dist/index.cjs`, `dist/index.js` and `dist/mdcomposer.cli.cjs` bytes. The ecosystem cutover adds only repository-local Stavel policy and instructions, outside mdcomposer's explicit package membership; it does not require another dependency artifact or publication.
