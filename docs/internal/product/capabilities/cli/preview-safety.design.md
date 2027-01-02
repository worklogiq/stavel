# Read-only intent at the CLI boundary

<!-- mdcomposer:meta
title: "Read-only intent at the CLI boundary"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: "2026-12-31"
-->

**Approved for implementation on 2027-01-02 as a focused 0.5.1 candidate.** The
[local TASK](../../../tasks/task-prevent-mutations-under-expl-68fe5cc14fd76f1c9a15557f4462bdfb.recon.md)
owns the request. The CLI owns flag interpretation under the [adapter contract](cli.design.md#adapter-and-services).
Individual services retain validation, authority, recovery and writing. Only CLI argument handling changes.
The [implementation plan and acceptance matrix](preview-safety.execution-plan.md) define the
checks required before proposing a release.

## Evidence and impact

The [inventory](preview-inventory.recon.md) traces dispatch to effects. In a separate probe on
`8829d54`, transpile the actual TypeScript argument parser, hooks and repository adapters with
esbuild. Parse one flag at a time, provide inert readers, record the final arguments instead of
running the service. This confirmed the independent report for all seven canonical paths.
The [guard trials](initialization/guard-preview.verification.md) and
[application, recovery and export trials](migration/preview-safety.verification.md)
supply the stronger evidence from valid disposable targets. Keep control results separate from
refusals caused by unavailable input. The defect can write an entire repository, restore over
planned outputs, change Git configuration and hooks, advance a journal or populate a skill tree
while returning success.

| Operation, including accepted dispatch aliases | Current preview | Current dry run | Proposed behavior |
| --- | --- | --- | --- |
| hooks resume, hooks rollback | Passes false and executes | Preflights | Use existing read-only recovery preflight for either spelling |
| apply, migrate apply | Passes false and applies | Preflights | Use existing plan preflight for either spelling |
| export-skill, migrate export-skill | Passes false and exports | Preflights with valid source | Use existing export preflight for either spelling |
| migrate resume, migrate rollback, bare resume and rollback | Executes recovery | Executes recovery | Reject either flag, including both, before any recovery call |

There are ten reachable route spellings in this table.
The independent report identified seven routes and nine combinations. The additional three routes
contribute **five** combinations, so the total is **fourteen**. Positional apply does not require
an apply flag. A valid receipt or approval is never permission to ignore read-only intent.

## Decision and alternatives

Protect intent immediately after parsing and before extracting a target, asking a question,
reading an approval or dispatching a command. No command with an explicit read-only flag may
reach the requested effect. Preserve operation-specific result shapes and supported validation.
Do not reinterpret a service's write-then-restore as preflight.

1. In `src/cli/arguments.cli.ts` use a small explicit allowlist of reviewed command and
   subcommand combinations for the two flags. Include currently accepted read-only query
   forms. Recognize the raw spelling and the effective repository verb using the same
   normalization as `repository.cli.ts`. Treat unrecognized subcommands independently,
   never inherit permission from a family wildcard. Keep existing narrower adapter refusals.
   An unclassified new verb with a read-only flag must refuse before dispatch.
2. Keep plain plan display, real preflight and unsupported requests distinct. Share one
   local predicate for the existing dry-only services in the table above. Forward true when
   either flag is present. Keep the original flags intact for conflicts. On migration recovery
   neither service has a read-only path. Return an actionable refusal before journal inspection,
   locks, prompts or approval selection. Never add a simulated recovery or silently retry.
3. In `src/cli/stavel.cli.ts` enforce this before early parsed dispatches too. Retain exact version,
   rules and help behavior. The `docs` delegate has its own grammar and transport. Verify it
   separately, including `-n`, output plans and literal argument values. Do not rewrite Markdown
   arguments as Stavel flags or change delegated bytes.
4. Preserve existing service boundaries. No SDK signature, schema, journal, lock, permission,
   default policy or tracking change. Keep broad eligibility separate from command-specific
   validation. Bind table entries to parser and real adapter tests so adding a verb cannot silently
   enroll it. Resolve nested dispatch using the same predicates as the adapter. For example,
   distinguish tracking draft preparation from issue export preparation selected by an
   operation ID or apply flag. Reject unsupported combinations before scope selection even
   when the workspace is ambiguous. Include the update alias.

Rejecting unsupported preview everywhere would also protect the six routes with useful existing
preflights, but would needlessly remove their already safe mixed-flag path. A global substitution
would change managed skills, capture, doctor, configuration and packet semantics. A second command
framework, a universal writer interceptor and a read-only simulation of journal recovery add no
necessary safety. The interceptor belongs in tests only.

### Conflicts, prompts and output

- Keep explicit `--apply --preview` refusals, including both argument orders. Keep documented
  `--apply --dry-run` preflights. With both read-only flags on supported paths retain the existing
  command's precedence or refusal. For the dry-only services choose preflight. For migration
  recovery reject even with `--approve`, `--apply`, JSON or a valid journal. Preserve no-flag
  execution and existing required-input and provenance failures.
- No confirmation prompt may convert preview to application. Preserve input gathering only where
  documented for guided preview. Reject unsupported combinations before prompting. JSON and
  noninteractive runs must never wait for stdin. Values containing flag text are data.
- For unsupported recovery return 1 with the operation and offending flag and explain that this
  recovery has no read-only mode. Direct users to inspect state and retain the journal. Never
  suggest automatically removing the flag. In ordinary text use stderr and leave stdout empty.
  For JSON use a stable refusal object on stderr with code, command, flags and message, preserving
  empty stdout on failure and existing success shapes. Scope any new formatting to these new
  refusals. Preserve established exit 2 for unresolved guided input and existing delegated exits.
- The [published contract](../../../../public/framework-cli.contract.md) separately documents
  explicit philosophy acquisition. It can fetch and write a source cache before a target preview.
  Do not silently reinterpret this as a pure read. Refuse explicit preview combined
  with acquisition before contacting Git, as dry-run already does. Keep standalone acquisition
  and offline preview of an acquired source. The maintainer explicitly selected this conflict on 2027-01-02.
  Test target and cache separately. Ordinary local reporting and private transport spools must never
  become durable target, cache or provider effects.

## Release scope

Publish no changes from this design. A focused 0.5.1 is warranted because prior commands can
silently perform exactly the operation a user meant to inspect. The correction must ship in
the CLI and exported runtime together. Keep versioning, release, managed refresh and repository
adoption separate. Older installations remain exposed. On published 0.5.0 use documented dry runs only
for application, hook recovery and export, never for migration recovery.

Preserve these independent follow-ups for subsequent engagements covering dependent questions and stale
layout follow-ups, untriggered subject retrieval, mixed-audience navigation, ordinary artifact
review versus protected proof, local readiness versus protected execution and release-decision
acknowledgment and deferral authority. The last item is a reported authority concern, not a
verified preview defect. Do not change release consent, governance or existing safeguards here.
