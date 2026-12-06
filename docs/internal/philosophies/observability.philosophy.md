# Observability

<!-- mdcomposer:meta
title: "Observability"
kind: "philosophy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-06"
acceptance: "user:2026-11-25:framework-v02-implementation; user:2026-12-06:resolve-architecture-and-continue"
-->

Applies to background work, diagnostics, costs, and operational or learning progress.

- Record what happened, to which artifact or task, under which version, and with what outcome. Correlate across processes when the system requires it.
- Distinguish attempted, executed, completed, verified, skipped, refused, and failed. A growing queue or fact count alone is not progress toward a useful result.
- Represent absent measurements as absent. Do not fabricate a score, success, empty result, or loss value after a measurement fails.
- Capture errors near their cause with sufficient context and appropriate privacy. If a batch continues after failures, report both failures and completed items accurately.
- Expose the state needed to diagnose persistence, retrieval, generation, and promotion separately in AI systems.
- Use bounded, documented telemetry and retention. Introducing tracing or metrics should not force an external vendor or leak sensitive payloads.

Verification: induce a representative failure and trace it to an actionable diagnostic. Confirm progress reports can be tied to actual artifacts and checks, not only counters.

## Request correlation and structured diagnostics

For distributed request/response services, carry a correlation identity on every request and return it to the caller. Generate a missing identity at the authoritative entrypoint using the project's chosen identifier format; never derive it from tenant, user or other sensitive data. Propagate active trace context when a span exists and flow correlation/scope context through the selected asynchronous execution mechanism. Public unauthenticated requests still need correlation but must not acquire protected credentials or tenant headers. Absence of a trace must not fabricate one.

Use the shared structured logger instead of parallel ad-hoc console loggers. Boundary events include timestamp, level, message, request/operation, outcome and duration, with correlation identity and applicable trace/span/actor/scope identifiers. Preserve useful diagnostic error stacks in protected diagnostics while exposing normalized codes and safe messages at public boundaries. Redact credentials and sensitive payloads; hash a sensitive fragment only when retaining that diagnostic identity is justified. Name spans after meaningful operations and retain their parent/child relationships when tracing is enabled.

Inject tracing, exporting, sampling and filtering configuration, make local/offline behavior explicit, and keep sampling rules visible. Collect enough signal to diagnose the actual operation, then tune noise without hiding failures. Logging or metrics hooks do not authorize an external exporter.

## Failure artifacts and bounded buffers

End-to-end harnesses should capture the applicable trace, screenshot/video, console and structured debug events on failure, using the selected tools. Verbose success-run capture may be opt-in. Debug buffers must have explicit size limits, guard host-specific APIs, and persist only inside the run's permitted artifact directory. Keep retention and privacy rules applicable to those artifacts; useful evidence must not become an unbounded payload or an unauthorized external upload. Verify a real failing flow produces actionable artifacts, rather than asserting merely that capture is configured.
