# Qualify typed adapter definition and execution enforcement

<!-- mdcomposer:meta
title: "Qualify typed adapter definition and execution enforcement: Story"
kind: story
state: draft
audience: internal
owner: "Stavel CLI maintainers"
updated: 2026-12-09
externalIssues: [{"provider":"github","id":"12","url":"https://github.com/worklogiq/stavel/issues/12","relationship":"tracks"}]
-->

## Outcome and scope

Prepare a bounded, configurable call-target qualification that distinguishes typed context-bound forwarding definitions and factories from actual API execution. Consumers retain their own architecture and exception decisions. This story selects no new rule, technology profile or mandatory query mechanism.

## Existing owners

Reuse [composition boundaries](checking/composition-boundaries.design.md) and [linting](checking/linting.design.md). The boundary-rule matrix remains a proposal; capture does not implement it.

## Acceptance

- [ ] Record the selected configurable profile and positive/negative fixture scope before implementation.
- [ ] Distinguish forwarding definitions/factories, query or mutation execution, injected methods and coordinated imperative lifecycle commands.
- [ ] Preserve context validation and raw-transport/security restrictions; keep consumer-specific exceptions in consumer repositories.
- [ ] Qualify any later implementation through the packaged tool and explicit consumer invocation.

## Native tracking

Native TASK: [task-qualify-typed-adapter-definition-and-execution-e-18d8b5990b92](../../../tasks/task-qualify-typed-adapter-definition-and-execution-e-18d8b5990b92.recon.md). Source: user:2026-12-09:public-delivery-generic-adapter-enforcement-follow-up. Stable request ID: `public-api-adapter-definition-execution-delivery-20261209-v1`.

Status: planned/not-started. Next action: prepare a bounded fixture plan from the existing design when this follow-up is selected. No implementation, policy tightening, release or external issue is performed by capture.
