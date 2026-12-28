# Document integrity and navigation

<!-- mdcomposer:meta
title: "Document integrity and navigation"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
-->

Proposed extension of [Markdown integration](markdown.design.md) under the
[engineering foundation](../../../contracts/framework/engineering-foundation.design.md).
Preserve existing proof-bound designs. This document owns the process boundary, document
editing contract and generated navigation. [Pack composition](../philosophies/concept-resolution.design.md)
owns source selection. The proposal requires no dependency switch merely to inspect a project.

## The process boundary

At the audited revision src/cli/stavel.cli.ts starts the packaged tool with spawnSync,
buffers both streams, forwards partial results and then reports an error. A broad index
preview exceeds the buffer. A larger fixed buffer postpones failure and still risks a
partial JSON document. A valid result can itself describe a failed validation.

The current adapter also considers a helper under the working directory. Resolve only
a verified helper in the selected distribution. A missing sibling and an executable
lookalike in an untrusted checkout must produce reinstall guidance without launching it.

For the human terminal stream each channel independently with backpressure. Preserve UTF-8
byte boundaries, order within each channel, cancellation and child exit status. For structured
output spool stdout privately outside the work inventory with exclusive creation, bounded
storage and a declared configurable ceiling (proposed default 64 MiB). Drain stderr concurrently
to a separate bounded diagnostic channel with an explicit truncation marker. Do not buffer
unbounded strings in a helper or treat stderr as JSON. Validate the complete JSON before
forwarding it unchanged even on a child validation exit. No banners, extra wrapper object
or second error document. Direct library callers may consume an equivalent bounded stream.

On launch failure, cancellation, timeout, quota, malformed output or a broken consumer,
stop the child, close descriptors and report the cause and known child status separately.
A wrapper failure exits 1 with one structured diagnostic if stdout is still writable and
untouched. Never append a diagnostic to a partial stream. A disconnected recipient must
discard incomplete output. Clean up only owned temporary files on all exits. Read-only
commands leave no project state. A failed preview is never eligible for application.

Exercise installed and source commands with valid JSON above 3 MiB, concurrent noisy stderr,
multibyte characters split at a chunk, child validation failure, interrupted reads, denied
spooling, quota exhaustion and invalid arguments. Compare exact successful bytes and
nonzero validation payloads with direct packaged execution. Verify memory limits, process
exit and cleanup independently. Never pipe untrusted paths into a shell.

## One semantic decision per document

| Responsibility | Current discrepancy | Proposed boundary |
| --- | --- | --- |
| Repository | Local status prose, custom fields and scripts can disagree with global defaults. | Own meaning, approved aliases, field extensions, routes, transition policy and decision authority. |
| Stavel | Planning generates metadata, artifact and packet rendering write fields and tracking edits comment metadata. The metadata rule skips templates and fixed names. | Resolve one semantic record with field provenance, ambiguity and proposed changes. All writers consume it, including archive and association changes. |
| mdcomposer | Bundled parse and composition features do not guarantee lossless edits of every legacy representation. | Own syntax-aware parsing, managed editing, serialization, include/embed expansion and link rebasing. Require the supported operation or retain a read-only finding. Do not build a competing parser. |

The legacy planner demands acceptance records for active and accepted conversion while
the normal rule checks accepted. Audience inference can depend on a literal docs/public
prefix even when a project uses another root. Share one resolved model for inspection,
conversion, rendering and validation. Apply it to comment metadata and supported front
matter. Treat legacy Status blocks through an explicitly selected, versioned mapping.
If an existing local tool supplies the only faithful read, require a reviewed adapter or
manual review before migration. An unsupported writer blocks that edit alone.

| Fact | Decision rule |
| --- | --- |
| title, kind | Preserve declared values and aliases. Allow filename-derived kind only with an explicit unambiguous mapping. A req suffix can denote requirements. Never infer coverage from a suffix. |
| state, acceptance | Map status using the source profile version. Active describes operation. Require attributable acceptance for accepted claims and for active only if selected policy requires it. Preserve prior wording and decisions. Missing authority stays unresolved even on an accepted header. |
| audience, owner | Apply declared audience and owner bindings, explicit mapped roots and constraints. Refuse incompatible declarations or ambiguous public exposure. Folder names alone do not grant publication. |
| updated | Use an explicit mapped revision date or confirmed change date. Never substitute filesystem time or silently date historical content today. |
| tags, index controls | Preserve local vocabulary, grouping, ordering, display label, intentional exclusion and reason. Distinguish suppressing navigation from suppressing validation. |

Show compliance against effective local fields separately from a proposed six-field
comparison (title, kind, state, audience, owner, updated). A five-field policy can
remain valid while one field needs mapping for exchange. Missing, ambiguous, conflicting
and unsupported facts have different corrections. If a legacy Status line and header
conflict, retain both and ask the owner. Never guess from checkboxes, a generated marker,
a recent commit or a copied example. Archived location carries no completion implication.

Retain original bytes and unknown keys, comments, quoting, unrelated whitespace, BOM,
line endings and final newline. Compare parsed meaning and untouched byte ranges in
round-trip fixtures before replacing any local writer. Resolve each included source
before composition. An embedded document's metadata cannot silently change the host's
authority. Reject cycles, unbounded expansion, duplicate blocks, duplicate keys and
untrusted markup masquerading as controls. If a required edit cannot preserve the source,
stop and show why. A reviewed conversion must bind every affected document, local tool
version, decision and incoming reference. Revalidate after a journaled application.
Frozen proof needs [evidence continuity](../work-management/evidence-continuity.design.md).
Semantic migration proposals require their source and a visible warning when AI-authored.

## Audience-safe navigation

The broad preview at a2a1348 and 3de7a68 produced 107 public-to-internal link findings
and three unresolved template destinations across 88 paths. Restricting the selected
input directory or relabeling pages cannot correct the generated edges. Keep broad
application blocked until the actual projected graph validates.

1. Resolve every source's audience, retained owner, index policy, output route and
   contributing imports. Separate templates, internal reading material and curated public
   output before generating navigation. Unknown audience cannot enter public output.
2. For each output audience build a separate allowed graph. Select Home and nearest
   permitted ancestor within that graph. An internal index cannot become a public Up
   link. When no safe parent exists, omit the optional edge with an explanation or fail
   a required route. Never expose private filenames, titles, tags or anchors in public
   indexes. Validate included text and indirect links after composition.
3. Generate navigation through mdcomposer against these projections. Validate required
   parent discovery in both directions, preserve explicit exclusions and compare declared
   owners with discoverable nodes. Group duplicate labels by actual section. Disambiguate
   different targets using owner and role. Repeated labels across independent sections
   can be intentional. A marker in a fence or imported example proves nothing.
4. Inventory template sources and invocation routes separately. Reconcile the currently
   unlisted accessibility-plan, documentation-plan, help-documentation and public-documentation
   sources with their actual catalog, package and skill consumers.
   Keep non-artifact templates discoverable by their own routes. Bind existing diagram
   suffixes and inline alternatives to one role. Render supported samples in isolation
   with real mapped destinations, then require all placeholders resolved, valid links
   and correct audience. Raw template variables are not broken published URLs. Unknown
   variables or unrendered templates in output refuse. Never disable link validation
   globally to admit template sources.
5. Validate every final edge against the projected files before any checked apply.
   A selector for internal documents cannot bypass public validation of affected
   navigation. Compare actual written bytes and re-preview for zero changes. Verify
   repeatability after relocation, a changed custom public root, intentional exclusion,
   a nested include of internal content, a renamed shared heading and concurrent edits.

This separates a safe scoped preview from evidence that the complete product can regenerate.
A clean lint or identical failing previews do not establish safe publication.
