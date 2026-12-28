# Retiring native story output

<!-- mdcomposer:meta
title: "Retiring native story output"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
-->

Part of the [engineering foundation](../../../contracts/framework/engineering-foundation.design.md).
The maintainer selected retirement of all native story generation and maintenance, including
optional supplementary artifacts. This design specifies the compatibility boundary. It does
not change the installed policy. External stories, tickets, epics, issues and supplied Markdown
remain valid inputs regardless of filename. There is no replacement coordination document.

## How the current paths interact

At a2a1348 the [constitution](../../../../process/development-constitution.policy.md),
[lifecycle](../../../../process/development-lifecycle.policy.md) and
[story guide](../../../../dev/story-workflow.guide.md) explicitly permit outputs in PLAN.
The distinction between external input and local generation survived the lean adoption change
at 16786c5. The result is independent of work registration. An agent can follow that guidance,
update a supplementary document and still leave a structurally valid TASK at capture state.

| Boundary in 0.4.0 | Observed behavior and required change |
| --- | --- |
| Host and workflow | SKILL.md, mode index, PLAN and VIBE describe outputs. Remove generation, questions and maintenance from guidance, onboarding, configuration examples, CLI contract and starter routing. Keep supplied inputs in EXPLORE, DESIGN, PLAN and STRICT. Preserve historical release accounts. Review the constitution and policy amendment explicitly. |
| Discovery | Human help, structured help, contextual configuration and selected template information expose story behavior. Replace the text boundary in src/cli/help.cli.ts that searches for “Stories can enter” before removing it. Verify surrounding mode descriptions and structured clients. |
| Policy | StoryConfig is publicly exported. Schema, configuration mapper and decisions catalog accept generation and template. Current defaults use ask-when-relevant, this checkout selects ask. Remove both new questions and defaults. Keep a deprecated read representation with provenance and diagnostics for old inputs. |
| Templates | config/artifacts.catalog.json and profile definitions include artifact.story, sections and question requiredFor lists. Reconcile these together with naming, amendments, starter mappings, template indexes, portable assets, package files and exported bundles. Preserve unrelated title and owner questions. |
| Direct rendering | artifacts list and artifacts plan use catalog and preview services. Template selection honors a repository override, remapped seeds and distribution fallback. Story-specific substitutions include STORY_ID. Eliminate new selection and rendering at the shared API boundary even for old profiles, custom paths and direct callers. |
| Delivery | packet plan prompts for ask or relevant substantial work, falls back to ask without policy, and lets explicit stories override even never. Enabled output renders a document per slice using the selected template or supplied storyContent. It repeats endpoint, checks and objective and links the slice. Disable both inputs for new generation. Remove the optional render branch and its role exception. |
| Adoption and checking | Repository document planning remaps template paths. Initialization readiness and checking inspect the configured template. Retire new seed delivery, restoration and template requirements together. Keep historical path safety, link checks, taxonomy readability and local edits. A missing retired template cannot block unrelated capture. |
| Records and providers | A story file alone has no native lifecycle. A work item may carry a story pointer and a packet may own files. The existing issue draft and reference APIs do not require a story writer. Retain external source types and tracker relationships through the [association contract](../work-management/tracker-interoperability.design.md). |

A read-only characterization uses an isolated fixture with one synthetic design,
one slice and the packaged story template. The installed 0.4.0 packet preview with ask
returned input-required (exit 2). With never it omitted the story. With always it proposed
one.story.md. The installed skill runtime proposed that same output under never when
given stories=true. No preview wrote a story. The direct artifact test in
src/artifact/artifact.service.test.ts separately exercises a custom template under never.
Changing the policy default alone would therefore leave two authoring paths.

Treat story matches by meaning. Distinguish executable producers, consumer references,
illustrations and frozen evidence. Do not replace the substring in history, generated guard
bundles or archived source proofs. Regenerate derived distribution outputs from their owners
only in an authorized release process. Audit active links in requirements, design and execution
templates, questions, bootstrap instructions and local cross-references. Preserve the useful
external input language. Four tracked story files exist at this baseline, including the
separate #13 dependency story. None is authorized for conversion by this DESIGN.

## Compatibility contract

- New profiles omit story output policy, template and artifact choices. No CLI, library,
  agent or generic authoring path should offer native story creation under another name.
  Accept a supplied external story as context or an explicit import to a selected native
  classification. Never infer its classification from issue type alone.
- For ask, ask-when-relevant and never, read the former selection and explain retirement
  without prompting for output. Preserve always as an explicit unsatisfied expectation.
  Refuse the affected new packet until its owner acknowledges the change through reviewed
  policy amendment. Refuse explicit generation, supplied output content or retired role
  requests with a stable diagnostic, exit 1 and no writes. Accept explicit false as a
  compatibility no-op. Do not reinterpret always as permission for external mutation.
- Keep old configuration snapshots, effective scope provenance, template paths, custom
  section changes, locks and historical decisions readable. Deprecate typed input and help
  fields before a versioned removal. Separate legacy reading from current authoring so
  historical files can validate while new work cannot request a retired role. Do not
  silently discard overrides or edit a pinned baseline in place.
- Resolve retired IDs and source paths in documentation.selectedTemplates, manifest
  repository_templates ownership and versioned omit/replace amendments against their
  historical definitions before removing live catalog entries. The catalog asset planner
  rejects unknown selections and missing prior seeds. Configuration resolution rejects
  absent amendment targets. Keep a read-only compatibility mapping with base versions
  and original amendment intent so unrelated operations still work. Diagnose missing
  historical bytes separately. Never reseed or authorize the retired renderer. Test
  repeat adoption with selected, missing and locally edited seeds and amended sections.
  Legacy root configuration needs explicit directory migration before --upgrade-baseline
  under the [configuration contract](../../../../dev/configuration.contract.md).
- Preserve manifest.stories as an empty array in new packets under the current schema.
  Old manifests require the array, unique owned paths and readable files. Packet reads
  bind actual bytes as inputs. Preserve separately pinned design and historical evidence
  hashes. Archive reference rebasing and the unique linked-slice outcome rule still matter
  for old packets. Support checked preservation and relocation of old members without
  editing their substantive content or inferring that retiring a story completed work.
  Do not detach an open packet member with a standalone archive command.
- Version the generation boundary. Reject unsupported saved creation previews at generic
  apply as well as planning, including old unclassified effects whose origin cannot be
  established safely. Distinguish pending journal recovery from a new request. Preserve
  compatible resume or rollback of the exact interrupted operation and re-inspect before
  new work. A new CLI cannot restrain a stale installed skill or writer. Expose version
  mismatch and require compatible writers for the affected operations. Package upgrade,
  managed skill refresh, host reload and repository migration have independent evidence.

## Preserving existing consumers

**Warning** — The case mapping below involves nondeterministic AI judgment based on the
maintainer's 2026-12-25 DESIGN corrections and mdcomposer 07e4d33. It is an example for
review, without authority to migrate any repository. Apply the
[provenance rules](../../../../dev/change-provenance.guide.md) to any future proposal.

1. Inspect configured roots, archives, manifests, source proofs, historical aliases, work
   fields, prose links and references in both directions. Detect typed and plain names,
   mapped paths, custom templates and generated provenance. Separate external inputs from
   local outputs. A filename or equal title cannot establish origin or identity.
2. Match stable work, request and qualified external IDs. Present unmatched and conflicting
   candidates for review. Keep external-only context external when sufficient. Where native
   capture is expressly chosen, use the supported command once, with reviewed classification,
   source and original identifiers as aliases. Preserve distinct work sharing one issue.
3. Compare literal capture, current acceptance amendments, story-only criteria, rationale,
   decisions, evidence, procedures and open commitments. Route each unique fact to its
   [canonical owner](../../../contracts/framework/engineering-foundation.design.md).
   Reference existing content. Resolve discrepancies with the owner. Do not promote prose
   to approved requirements, backdate decisions or replace the immutable capture.
4. Preview exact source and destination bytes, links, IDs, authority changes, exclusions,
   evidence locations and recovery before applying. Require a source and visible warning
   for semantic choices. Protect authored originals by default in place as historical
   context. A separately approved archive or redirect must preserve recoverable originals,
   incoming links, Git lineage and pinned proof locations. No automatic deletion.
5. Bind configuration, memberships, path safety, inventories and absent destinations.
   Refuse ambiguity, incomplete checkout, changed bytes, unsafe links and concurrent
   edits. Use checked migration plans and existing journal recovery where supported.
   A semantic split across several owners needs explicit reviewed operations. Existing
   work migrate is not a general document converter. If a safe operation is unavailable,
   retain the source and report the gap. Never bypass a refusal through direct record edits.
6. Verify original identifiers, literal text, all criteria and dispositions, history,
   surviving aliases, external links, proof readability and reverse discovery. Validate
   both backends, installed and local behavior, and a repeat with no new work or content.
   Reconcile the native next action before any completion claim.

### Resolve shared and indirect sources

Treat each incoming edge independently. A status field in one legacy schema can be relative
to the capability status file, a Markdown link relative to its containing file and a recorded
repository locator relative to the repository root. Record representation, schema, base and
resolved target before grouping by identity. When the base is unknown, report candidates
without choosing the first existing file. Reject escapes, ambiguous anchors, stale aliases
and case collisions. Preserve the raw value in history. One shared target with two incoming
records needs a disposition for each reference before either can be removed.

Classify actual content. A locally recognized req alias may own real requirements. Retain
those requirements with their authority even if linked through a story field. A duplicate
summary can point to the TASK after review. A unique decision needs its own provenance.
An indirectly linked issue must enter [association discovery](../work-management/tracker-interoperability.design.md#context-without-hidden-effects)
before any missing-ticket proposal. Keep external and legacy reading available indefinitely.
Do not remove IDEA, TASK or DEFECT issue draft support in a text-based purge of story terms.

### mdcomposer qualification case

At 07e4d33 the work table in
`docs/internal/dev/tasks/task-qualify-mdcomposer-for-a-public-npm-release-2096e9ac6bfa.recon.md`
still said planned, planning and not-started. Both it and
`docs/internal/dev/mdcomposer-public-release-qualification.story.md` referenced
[the same issue](https://github.com/worklogiq/mdcomposer/issues/2). The portable documentation
execution plan referenced the supplementary file. Local preparation and an integrated runtime
fix had occurred. The original capture listed three criteria. The work history added a fourth
for separately authorized publication and registry verification. Restoring only the capture
would lose scope.

| Destination | Preserve or establish |
| --- | --- |
| Existing TASK | Keep the complete ID, original request, attribution, all four criteria, amendments, prior story locator and qualification evidence by revision. Record outstanding acceptance and next action. |
| Product design | Explain composition and distribution boundaries, public entrypoints, module and declaration compatibility, portable skill dependencies, provenance and consumer guarantees. Link existing architecture and decisions. |
| Developer release guide | Extract reusable candidate selection, artifact inventory, attribution, independent ESM and CommonJS runtime and TypeScript checks, CLI and relocated skill checks, permissions, publishing precautions and registry comparison. |
| Existing execution plan and evidence | Keep sequence and actual qualification results with their owners. Replace the live story dependency with links to the TASK, design and guide. Preserve superseded candidate evidence without certifying a changed archive. |
| Existing association | Resolve the numeric ID through the qualified URL and project. Retain both source locations for one tracking edge. No new ticket, comment, state change or authorization. |

With verified local qualification and a publication gate, a coherent work projection is
blocked, verification, implementation complete, with explicit permission and registry
checks outstanding. A changed candidate requires fresh affected checks. Closing would
require the fourth criterion or an authorized scope amendment preserving its disposition.
A separately inspected proposal removes the supplementary file and
retains the four criteria and a qualification result. A proposal cannot establish that
main adopted it, that the archive was published or that #13 changed its pin. Re-read it and preserve
those contributions, including a cleared live story field. Check residual body links,
history and proof references separately. This example makes no claim of publication or
authority to retire another consumer's dependency.

## Dependencies and verification

Safe historical reading, evidence retention and resolved document ownership precede
disabling generation. Coordinate catalog, policy, help, prompts, validation and distribution
cutover so one current entrypoint cannot recreate what another retired. Compatibility
diagnostics and checked lifecycle operations precede optional consumer convergence.
Layout changes and philosophy pack enhancements can proceed independently. This order
expresses design dependencies without selecting execution slices.

Use packet-planning policy tests as a characterization baseline. Cover all former choices,
omitted and explicit overrides, storyContent, direct artifacts, custom sections, relocated
starters, invalid paths, old saved previews, mixed installations and interrupted operations.
Extend configuration, artifact, guided, initialization, checking, human and JSON help,
packet reading, archive proof, Markdown work and package tests. Exercise installed CLI and
agent behavior with a supplied external epic, a legacy packet, unrelated same-title work,
a sole authored story and the amended qualification fixture. Assert no new story output,
no hidden remote calls, no loss of criteria or bindings and no false closure. A clean
structural check alone cannot establish any of those semantic outcomes.
