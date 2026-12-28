# {{CAPABILITY}} design

<!-- mdcomposer:meta
title: "{{CAPABILITY}} design"
kind: "template"
state: "draft"
audience: "public"
owner: "{{OWNER}}"
updated: "2026-12-27"
-->

<!-- Template output: save as identifier.design.md, replace placeholders, then record real acceptance. -->

Status: draft. Owner: {{OWNER}}. Acceptance authority/record: pending.

## Contract and context

Link accepted requirements, applicable philosophies, current owners, and observed behavior. State which parts are proposed. Explain how the change advances any applicable governing intent. Scale the discussion to the consequences of failure. A small correction can cite an existing contract and explain the discrepancy.

## Data flow and responsibilities

Explain inputs, transformations, authoritative state, boundaries, outputs, errors, and side effects. Include a small diagram when it clarifies ownership.

Trace a representative operation through its actual entrypoint, validation, domain decisions, adapters and storage/clients. State each concept's canonical owner and what is derived. Component responsibilities, public interfaces and dependency direction must be understandable without mirroring every source file into a capability.

## Required mechanisms and alternatives

Show how defining properties are preserved. For consequential choices compare credible alternatives, failure modes, compliance costs and ongoing maintenance. Record why the chosen mechanism fits. Avoid speculative alternatives for a routine correction.

## Compatibility and operation

Address affected schema/API changes, migration, concurrency, recovery, trust boundaries, observability, and environment dependencies as applicable. Omit unrelated sections with a brief reason when needed.

For adopter-facing changes compare fresh setup with existing use. Identify who needs to act, how they discover the change, which decisions survive and what adoption costs. Reuse equivalent guidance.

## Verification and open decisions

Map each outcome to observable evidence, including applicable refusal and recovery cases. Identify material open decisions and who can resolve them. Reuse equivalent reviewed sections. Delivery decomposition and sequencing belong in PLAN.

Explain how a reviewer can distinguish the required mechanism from a superficially similar substitute. An accepted story alone does not establish design readiness. Review/approval follows the effective repository policy; a default recommendation does not create a forced gate.
