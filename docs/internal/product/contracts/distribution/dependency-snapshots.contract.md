# Registry dependencies and historical snapshots

<!-- mdcomposer:meta
title: "Registry dependencies and historical snapshots"
kind: contract
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

## Current input

Use `npm ci` with the exact public development dependency
`@worklogiq/mdcomposer@0.2.0` and the committed lock. The
[published package qualification](published-mdcomposer.verification.md) records
the selection, hash checks and compatibility boundary for
[issue 13](https://github.com/worklogiq/stavel/issues/13). No vendored or sibling
build input is needed. Keep the verified helper, MIT license and transitive
notices in bundled Stavel and portable skill deliveries. Never require a
runtime npm install. Changing the transport for philosophy sources or a
downstream checkout remains separate work.

## Recovery

The [initial selection](initial-release-inputs.decision.md) and December
comparisons below explain why the [three archives](../../../../../tools/vendor/README.md)
remain. Retain those exact bytes while supported historical builds or rollback
need them. For rollback restore the previous manifest, lock, build sources and
matching platform.1 archive from the same trusted revision. Recheck integrity,
frozen installation and package and skill behavior before using the result.
Do not fall back to a local archive automatically on a registry failure.

## December 7 platform composition candidate

The original candidate used `tools/vendor/worklogiq-mdcomposer-0.1.1-platform.0.tgz`, SHA-256 `a050e546c5985353019c40188568168301d29ebc96e83772d955f0dec141ff04`. It was built from the independent mdcomposer checkout on `feat/platform-composition-contract`, based on source commit `d5bd0b7b73a4ed14793cda379eb28228082787ab` plus the locally maintained M1 changes; those changes are not represented as an upstream committed release. The candidate version is not published to npm.

The implementation and fresh reviewer independently ran 53 passing tests, including the corrected unselected-import mapping regression, offline packed installation and relocated skill. Linux qualification remains open. This was the first selected candidate; the M1.1 successor below followed it. The older vendored artifact remains available as historical/recovery input. Private product/philosophy material is excluded from this generic dependency artifact.

M1.1 selected `tools/vendor/worklogiq-mdcomposer-0.1.1-platform.1.tgz`, SHA-256 `9b26cd31ff5d0df2c51991893542d09684ffc69f0c0d688d1230be6b9b1fef02`, from the same source branch/base plus reviewed local M1.1 changes. It adds the pure AST import-region inspection contract, preserves exact UTF-16 offsets and UTF-8 identities, and fixes authored inline marker examples. A fresh reviewer independently passed all 60 mdcomposer tests at that revision and the offline packed helper case. Stavel's manifest and lock at that revision selected this successor. It remains an unpublished candidate; source provenance, Linux and complete refreshed integration qualification are distinct from that selection.

December 9 requalification identifies those changes at clean committed mdcomposer source `2cd412df2f49c6a28e181091ff1a1e9e4aceccff`. `npm run check` passed TypeScript checking and all 60 tests, including offline packed installation and relocated skill execution. A direct archive-versus-rebuild comparison found identical `dist/index.cjs`, `dist/index.js` and `dist/mdcomposer.cli.cjs` bytes. That comparison covers the identified revision. Validate later changes independently before selecting a replacement.
