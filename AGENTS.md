# Stavel contributor instructions

Read the [framework index](docs/internal/index.md), [constitution](docs/internal/process/development-constitution.policy.md), and [local profile](docs/internal/dev/project-profile.overview.md). Read only philosophies and owning documents relevant to the task.

This repository develops the reusable framework and optional tools. It does not govern another repository until adopted there. The user's explicit task and existing authorization determine scope. Preserve accepted behavior and required mechanisms; report material ambiguity while making routine reversible implementation choices within the contract.

For what is in progress, read the [work registry](docs/internal/work-index.json), then its referenced capability status files and relevant owning records. The registry contains pointers only; capability files own work state, lifecycle phase and next action. Cross-check actual evidence when reporting. Use node dist/stavel.cli.cjs work list for supported source-backed queries; cross-check reported evidence. At startup resolve the committed .stavel-config entrypoint before applying defaults. AI-assisted nondeterministic migrations/repairs require an explicit warning and source; conventional commits are the overridable default.

Use [MenuLogiq-derived documentation defaults](docs/internal/process/documentation-taxonomy.policy.md) and [typed filenames](docs/internal/process/naming-conventions.policy.md). Required host filenames are explicit exceptions. Keep documentation and source naming separate. Apply the [Q&A and alignment workflow](docs/internal/dev/agent-questions.guide.md) before generating files in an adopting target; existing explicit user choices count as answers.

When design or implementation changes product responsibilities, follow [capability ownership](docs/internal/philosophies/capability-ownership.philosophy.md): inspect actual surfaces and create/link meaningful feature owners within existing authorization, asking only material ownership questions. For CLI/service changes read the [CLI philosophy](docs/internal/philosophies/cli-tools.philosophy.md), [local architecture](docs/internal/product/capabilities/cli/cli.design.md) and [service test obligations](docs/internal/product/capabilities/cli/service-verification.test-plan.md).

Tests follow the local [colocation philosophy](docs/internal/philosophies/stavel-testing.philosophy.md): place focused *.test.ts beside its source owner; API integration tests belong beside src/index.ts and package checks beside package.json. Keep production builds free of tests and preserve actual coverage when moving them.

For changes run npm test and npm run check, with focused checks appropriate to the affected behavior. Verify actual command behavior, help, preservation, dry-runs and refusal paths. Structural validation does not prove application semantics or agent behavior. Historical Python commands remain evidence for the archived predecessor, not the current tool interface.

Keep application-specific choices in profiles and owner docs. Follow the [extension process](docs/internal/process/framework-extension.policy.md), update [origins](docs/internal/dev/framework-origins.overview.md) when extraction scope changes, and keep skill exports sourced from the explicit portable asset catalog. Use subagents for independent implementation/review slices when authorized, with clear ownership and final integration verification.

Do not commit or push to main, merge, deploy or publish without authorization. Local instructions do not create permissions beyond the user's actual task.

Use a task branch for subsequent changes. A general instruction to commit/push is not explicit authorization to write main. Respect selected Git guards; never bypass a refusal with --no-verify, alternate hooks configuration or another Git invocation.

An explicit user instruction may select Stavel's scoped guard controls under the [guard-controls decision](docs/internal/product/capabilities/cli/initialization/git-guard-controls.decision.md). General commit/push authorization is insufficient. Use the requested scope, report the exception and restore temporary choices when requested; never disable guards merely to complete an agent task.

## Verification handoff

[Verification policy](docs/internal/philosophies/verification.philosophy.md)

Report checks, results and limits to the maintainer. Keep reproducible procedures and durable findings with their owners. Preserve required acceptance records, curated assets and governed evidence. Routine completion reports and raw captures stay out of Git. Use ignored runner outputs or a unique run under root `.verification/`. Clean up only resources created by that run on success. Never follow links or junctions or sweep shared storage. Identify safely retained failure diagnostics and requested evidence in the handoff.
