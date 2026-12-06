# {{CAPABILITY}} test plan

<!-- mdcomposer:meta
title: "{{CAPABILITY}} test plan"
kind: "template"
state: "draft"
audience: "public"
owner: "{{OWNER}}"
updated: "2026-11-25"
-->

<!-- Template output: save as identifier.test-plan.md, replace placeholders, then record real acceptance. -->

Status: draft. Contract: {{REQUIREMENTS}}. Owner: {{OWNER}}.

## Acceptance coverage

| Requirement / defining property | Input and setup | Independent expected result | Check and layer | Environment |
| --- | --- | --- | --- | --- |
| R-01 | Fixed case | Reference or invariant | Behavior / contract / integration | Supported setup |

## Failure and recovery

Cover relevant invalid input, unavailable dependencies, authorization, persistence, restart, cancellation, concurrency, and rollback boundaries. Scope checks to the actual change.

Use real temporary files/processes for filesystem and recovery contracts; fake external provider boundaries without hiding local effects. Keep domain/schema tests independent of transport, and exercise changed client/API contracts at their actual boundary. UI changes cover applicable keyboard/focus, loading/error/retry and accessibility behavior. A total suite count does not establish each service obligation.

## Empirical claims

If applicable, record dataset/version, held-out split, baseline, metrics, repetitions, cost model, and uncertainty. Separate conformance from performance.

## Commands and limitations

List real commands, manual procedures where needed, evidence outputs, and unsupported or deferred coverage. Do not select a new test stack solely for this framework.

This is the enduring verification strategy, not a second mutable ledger of every execution run. Actual commands, failures, remediation, review and acceptance belong in the applicable execution record using its supported evidence protocol. Distinguish deterministic structural checks, observed application behavior and fresh-agent semantic evaluation. Preserve failed attempts and source identity; never change a threshold or assertion merely to turn a result green.
