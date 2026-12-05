# Stavel 0.2.0 release notes

<!-- mdcomposer:meta
title: "Stavel 0.2.0 release notes"
kind: overview
state: draft
audience: public
owner: repository-maintainer
updated: 2026-12-04
-->

Stavel 0.2.0 improves first installation, guided adoption, workflow capture and optional source checks. Source: user:2026-12-04:merge-and-publish-stavel-0.2.0. The install instructions below target the exact version; a checkout build remains available for local testing.

Publication status: 0.2.0 is not published. npm rejected the requested name `stavel` as too similar to the existing package `save`. Registry installation and scoped-package migration below are pending resolution of that rejection. Existing `@worklogiq/stavel@0.1.0` downloads remain unchanged and are not deprecated.

## Changes since 0.1.0

- The npm package name is now `stavel`. The CLI and skill names stay the same. Existing scoped installations can follow the [migration instructions](installation.guide.md#move-from-the-earlier-scoped-package); deprecation points users to the new package without removing old pinned versions.
- Repository discovery uses tracked and untracked nonignored Git inventory, with a bounded iterative fallback for non-Git targets. Scan progress and located input failures make large-folder setup problems easier to diagnose.
- Guided adoption offers default, augmented and mapped document taxonomies. Conditional follow-ups are discoverable before selection, and free-text workflow policy requires an explicit structured commit choice. The effective taxonomy and complete configuration appear before alignment.
- CLI discovery includes version output and readable contextual help. Plan help explains folder binding and recovery expectations. The managed-only check option separates adopted framework files from unrelated pre-existing document findings while retaining framework integrity checks.
- Initialization recognizes ready setups and prepares preserving repairs for supported missing assets. Managed skill removal followed by ensure can reinstall into owned empty directories, while foreign files and links remain protected.
- TASK captures actionable outcomes and acceptance or promotes an idea without duplicating its identity. PHILOSOPHY guides updates to relevant philosophy documents and indexes. Optional external tracking prepares editable issue drafts and preserving metadata references; issue creation uses an explicitly authorized host transport.
- Optional repository linting combines enabled tools, naming conventions, file-length and line-width limits, file/glob overrides, exclusions and explicit debt ratchets in stavel.lint.json. Lifecycle consistency checks provide advisory review findings. Normal checks preserve the selected baseline.
- Source modules group cohesive responsibilities and canonical domain/input/output types under their owner directories. Stavel's own Prettier choice remains local development tooling; adopters select their own conventions and enabled checks.

The [CLI contract](framework-cli.contract.md), [daily workflow](workflows.guide.md), [configuration guide](configuration.guide.md) and [linting guide](linting.guide.md) describe the supported interfaces and boundaries.

The filled stavel.lint.json debt entries and Prettier settings in this checkout belong to Stavel's own development workflow and are not adopter defaults. Newly captured ideas keep their recorded lifecycle and are outside this release's implemented feature list.

## Install and update

From npm:

~~~sh
npm install --global stavel@0.2.0
stavel --version
~~~

See [installation](installation.guide.md) for project-pinned alternatives and checkout builds, and [skill installation](skill-installation.guide.md) for explicit inspect/update previews.

Invoke the installed skill with /stavel in Claude Code, or $stavel / a selected @stavel mention in Codex. CLI and skill updates preserve a repository's selected configuration, editable templates, owner records and baseline pins. This package release does not change the selected default profile version from 1 or automatically migrate an existing adopter. Explicit baseline upgrades retain their reviewed migration path.

The earlier 0.1.0 publication and host evidence remain historical records. Version 0.2.0 source, built artifacts and runtime qualification have their own evidence. The owner accepted closing the outstanding Claude host check for personal verification and reopening if needed; no new native host observation is implied by package installation checks.
