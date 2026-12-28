# Repository configuration contract

<!-- mdcomposer:meta
title: "Repository configuration contract"
kind: overview
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

The [repository-owned configuration design](repository-configuration.design.md) owns committed taxonomy/workflow/tooling choices, decision references, startup resolution and upgrades. It supplements the [shipped configuration contract](../../../dev/configuration.contract.md) with the implemented canonical entrypoint and shared resolver. The December 9 execution section records the current consolidation plan and acceptance.

The proposed [engineering context](engineering-context.design.md) connects effective
policy to read-only discovery, scoped reconfiguration and readiness checks.
The pending amendment specifies [external operation choices](engineering-context.design.md#external-operation-selection)
and [verified activation](engineering-context.design.md#preset-activation-and-evidence) within existing topics.

The [work status design](work-status.design.md) defines pointer-only registration, capability-owned state, transient query output and proposed CLI management/schema migrations.


## Execution packet for this owner

Repository configuration and amendments execution plan (archived; see historical context) links concrete source slices, prerequisites, acceptance and scoped design inputs. The initiative coordination packet owns the cross-packet graph; no parallel lifecycle/status owner is introduced here.

## Historical context (archived)

- [Repository configuration and amendments execution plan](../../../_archive/product/contracts/configuration/execution/repository-configuration/repository-configuration.execution-plan.md)
