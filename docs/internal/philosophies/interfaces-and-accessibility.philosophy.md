# Interfaces and accessibility

<!-- mdcomposer:meta
title: "Interfaces and accessibility"
kind: "philosophy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-06"
acceptance: "user:2026-11-25:framework-v02-implementation; user:2026-12-06:resolve-architecture-and-continue"
-->

Applies to human-facing UI, command lines, documentation, and consumer-facing SDKs.

- Define the audience, task, states, and recovery paths. Reuse established components and interaction patterns when their semantics fit.
- Keep interaction orchestration and presentation distinct from authoritative domain decisions. Clients may mirror validation for usability; they must not be the only enforcement point for protected operations.
- For visual interfaces, cover keyboard use, focus, semantics, labels, zoom, contrast, non-color cues, and motion as applicable. Record the project's chosen accessibility target rather than assuming this document certifies conformance.
- For CLIs and SDKs, make defaults, side effects, errors, cancellation, and machine-readable outputs explicit. Avoid success-shaped defaults after failure.
- Show understandable errors with useful recovery steps. Keep secrets, raw traces, and provider payloads in appropriate diagnostics, not normal user messages.
- Use stable test targets suited to the interface. Do not impose one selector strategy across all applications; verify user-observable behavior and accessibility.
- Keep public help aligned with actual behavior and the supported setup. Explain unavailable or experimental functionality honestly.

## Frontend composition when applicable

Keep view-state orchestration separate from presentation: containers/hooks own data wiring, mutations, local interaction and derived view models; presentational components render inputs and accessible states. Feature entrypoints expose a small deliberate API so pages, drawers and other hosts do not reach into private internals. Co-locate loading, empty and error views rather than inflating a controller. Search existing local/shared components before adding a parallel primitive; do not retain unused speculative components.

Product rules, authorization, pricing, billing, tenant scope and authoritative workflow transitions belong at the backend/domain boundary. UI validation improves usability and renders authoritative decisions; it does not replace server-side enforcement. Share canonical client/domain contracts rather than convenience `any` types or re-created response shapes.

In internationalized interfaces, co-locate message definitions with their owning surface and expose the selected feature bundle for registration. Use stable owned message identifiers, interpolation/pluralization and locale-aware formatting. Avoid concatenated translated fragments, inline user-facing strings and message-prop plumbing that obscures ownership. A selected design system owns theme, semantic status and interaction tokens; do not confuse structural nesting depth with arbitrary card colors or status. Framework-specific styling and registration details belong to the local profile.

For changed interactions, cover keyboard operation, visible focus, semantic roles/labels, screen-reader announcements where needed, zoom/reflow, contrast, non-color cues and reduced motion. Use stable selectors/constants when the project selects test IDs, without making those IDs part of application business logic. Shared component tests and end-user flows have different responsibilities; include the actual loading/error/retry paths and test meaningful behavior rather than component existence.

## Safe error presentation and feedback

Normalize known backend/domain error codes into specific product-safe copy and useful recovery guidance; unknown failures use a safe generic fallback. Never render raw exception messages, provider payloads, configuration names or stacks as user-facing error text. Reuse shared error presentation and normalization rather than building a different error language in each application. A materially different presentation belongs in an intentional shared pattern with the same safe normalization boundary.

Persistent page, panel or form failure state uses an in-layout notice near the affected work. Discrete action failures, background events and success feedback use the selected notification system where the user can perceive them. Both can coexist when they serve different purposes; not every error should disappear as a transient notification, and not every notification is an error. Support codes and correlation references belong behind an accessible details disclosure on ordinary product surfaces; a diagnostics surface can intentionally expose technical details. Keep error copy owned and internationalized with its surface. Clear stale context-scoped feedback when the active tenant, workspace or equivalent context changes.

## Accessibility in design and completion

A new surface or interaction pattern needs proportionate design or execution-plan guidance for roles/regions, keyboard paths, focus on open/close/error, and any deliberate deviation from standard interaction patterns. Prefer native semantic controls before custom ARIA widgets; custom roles must implement their documented keyboard behavior. Every pointer/touch action needs a keyboard path. Labels, non-color error cues and accessible announcements are part of the interaction, including loading and validation states.

Accessibility stays in scope during refactoring and shared-component extraction. Product/design owns the intended interactions and accessible copy; implementation and review verify those behaviors. Include basic keyboard, focus, zoom and screen-reader sanity checks as applicable, plus automated behavior/accessibility checks at the relevant boundary. A passing automation scan alone does not prove complete conformance to the project's selected target.

Verification: exercise representative happy, empty, loading, failure, retry, and cancellation paths. Include accessibility checks when a changed human interaction requires them. No UI framework, state library, styling engine, tenant model or selector package is imposed on nonapplicable projects.
