# Dependent questions in scoped configuration edits

<!-- mdcomposer:meta
title: "Dependent questions in scoped configuration edits"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

**Product handoff and first-party qualification, 31 December.** The configuration and inspection
services own one shared decision model for [planning](planning.design.md), the terminal adapter
and guided workflows. The maintainer approved the
[augmented taxonomy](../../../../dev/first-party-adoption.execution-plan.md#decision-authority-and-taxonomy-correction)
as repository intent. The scoped editor cannot yet persist it. Keep the entire live decision update
deferred. This proposal grants no runtime change, policy selection or fallback to another answer.

## Reproduction and impact

Use Node 20.19.6 on Windows, the published 0.5.0 CLI and an independent temporary Git root
containing the 1,265 tracked inputs of the adoption branch based on `8829d54`, including local
working bytes. Keep the answers file outside that root. Use the
[design matrix](../../../../dev/first-party-adoption.design.md#proposed-answers) with the accepted
augmented amendment, colocated parent and no layout. Supply fixture-only alignment. For the first
preview omit the customization. Then supply its seven kinds and typed naming exactly as approved.

~~~text
stavel config explain --target ROOT
stavel config status --target ROOT
stavel questions --target ROOT --answers FILE
stavel config edit --target ROOT --answers FILE --decisions-v2 --preview
~~~

- The parent-only preview returned 2 for `documentation.taxonomy.customization` alone. Before
  and projected policy matched. With the complete pair, checkout, installed npm and installed
  Codex skill readers each reported default@3, schema 1, 11 decisions, 35 kinds and 16 effective
  ownership roots. All three previews exited 1 with
  `Unknown or invalid scoped answer: documentation.taxonomy.customization`.
- **Separate discovery defect.** With the complete pair, `questions` exited 0, resolved the
  customization and `verification.testPlacement=colocated`, yet still returned
  `verification.testLayout` as required and unresolved. Its own condition requires `custom`.
  The parent-only edit preview did not request layout. Explicitly supplying an inactive layout
  in that preview refused as contradictory. A developer following both commands cannot obtain
  a consistent checklist.
- An invalid kind containing uppercase and a space failed taxonomy validation in discovery.
  The editor instead failed at the unknown child. Switching to mapped while retaining the
  customization still failed at the unknown child in the editor. Discovery requested ownership
  and layout without flagging the extraneous child. Distinguish an unsupported definition from
  a recognized but inactive answer.
- All copied input bytes survived both sets of probes. The before and after SHA-256 was
  `f48ab2e958025515f3eb690f1a84691f2091d5cf5cfd0a145aec3d6c1e408553`.
  Compute this over UTF-8 compact JSON pairs of sorted Windows-relative filenames and lowercase
  SHA-256 of raw bytes, excluding Git internals and the operational `.stavel` directory.
  Include `.stavel-config`. Working bytes can differ from a fresh checkout.

## Why the readers disagree

1. `config/decisions.catalog.json` nests the customization under the parent option.
   `src/configuration/configuration-definitions.service.ts` registers top-level questions.
   `src/inspection/question-evaluation.service.ts` evaluates supplied values and synthesizes
   missing details through `requireConfiguration`. A generated prompt alone has no durable
   catalog identity. `src/configuration/context-decisions.service.ts` can append missing
   rows after initial selection.
2. `src/configuration/config-edit.service.ts` requires both a prospective question row and a
   registered definition while iterating each supplied answer. The prospective assessment has
   not yet incorporated the entire incoming answer set. A registration-only patch can still
   omit a child or validate it against an old parent.
3. `src/inspection/questions.service.ts` evaluates supplied answers but merges unresolved
   and unknown IDs from the prior assessment back into the result unless that exact ID was
   supplied and resolved. A newly inactive obligation has no submitted value, so it reappears.
   Do not make callers submit inactive answers to suppress it.

## Proposed product change

**One evaluated candidate.** Give each dependent input a single registered definition with
stable ID, positive version, type, validator, owning stage, answer location, persistence owner
and explicit parent predicate. Derive the grouped prompts from the same records. Support
existing nested catalog declarations by normalizing them once. Reject ambiguity, duplicate IDs,
unknown parents, cycles, incompatible overrides and invalid defaults. Keep local extensions and
checks-only scope selection intact. Include applicable dependencies when selecting a check.
Do not surface every catalog question to every adopter.

Resolve the current baseline, explicit topics, selected scope, accepted evidence and the entire
proposed input before computing applicability in dependency order. Preserve input provenance.
Missing or invalid parent means unresolved dependency, never implicit choice. Active required
children need valid answers or supported current owner evidence. Reject new inactive child input
with a reason naming the parent. Retain prior historical answers without applying them to another
branch. A parent switch must expose stale or conflicting evidence before reuse. Apply the same
logic to discovery, context, headless editing, conversational prompts and reread. Never restore
an inactive row from a previous assessment.

**Keep storage responsibility explicit.** The augmentation object belongs with its decision
parent. Validate it with the existing taxonomy service, including additive lists, path safety and
allowed keys. Persist both answers atomically with schema 2. Retain the repository taxonomy topic
as policy authority. Compare the proposed statement with effective settings. If a new kind or
naming change would be needed, report the difference and require its separate owner operation.
Do not silently expand policy while recording intent or treat this description as a fresh install.

The same dynamic evaluation pattern also covers the following inputs. These are audit targets,
not claims of identical failure on every route.

| Trigger | Follow-up and expected ownership |
| --- | --- |
| Mapped taxonomy | `configuration.documentation.roots` and `ownership`. Validate canonical mappings through the relocation or adoption owner |
| Mapped legacy lifecycle | `configuration.documentation.states` and `lifecycleMappings`. Require accepted state mappings and preserve history |
| Custom tooling | `configuration.rules`. Reuse selected modules and explicit disablements when supported |
| Markdown and JS/TS | Rule settings for API client usage, API error codes, frontend copy and error surfaces. Validate roots, module or disabled reason per rule |
| Custom test placement | Already registered `verification.testLayout` is the control case. Require it only on custom and preserve existing testing policy |

Keep values owned by configuration topics in their canonical locations. Present an actionable
owner route where scoped editing intentionally refuses mapping or relocation. Never turn a
missing operation into a generic write permission.

**Freshness and recovery.** Preserve the question version and semantic digest, including
the dependency, answer shape and validator revision. Keep display-only wording separate from
meaning while binding the exact catalog bytes into the preview identity. Reassess affected
children on parent or evidence changes. Verify source revision, selected heading, authority,
scope and target inventory before application. Changing any reviewed input requires a fresh
preview. Reject postimage drift before recovery. Use the existing journal, writer lock and
checked resume or rollback for the complete operation.

## Independent controls for schema compatibility

These exercises used a synthetic configuration from the `review.owner` setup in
`src/configuration/config-edit.service.test.ts`. They did not use Stavel's taxonomy, assert
an adoption answer or authorize a grant. The fixture retained an old schema 1 record containing
unknown metadata, a checks-only question and a Markdown evidence reference. Supply the single
choice for scope `api` with explicit fixture alignment. Use the installed editor's preview and
`--apply --approve DIGEST` with identical scope, inputs and schema flag.

- Missing alignment returned 2. Missing schema selection, stale source and changed question
  version after preview each refused. The checked application changed just the decisions file.
  All three 0.5.0 readers recovered identical records and all three previews returned zero
  effects. Changing the evidence made status incomplete.
- A second checked edit from team to maintainer preserved the original record. An attempt to
  roll back the earlier journal first refused to overwrite the later edit. Rollback in reverse
  order restored the intermediate and initial snapshots exactly.
- Use the installed API's `applyConfigurationEdit` failure injection at zero operations for the
  single-file control. Recovery while its writer was alive refused. After exit, CLI
  `migrate resume --target ROOT --journal PATH` completed schema 2. CLI `migrate rollback`
  restored schema 1. For a separate repository-scope control include a tooling topic and a
  colocated test selection to obtain two writes. Interrupt after one operation. Schema 2 was
  visible before recovery. Rollback after writer exit restored all five input files.
  The four-file control restored digest
  `889159837a4b208b546eb7749ee0f086573f3e3a8c2cc688d6185ba5c39caf35` and the five-file
  control restored `7e3cf7abda0de97e8ee88d4ddbdbb37edff8210fce7fe1dc96ca8cc1f5b6041d`.
- The cached [0.4.0 archive](../../../../../public/release-0-4-0.overview.md) matched the
  published SHA-256. Its reader refused the copied repository's existing philosophy fields.
  With just the fixture decisions topic it read schema 1 and refused schema 2 as unsupported.
  Its help offers no scoped edit operation. An older reader cannot be assumed compatible.
  Require an explicit compatibility decision if it is still required.

## Acceptance before release

Add service tests beside the named owners and compare CLI, API and portable skill results.
Exercise parent-first and child-first ordering, missing and malformed children, unknown and
inactive parents, branch switches, exact and stale evidence, configuration-only routes and the
other follow-ups above. Include the colocated-parent regression across discovery and preview.
Require no writes on refusal and no manufactured applicability.

On the full independent copy require a reviewed single-file preview, preservation of the original
11 records, ten non-taxonomy answers and both taxonomy records. Check all 23 decisions by identity,
scope, evidence and content. Keep the pin, 35 kinds, 16 roots, naming, metadata, permissions,
work and effective policy unchanged. Apply only in isolation, reread from disk, require a no-op
replay, change a separate supported answer and repeat the preservation checks. Interrupt and
recover on both sides of the decision write. Confirm rollback against exact preimages, including
when a conflicting postimage must first be reconciled. Repeat using the published replacement
before seeking live authority. Until then, the complete customized-repository write and its
round trip remain unqualified.
