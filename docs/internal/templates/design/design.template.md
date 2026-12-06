# {{CAPABILITY}} design

<!-- mdcomposer:meta
title: "{{CAPABILITY}} design"
kind: "template"
state: "draft"
audience: "public"
owner: "{{OWNER}}"
updated: "2026-11-25"
-->

<!-- Template output: save as identifier.design.md, replace placeholders, then record real acceptance. -->

Status: draft. Owner: {{OWNER}}. Acceptance authority/record: pending.

## Contract and context

Link accepted requirements, applicable philosophies, current owners, and observed behavior. State which parts are proposed.

## Data flow and responsibilities

Explain inputs, transformations, authoritative state, boundaries, outputs, errors, and side effects. Include a small diagram when it clarifies ownership.

Trace a representative operation through its actual entrypoint, validation, domain decisions, adapters and storage/clients. State each concept's canonical owner and what is derived. Component responsibilities, public interfaces and dependency direction must be understandable without mirroring every source file into a capability.

## Required mechanisms and alternatives

Show how defining properties are preserved. Compare meaningful options and record decisions. Do not substitute a conventional algorithm silently.

## Compatibility and operation

Address affected schema/API changes, migration, concurrency, recovery, trust boundaries, observability, and environment dependencies as applicable. Omit unrelated sections with a brief reason when needed.

## Verification and slices

Map requirements to checks and implementation slices. List material open decisions and the specific work dependent on them.

Explain how a reviewer can distinguish the required mechanism from a superficially similar substitute. An accepted story alone does not establish design readiness. Review/approval follows the effective repository policy; a default recommendation does not create a forced gate.
