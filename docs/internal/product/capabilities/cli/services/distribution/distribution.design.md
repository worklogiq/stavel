# Distribution and catalog resolution

<!-- mdcomposer:meta
title: "Distribution and catalog resolution"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Shared responsibility

Locate explicit or relocatable package/skill asset roots; validate product/schema and contained asset paths; load baseline configuration, questions and version evidence. This is reused by planning, checking, decisions and export.

Without an explicit sourceRoot, the executing runtime owns its asset selection. Package dist and source src layouts use their parent package; complete standalone scripts use that installation's assets/framework. Bundled development consumers resolve the nearest matching package ancestor. The caller's working directory and argv location cannot supply a fallback distribution. A damaged selected installation refuses rather than borrowing another checkout's catalog/version. Explicit sourceRoot remains a deliberate complete-source override.

Implementation: [src/distribution.service.ts](../../../../../../../src/distribution/distribution.service.ts). This document records the local boundary and verification obligations, not a claim that a filename proves architecture.

## Behavioral verification

Test an explicit valid root, missing/incomplete assets, unsupported product/schema, unsafe asset paths, missing versions and packed/relocated discovery. Colocated resolver cases cover these boundaries and actual CLI/CJS/ESM behavior from intact/damaged relocated packages and standalone exports while an unrelated valid caller checkout exists. Refusal must preserve both selected roots, including missing target/home existence and file timestamps. Complete package/standalone selection and explicit overrides remain supported. The current release audit retains the reproduced pre-fix successful-but-wrong source outcome separately from the corrected failures.

[Service verification matrix](../../service-verification.test-plan.md) owns the explicit coverage gaps. Reuse fixtures where useful; test outcomes rather than private implementation shape.

## Consumers and change contract

[CLI architecture](../../cli.design.md) maps consumers and source ownership. Preserve accepted effects/errors and public-library consumers during changes. Material boundary changes update this owner and affected feature docs; shared definitions are not copied into every feature.
