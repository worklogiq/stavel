# Data and persistence

<!-- mdcomposer:meta
title: "Data and persistence"
kind: "philosophy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-06"
acceptance: "user:2026-11-25:framework-v02-implementation; user:2026-12-06:resolve-architecture-and-continue"
-->

Applies to stored state, schemas, indexes, caches, history, checkpoints, and migrations.

- Give each durable fact or record an authoritative owner. Distinguish source state from a projection, cache, export, snapshot, or training artifact.
- Define missing, unreadable, stale, and invalid data separately. Corruption must not silently become a successful empty initialization.
- State concurrency, atomicity, retry, idempotency, durability, and recovery expectations appropriate to the data. Do not claim them from a filename or temporary-write pattern alone.
- Version schemas and artifacts when past behavior must remain reproducible. Record migration and rollback consequences; avoid changing persistence shape as a casual implementation detail.
- Enforce access scope at the storage/service boundary where applicable. Do not rely on display filters or assumed current-user state to isolate data.
- Bound expensive reads and growth according to measured needs and explicit budgets. Report truncation, dropped records, unavailable measurements, and retention behavior.
- Define what a seed or export includes: code, knowledge, configuration, secrets, model weights, and local state are different artifacts. A code export does not establish preserved learned capability.

Verification: exercise write/read/restart or restore, malformed state, concurrent writers where relevant, and representative migrations. For learning systems, test persistence, retrieval, prompt inclusion, and model use as separate checkpoints.

## Relational ownership and isolation when applicable

For relational systems, model ownership, primary/foreign keys, uniqueness, indexes and transaction boundaries explicitly. Tenant-owned operational tables carry an explicit tenant key; queries enforce that tenant predicate at the repository/service boundary. Include location or equivalent operational scope where meaningful. UI filtering, assumed current-user scope and optional row-level security do not replace explicit query isolation. Indexes reflect observed access patterns, ordinarily leading with tenant and then relevant location/date/status fields. Avoid unbounded scans of tenant-owned operational state.

Module/product source records stay with their meaningful owner rather than moving into a shared schema merely because another service reads them. Generic workflow records may reference or snapshot the minimum module inputs needed for reproduction; they must not absorb the module's business source of truth. Public read models are explicitly sanitized projections. Use structured payload columns intentionally for bounded flexible data; fields governing permissions, tenant filtering, core queries or relational integrity need deliberate schema/query support rather than being hidden in unbounded blobs.

Keep current business state separate from append-heavy history, audit and event records. Historical definitions have versions or immutable snapshots, and execution references the version it actually used rather than today's mutable definition. Append-heavy records retain useful tenant/location/time fields so retention, partitioning and targeted history queries remain possible. Reconstructible caches, summaries and replicas do not become independent authorities for decisions requiring current source state.

## Database operation and evolution when applicable

Keep transactions short and connection pools bounded, especially when application instances scale independently. Set appropriate query/connection time budgets and preserve capacity for the selected pooling/proxy strategy. Normal transactional user flows must not perform unbounded historical recalculation; use targeted current-state reads and justified aggregation/reporting paths as scale requires. Avoid request and query waterfalls before adding distributed infrastructure.

Schema changes account for deployed readers/writers, constraint validation, backfill, local development and rollback. Local historical seeds are idempotent, schema-validated fixtures isolated from production bootstrap/migrations; they create valid owner records before derived reporting facts. Use the same canonical schema/semantic values across mapping, services and clients rather than duplicating shapes in each layer.

In a shared multi-tenant service, keep ordinary onboarding at the application-record/configuration level. Preserve a tenant-aware connection/routing boundary and placement metadata when future regional or dedicated data placement is a credible requirement, while allowing one primary database today. Do not introduce sharding, cross-tenant transactional dependencies, tenant-specific infrastructure or a warehouse merely because they might later be useful. Dedicated data resources do not by themselves create customer-specific product forks or release lifecycles. Keep operational cost/usage visibility aligned with observability and privacy requirements.
