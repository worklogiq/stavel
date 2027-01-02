# First-party adoption execution plan

<!-- mdcomposer:meta
title: "First-party adoption execution plan"
kind: execution-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Accepted inputs and outcome

**For independent PLAN review. No execution authority.** On 31 December the maintainer approved
the [adoption design](first-party-adoption.design.md) for planning with the amendments below.
Selected DESIGN SHA-256 `d62adbb059f3b3f28713ff7d72340740b5d7ddc4d00c53e2128e4396473e1625`.
The maintainer reported independent confirmation of the narrow resolver result. No protected verdict,
PR approval, TASK exception or delivery activation is claimed. Substantial design review is recommended
locally. This engagement has no selected delivery manifest, native story or new tracking obligation.
Do not reuse the closed implementation TASK or its packet approvals.

Starting point is merged release tree `8829d54` plus the selected local DESIGN and contributor link.
Keep the [constitution](../process/development-constitution.policy.md), [profile](project-profile.overview.md),
[governing intent](../philosophies/stavel-governing.philosophy.md), accepted local subjects and
[verification rules](../philosophies/verification.philosophy.md) in force. The outcome is a repository
whose maintainers and agents can find the same decisions, explain their mechanisms and verify them
without rebuilding settled history. One authoritative passage and a tested route to it beat duplicate
documents. A successful command alone cannot demonstrate understanding.

Published 0.5.0 PLAN context before new pages reported complete inspection, effective governing intent,
warning mode and 33 findings. It suggested CLI accessibility first. This is an inventory lead, not
a dependency ordering. Only CLI and testing appeared as automatic subjects. Configuration status still
showed ten unresolved answers and one unknown follow-up. The user has now supplied decisions, while
the repository records remain unchanged.

### Decision authority and taxonomy correction

Use the [matrix](first-party-adoption.design.md#proposed-answers) verbatim for name, intent,
repository-maintainer, adopt, public-and-internal, lifecycle default, data ownership, verification
commands, custom tooling and the colocated parent. Omit custom layout. The 31 December instruction
settles the matrix's confirmation requests. Keep default@3, all 35 kinds, typed naming, states,
historical metadata, all owners, all effective roots and all overrides. Adopt describes retention only.
Leave workflow enforcement, legacy ask selection, guards, work backend, disabled checks and release
offers unchanged. Never apply a fresh init or baseline upgrade to record these answers.

**Amend the taxonomy recommendation.** The earlier preview proves that `default` can leave policy
unchanged during this edit. The catalog asks *which taxonomy* the repository keeps. A durable default
answer alone would incorrectly describe a customized taxonomy. The pin defines 28 kinds and plain
naming. The topic supplies 35 kinds and typed naming. Its 13 explicit ownership roots combine with
inherited concepts, infrastructure and tooling for 16 effective roots. Comparing only topic bytes
would miss inherited behavior.

Propose `documentation.taxonomy=augmented` with the following minimal additive description over
the existing effective configuration. Retain the complete taxonomy topic as the authority for exact
list membership, order, metadata and owners. Do not use this fragment to reconstruct a fresh project.

~~~json
{
  "documentation.taxonomy.customization": {
    "kinds": [
      "accessibility-plan", "architecture-diagram", "backend-design", "example",
      "help-documentation", "interface-design", "ui-design"
    ],
    "naming": { "shape": "typed" }
  }
}
~~~

**Published editor limitation.** With only the augmented answer, both `questions --target . --answers FILE`
and `config edit --answers FILE --decisions-v2 --preview` required the customization follow-up.
Adding the follow-up with just the seven kinds refused as an unknown or invalid scoped answer
(exit 1). The catalog nests it under followUps. The question evaluator synthesizes the obligation,
while `src/configuration/config-edit.service.ts` requires a registered question definition for
each answer. The augmentation service supports additive lists, but this writer cannot record the pair.
Mapped implies explicit canonical remapping and is inaccurate here. The preview also requires a
complete answer set, so do not silently write the other ten records alone.

**Decision for review.** Endorse the augmented description or return this point to DESIGN. Keep the
accepted answers here until a supported writer can persist and reread the truthful pair. Separate
configuration product work should support validated dependent answers in the scoped editor and
their digests, reject inactive or malformed children and demonstrate unchanged effective policy
after replay. No bypass via a hand edit, invented question, baseline reset or broad migration.
A new writer must pass the same tests below. This blocks only the final decision write.

## Slices

All slices are proposed. Start only after independent PLAN review and subsequent EXECUTE STRICT
authorization. The common base above is sufficient for A, B, C, D and E investigations. Each should
end at a verified, reversible boundary even if no product correction ships.

| Order | Owner and endpoint | Dependency |
| --- | --- | --- |
| 1 | A · Configuration owner qualifies compatibility in disposable roots | Start alongside B and the read-only portions of C, D and E |
| 1 | B · Repository maintainer reconciles current profile and product privacy | Precedes final provenance and guidance trials |
| 2 | C · Guided workflows qualifies actual agent use | B for final guidance. Independent of schema changes |
| 2 | D · CLI, skill and feature owners reconcile role coverage | Review passages alongside C. Serialize any shared topic edits |
| 2 | E · Documentation owners correct supported routes | Coordinate shared index edits with D. No dependency on new routing support |
| 3 | A final write if eligible, then F · Distribution owner verifies integrated results | Refresh all preimages after B–E. F also runs with A explicitly deferred |
| 4 | G · Independent reviewer verifies outcomes and remaining limits | Review each completed endpoint and the combined tree |

### A. Decisions and schema compatibility

Use [configuration guidance](../../public/configuration.guide.md) and the existing
[configuration design](../product/contracts/configuration/repository-configuration.design.md).
Schema 2 is conditionally accepted only after these checks. Start with the actual schema 1 topic,
11 existing decisions and source history. Record byte hashes and canonical resolved values from
`config explain`, `config status`, `questions`, context and work list. Use an independent temporary
Git root with the same visible inventory, line endings and configuration. Never nest it under the
source repository. Keep all synthetic alignment and recovery authority inside the trial.

1. Exercise the checkout, installed npm and exported skill readers and their supported writers against
   schema 1 and a schema 2 fixture. Compare the oldest required writer separately. The observed 0.4.0
   skill already refuses current philosophies. Isolate that pre-existing refusal with a minimal
   compatible control. Do not claim backward compatibility from a refusal. Block any required client
   that loses metadata or needs an unapproved upgrade.
2. Use the earlier 22-record preview as a comparison fixture only. On the truthful candidate expect
   11 preserved plus ten non-taxonomy answers and the taxonomy pair if recorded separately. Verify
   identity, scope, status, value, source, reference history, question version and digest individually.
   Confirm the conditional layout disappears and the accepted testing.placement record survives.
   Compare effective configuration recursively and compare exact baseline and all untouched topic bytes.
3. Require missing alignment, missing schema opt-in, malformed customization, inactive layout,
   changed evidence, stale approval and conflicting edits to refuse without writes. Use the actual
   preview digest for a checked fixture apply. Reopen from disk, preview again and prove no semantic
   drift. Exercise a second supported edit and reread through every required reader. Recheck the
   35 kinds, 16 effective roots, ownership declarations, controls, work state and historical digests.
4. Interrupt a fixture around the decision write. Verify journal-bound resume and, in a separate
   run, `migrate rollback` before intervening edits. Compare restored bytes and resolver output with
   the original. A changed postimage must refuse recovery without clobbering independent changes.
   Do not substitute a fresh init for recovery.
5. Only after all conditions and writer support hold, use fresh attributable answers and real alignment
   on the final repository revision. Review the exact scoped preview with the maintainer. Allow only
   `.stavel-config/decisions.config.json`. Apply through the checked editor under subsequent authority.
   Stop on any additional effect. Repeat the readback and preserve the journal for reversal.

### B. Profile, authority and product privacy

Reconcile the live [profile](project-profile.overview.md) with the
[0.5.0 release](../../public/release-0-5-0.overview.md), installed identity and effective local
`stavel.intent`. Explain the [scoped approval](../product/capabilities/skill/guided-workflows/consolidated-foundation.decision.md)
and this engagement separately. Retain the December 9 publication as history. Keep the governing
draft, signed-off sources, archived manifests, original approvals and stored evidence byte-identical.
For example the consolidated approval names a prior profile revision starting `b951b135` retained
in the evidence store. The live profile starts `47916641`. Verify both independently before editing.

**Stavel-specific rule selected by the maintainer.** Stavel must never collect or transmit
publisher-directed usage analytics, session replay, behavioral telemetry or automatic diagnostic
uploads. This includes local capture for later publisher reporting. Local operational evidence,
user-controlled diagnostics, recovery journals and explicitly authorized external operations remain
supported. A provider operation authorizes only its intended payload. Keep this rule in Stavel's
repository-specific profile and review guidance. Preserve neutral portable observability guidance and
the freedom of adopting products to use legitimate first-party analytics.

Inspect entrypoints, bundled dependencies, logs, persisted outputs and transport calls. In isolated
fixtures observe startup, success, failure, cancellation, recovery and export with instrumented
transports and denied network access. Require no analytics collection, queuing or attempted upload.
Check permitted local evidence is useful and redacted. Use a fake authorized provider to verify only
the requested payload and destination. No live sends. Treat any violation as separate blocking
product remediation. Test a neutral adopter fixture for absence of inherited publisher policy.

Before editing, inventory all source-backed references and compare their expected revisions. A
Markdown heading reference still pins the entire file through `passage`. Finish live edits before
generating fresh decision previews. Recheck every reference, governing resolution and question evidence
afterward. Use only separately authorized checked rebinding for a current decision. Never refresh a
historical hash to make it pass. If an immutable dependency requires the live bytes, preserve them
and propose an adjacent current clarification. Restore only matching authored postimages on reversal.

### C. Guidance that reaches the implementer

Run the [DESIGN and REVIEW qualification matrix](first-party-guidance.test-plan.md) at repository and
task scope. Test both an ordinary developer and fresh agent sessions using actual entry instructions.
Record which passage changed a design choice and which defect a reviewer caught. Require a negative
control for irrelevant guidance and failure on stale sources. Prefer existing explicit owner routes
when automatic resolution is incomplete. Revert only the new local routing instructions if trials
regress. Do not enable every subject, install packs or depend on private WorkLogiq revisions.

### D. Coverage before declarations

Apply the [21-claim assessment](first-party-roles.execution-plan.md). Review candidate sections first,
then fill only genuine gaps. Compare inspection and context per owner before and after each proposed
declaration. Use supported schema and permitted roots. Preserve owner IDs and maturity. Verify failure
on broken, ambiguous or unsupported locators. A draft can explain a design without establishing approval.
Revert changed bindings before removing new passages. Preserve prior documents and unrelated edits.
Where a supported declaration cannot express the evidence, retain the specific gap for product review.

### E. Repository navigation within 0.5.0

Recount from the execution input. The DESIGN tree had 711 findings and these planning pages change
that inventory. Compare rule, path, message and edge destination rather than a numeric target.
Review authored changes in a disposable copy first.

- Qualify Home to the public framework index and Up to the nearest public parent for philosophies,
  process, prompts, templates and its design, execution and profiles indexes. Link process directly
  from framework home. List default conventions, extension and handoff in process.
- Keep the prior-release section on the public landing page for 0.2 and 0.3. Distinguish the two
  guided-workflows corrective plans by PR review and TASK completion. Check current approval dependencies
  before editing any live page. Preserve historical objects and skip blocked edits with a reason.
- Use `navigation --target . --json`, `check --navigation` and the direct index dry run separately.
  Require targeted diagnostics to disappear without new invalid edges in any shipped tree.
  No broad apply on a blocked graph. Restore only touched authored regions against known postimages.

Keep source paths, public framework home and contributor home distinct. Do not create empty parents,
reclassify content or suppress findings. Defer mixed ancestry and sealed entrypoint projections to
the [separate product DESIGN](../product/capabilities/cli/markdown/mixed-audience-navigation.design.md).
Its implementation requires independent approval.

### F. Distribution isolation

Compare source, a locally packed and isolated installed npm artifact, and a clean offline skill export
against catalog deliveries by path and bytes. Use `npm run pack:check`, installed help and version,
exported launcher, rendered templates and audience link traversal. Compare commands on the same
repository separately from reading each bundle's own content. Source supports both audiences.
npm ships the public landing page. The portable skill uses its framework index and portable guide
routes and omits the public landing page. Never demand an absent private route from either bundle.
Require no local profile, governance selection, operational evidence, planning records or private pack
dependency in consumer outputs. Do not publish or refresh personal installations. Discard only owned
fixture resources and restore any reviewed source changes if isolation fails.

## Cross-cutting changes

Use one integration owner for overlapping configuration, profile and navigation edits. Refresh stale
snapshots after each integration. Preserve protected main, local hook selection, work registries,
legacy packet states and downstream repositories. No new service, runtime dependency, deployment,
external tracking operation or policy promotion. Any future AI-assisted semantic repair needs a
visible warning and source before changes. Keep command output in ignored, run-specific storage.
Record durable failures and reproduction steps with the affected owner.

## Closure and handoff

### G. Independent REVIEW

A reviewer independent of implementation should reproduce each slice from a clean base, inspect
actual deltas, compare hashes and exercise the developer and agent journeys. Run `npm test`,
`npm run check`, `git diff --check`, focused refusal and recovery cases and the distribution checks.
Report skipped cases and remaining diagnostics separately. Compare the work registry, capability
statuses, archive and evidence hashes, guard state and effective configuration to the starting set.
Require a reason and owner for each residual finding. Reopen only the affected slice on failure.
A deferred schema write or unresolved role must remain explicit in the adoption verdict. Do not mark
prior work complete again, archive evidence or assert a protected review result from a local check.

**Before broader rollout**, qualify a truthful scoped taxonomy round trip for customized repositories,
reliable scoped guidance or a proven explicit retrieval path, and safe mixed-audience navigation across
actual delivery formats. Require attributable role coverage and distinguish unbound from absent evidence
in operator guidance. Better labels and version hints can ship independently. A clean 711-finding
inventory is not a prerequisite for these independent improvements. No blanket adoption recommendation
until the affected use cases pass.

**Next action** is independent PLAN review, including the taxonomy amendment, guidance trials,
role dispositions and separate product handoff. Stop here pending subsequent authorization.
