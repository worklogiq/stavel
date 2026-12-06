# {{CAPABILITY}} requirements

<!-- mdcomposer:meta
title: "{{CAPABILITY}} requirements"
kind: "template"
state: "draft"
audience: "public"
owner: "{{OWNER}}"
updated: "2026-11-25"
-->

<!-- Template output: save as identifier.requirements.md, replace placeholders, then record real acceptance. -->

Status: draft. Owner: {{OWNER}}. Acceptance authority/record: pending.

## Inputs and observable behavior

| ID | Requirement | Acceptance scenario | Priority / in scope |
| --- | --- | --- | --- |
| R-01 | State a testable behavior | Given input and state, when action, then result | Required |

Identify actors, trust boundaries, valid/invalid input, state transitions, outputs and observable failure behavior. Include boundary cases and preserve authoritative external story/requirement IDs rather than creating replacements. Requirements describe needed outcomes and mandated mechanisms; design selects unspecified implementation.

## Required mechanisms

State any algorithm, distinct concept, ordering, recurrence, information flow, or ownership boundary that is itself part of the requirement. Explain why it matters and what property would distinguish it from an unacceptable substitute. Write "none" when implementation is intentionally open.

## Constraints

Relevant performance, resource budgets, reliability, security/privacy, compatibility, accessibility, and failure behavior. Mark unknown values unknown; do not invent measurements.

For changed APIs/data, name contract/schema owners, authorization/scope rules, idempotency and compatibility expectations. State constraints only where applicable, with a rationale for exclusions rather than an unrelated checklist.

## Non-goals and open decisions

Separate deferred behavior from unresolved requirements. Link design, reference examples, and the verification plan. An implementation plan cannot silently waive a required row.
