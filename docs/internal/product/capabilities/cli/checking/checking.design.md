# Repository checks and policy rules

<!-- mdcomposer:meta
title: "Repository checks and policy rules"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Scope and current evidence

Interface: check; rules list. This feature owns the responsibility below. Existing behavior is observed from the linked source and tests; future changes require their actual accepted contract.

Resolve the current manifest/config/distribution, check required routing and Markdown references, report amendments and run selected policy modules. rules list exposes versioned rule identities. Rule implementation is under src/rules.

## Decisions, constraints and rationale

Structural diagnostics do not establish semantic acceptance or agent fidelity. Missing, malformed and conflicting configuration must remain actionable. The default-kind fallback divergence is a reproduced gap owned by S-01.

The first-install repair adds an explicit check --managed-only scope for manifest-based adoption. Markdown and file-located policy findings are limited to manifest-owned files; required structure, root routing, manifest integrity and unlocated findings remain checked. Full-repository check remains the default. The scoped result includes a note explaining that pre-existing documents were not assessed. A missing manifest refuses the selected scope rather than claiming an empty successful install. This is an optional attribution view, not an automatic baseline or suppression of the full check. Repository Markdown inventory now shares the ignore-aware repository scanner.

## Verification and gaps

Existing framework and policy suites cover routing, links/fragments, identity, naming, metadata, audiences, archives and optional source rules. Maintain focused checkRepository and policy-service contracts, plus shared-rule helper tests and actual CLI exit/output cases.

## Story/template validation update

Default kind validation now consumes the default profile's canonical registry, including story. The configured story template must exist and declare kind: template; it is treated as intentional placeholder-bearing template content even outside the standard template directory. Current policy/planning tests verify kind consistency and missing/misclassified template diagnostics. The malformed-package inspection gap remains a separate unresolved foundation issue.

## Readability and optional linting exploration

The owner's 2026-12-03 request adds [human-readable structure and optional linting exploration](readable-code-and-optional-linting.recon.md). Checking owns the proposed lint aggregation and selected-rule behavior, with shared configuration and filesystem owners reused. Current shipped interfaces remain check and rules list; lint, glob limit overrides and ratcheting are proposals. The recon distinguishes existing opt-in rule behavior and reproduced gaps from future contracts.

## Planned delivery and owners

S-01 fixes fallback drift; S-06 builds doctor on mechanical findings plus explicitly review-required semantic work.

[source boundary](../../../../../../src/checking/checking.service.ts) | [CLI architecture](../cli.design.md) | [public CLI contract](../../../../../public/framework-cli.contract.md) | [initiative requirements](../../skill/guided-workflows/guided-workflows.requirements.md)
