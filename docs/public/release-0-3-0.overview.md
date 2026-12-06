# Stavel 0.3.0 release notes

<!-- mdcomposer:meta
title: "Stavel 0.3.0 release notes"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-06
-->

Stavel 0.3.0 adds lean adoption, optional canonical Markdown work management and versioned evidence, and fixes capture into explicitly configured legacy work paths. It retains the @worklogiq/stavel package identity and Node >=20.19.0 requirement.

## Changes

- A single asset catalog declares skill, repository and runtime destinations. New lean adoptions receive local authority and nine customizable core templates; complete guidance and specialized templates remain available offline in the installed distribution.
- Native tracking activates on demand. The selected Markdown backend discovers canonical capture/execution records and derives progress from plans and slices. Legacy JSON remains supported until an explicit checked migration.
- Bounded inline evidence, verified Git references and exact content-addressed fallback objects preserve historical inputs without requiring a separate verification document for every slice. Missing or tampered historical sources refuse verification.
- New default@2 naming includes 53 active document kinds, dotted filename types, explicit archive forms and the complete source-role defaults. Existing pinned naming stays authoritative.
- Workflow entry accepts external requirements, stories, designs and plans without duplicate registration. Planning and strict execution remain mandatory for implementation; code-change responses use the structured handoff format. New story defaults ask when relevant, preserving existing explicit ask/always/never choices.
- The top-level update command uses the existing managed skill refresh operation, retaining ownership, custom additions, preview/dry-run and recovery guarantees.
- IDEA capture permits its exact configured legacy registry/status destinations under .stavel-config while protecting configuration authority and unrelated paths. Regression coverage exercises actual fresh CLI creation, registration, subsequent capture, preview/dry-run and unchanged retry.

## Install and refresh

```sh
npm install --global @worklogiq/stavel@0.3.0
stavel --version
stavel update --agent codex --scope user --dry-run
stavel update --agent codex --scope user
```

Use claude-code for that host. A project dependency is a separate installation; select the exact version in that project's package manager. Package installation does not automatically refresh managed skills, prove a running host reloaded them, or modify adopted repository policy. See [installation](installation.guide.md) and [skill setup](skill-installation.guide.md).

## Existing adopters

Default@2 is selected for new adoption. Existing pinned baselines, editable templates, local philosophies, owners and work history retain their meanings. Select lean delivery, naming changes and native authority migration separately with reviewed previews and preserving checks. Unsupported legacy mappings remain actionable refusals; automatic reactivation of closed frozen legacy work is not supplied.

A pinned baseline without documentation.ownershipRoots.ideas keeps owner-local placement even if the newer package default supplies docs/internal/ideas. Select a [shared-root configuration amendment](../internal/dev/repository-migration.guide.md#select-a-shared-ideas-root-without-upgrading-the-baseline) separately, preserving other choices. Existing request IDs continue resolving their original capture paths; relocation is another migration.

The [CLI contract](framework-cli.contract.md) owns supported command behavior. The [0.2.0 release notes](release-0-2-0.overview.md) remain the historical boundary for that package.
