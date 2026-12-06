# Architecture and contracts

<!-- mdcomposer:meta
title: "Architecture and contracts"
kind: "philosophy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-11-25"
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

Applies when responsibilities, interfaces, dependency direction, or required algorithms change.

- Name the owner of each concept and authoritative decision. Keep domain rules separable from transport and infrastructure where that makes them independently testable.
- Put external IO behind explicit boundaries; inject configuration rather than embedding machine paths or reading unrelated process state deep in domain logic.
- Public APIs, events, errors, commands, and lifecycle states are contracts. Keep producers, clients, documentation, and compatibility expectations aligned.
- Validate trust-sensitive rules at the authoritative boundary; a UI check cannot enforce a server-side decision. Choose the boundary appropriate to local, distributed, or embedded software.
- Record meaningful alternatives and why one was accepted. Do not impose a framework, provider, layered architecture, or plugin system without a project need.
- If the mechanism is itself the research or product goal, specify its data flow and invariants. Equivalent-looking output from another mechanism is not automatic conformance.
- Treat a copied working directory as source isolation, not an OS security sandbox. Name the actual execution boundary.

## Domain, runtime and adapter boundaries

For systems selecting a domain core, keep its models, shared schemas, normalization, semantic constants and compatibility helpers free of IO, framework transports and environment reads. A pure core must be independently runnable against representative fixtures. Runtime ports describe context and execution contracts; adapters implement effects. Do not introduce a core package merely for naming symmetry, but preserve these boundaries when they are part of the accepted architecture.

Adapters accept explicit configuration and domain-shaped inputs/outputs. Keep transport/UI types out of reusable persistence/provider adapters. Normalize infrastructure failures into owned domain codes before returning to clients or transport. Document writes, network calls, retry/idempotency guarantees and partial failure. Inject configuration at composition time; deep environment reads and hardcoded emulator/provider endpoints conceal dependencies.

## Service, transport and client contracts

For backend APIs, edge handlers parse and validate, authenticate/authorize, call domain/service operations, map normalized errors and respond. They do not own a second copy of business policy. Revalidate access, money, lifecycle and persistence invariants at the authoritative service boundary even when a client mirrors them for usability. Tenant or workspace context has one explicit authority selected by the project; never infer authorization from arbitrary UI state.

Maintain canonical schemas and API specifications together with implementation changes. Typed/generated clients consume those contracts; do not hand-roll divergent DTOs or access protected persistence directly from UI code when the architecture requires service access. Error envelopes expose stable shared codes, safe messages and appropriate details without raw SDK payloads or stacks. Breaking changes require an explicit compatibility/migration strategy.

Use one shared client transport for authentication, serialization, error normalization and selected correlation/trace propagation. Domain clients remain thin typed functions with injected endpoints/credentials; caching and retries stay at their selected owner. Public unauthenticated calls must not accidentally inherit protected credentials or tenant headers. Test payloads, normalized failures and required header behavior at the actual transport boundary.

Adding a third-party SDK, webhook, hosted script, telemetry exporter or other external integration requires authorization for its provider and purpose in accepted design or explicit user instruction. A generic need for an adapter is insufficient. Resolve data sharing, failure behavior, security, cost and local operation before dependent implementation. Approved integrations remain isolated and testable with fakes; do not hide unauthorized calls behind a feature flag.

Verification: trace a representative request or datum through its owners and side effects. Test schemas/normalizers, adapter effects/failures and transport/client contracts independently, plus any defining mechanism. Account for contract updates, logs/metrics, rollout/exposure and legacy impact in relevant slices. Assess breaking changes and migration before promotion. These principles do not universally select Express, React, Zod, cloud services, ULIDs or any package layout.
