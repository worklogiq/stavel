# Documentation taxonomy

<!-- mdcomposer:meta
title: "Documentation taxonomy"
kind: "policy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-09"
acceptance: "user:2026-12-09:philosophy-driven-governance-and-ecosystem-cutover"
-->

## Default document homes

The default profile uses docs/internal for engineering documents and docs/public for curated user documentation. Architecture contains system architecture and cross-cutting direction; product contains capabilities, concepts and shared contracts; infrastructure owns deployment/runtime infrastructure; tooling owns build, packaging and contributor tools. Philosophies contain canonical engineering policy; decisions contain accepted local decisions; dev and process contain project-specific development and workflow documentation. Templates are split into design and execution, with the configured archive preserving history. A product-root overview explains purpose, audience, scope and outcomes; index.md owns navigation. Platform/modules/edge and deeper groupings remain optional mapped vocabulary. Taxonomy navigation does not manufacture capabilities or speculative service directories.

Each concept has one canonical product, requirements, design and contract owner. Execution plans, slices and recon live beside their owner while active. A closed execution packet moves as a unit into the configured archive mirror, normally docs/internal/_archive/<owner-relative path>/execution/<packet-id>. Preserve existing historical buckets and mapped archive conventions when adopted. Current docs route to current authority; history links appear under an explicit Historical context (archived) heading.

Captured ideas have a first-class shared home at docs/internal/ideas by default. Configure its repository-relative path with documentation.ownershipRoots.ideas. The selected work backend owns discovery and authority: legacy capability status files retain their accepted role; Markdown-native captures own identity and transfer delivery authority to a linked plan when selected. The shared directory is not another independently maintained backlog. An explicit workflow.ideas.directory preserves the existing owner-relative convention, and existing records move only through an explicitly selected migration. Designs and execution records retain their normal owner homes. Architecture, infrastructure, concepts and tooling can own initiatives without a capability ancestor in the Markdown-native backend.

## Naming and roles

The public default uses plain filenames with semantic kind metadata. [Typed filenames](naming-conventions.policy.md), identifier.file-type.md, remain a configurable convention selected by this source repository. The public taxonomy includes foundational workflow kinds; extended application kinds and historical forms belong to explicit repository or hosted profile selections. Split at the first dot; the complete remaining type can contain dots, as in integration.contract or high-level.design. The selected versioned profile is the machine-readable registry. Preserve the complete source-role list separately from document types. Existing pinned registries and filename conventions remain authoritative until explicit migration.

Design templates describe intended behavior and verification boundaries. Execution templates describe delivery work. Each template states its output filename and contains draft placeholders; generating a template never accepts it.

Core customizable templates cover product specification, requirements, design, decision, test plan, execution plan, execution slices, macro execution and execution prompt. Specialized responsibilities remain available offline in the complete distribution and can be adopted on demand. Their semantic role does not require inventing a new filename type: use the selected artifact definition's supported kind and identifier suffix. Preserve repository-owned customization during ordinary skill refresh and repeat initialization.

## Metadata and lifecycle

Canonical Markdown documents use a mdcomposer:meta HTML comment containing title, kind, state, audience, owner and updated. Accepted documents also identify an acceptance record. Required host files retain their prescribed format. Generated blocks may be updated by tools; hand-authored policy and document content remain canonical source.

States are draft, accepted, active, complete and deprecated. An accepted design may be unimplemented. Execution status uses a separate field such as planned, in-progress, blocked, partial or complete; it does not replace document state. Supersession is a relationship recorded with the replacement and rationale. Archived records retain complete or deprecated state and their historical evidence; archive location does not manufacture completion.

Audience is public or internal; missing audience defaults to internal. Public documents may link only to public documents and appropriate host-required public entrypoints. This OSS framework's reusable engineering documents are curated public assets even when authored under docs/internal. An adopter's local profile and private operational details default to internal.

## Adoption and enforcement

Existing repositories can map accepted conventions instead of replacing them. Gather applicable [decisions and alignment](../dev/agent-questions.guide.md) before generating files. Framework adoption never reclassifies an old approval or current observation as accepted policy. Required documents, valid links and headings, naming, metadata, audiences and archive relationships are mechanical checks; correctness and acceptance still require evidence and review.
