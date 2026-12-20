# Workflow template selection and packet validation

<!-- mdcomposer:meta
title: "Workflow template selection and packet validation"
kind: recon
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-19
-->

The [December 9 task](../../../../tasks/task-configure-author-and-validate-workflow-templates-83eccf9aa92f.recon.md) calls for a design review. Its request identity is preserved with a public summary. This proposal defines questions and examples for that review. It adds no configuration keys, commands or modes.

## Starting point

The [configuration contract](../../../contracts/configuration/repository-configuration.design.md) governs repository selections. Existing artifact declarations describe expected work products. The [story workflow](../../../../dev/story-workflow.guide.md#repository-owned-template) already lets an adopter select a story template and decide when stories are useful. The [delivery workflow](../../skill/guided-workflows/delivery-workflows.design.md) assigns design, planning and review responsibilities.

A team can still be unsure which documents a specific change needs. Selecting a story path alone does not establish a phase-wide template catalog, an authoring interface or a validator for a complete design packet.

## Proposed decisions to test

- **Identity and applicability.** Resolve a stable template ID, workflow phase, source path, human-readable intent, applicable change types and required or recommended status. Explain each selection. Start with small defaults. Let a maintainer see why an output is absent, optional or mandatory.
- **Authority.** Preserve explicit instructions, repository decisions, local edits and current story policy. Determine how a phase template relates to an artifact declaration. Compare precedence rules for repository overrides, distributed defaults and explicitly selected external inputs. Refuse ambiguous identities or conflicting requirements with the relevant source locations.
- **Authoring.** Design a versioned CLI surface for listing, inspecting, adding and updating templates. The proposed TEMPLATE mode should use the same operations. Preview changed paths and validate references before writing. Exercise repeat application, incompatible versions, concurrent edits and recovery from a partial update.
- **Distribution.** Decide whether templates travel with the repository, the installed framework or a separately versioned source. Test portable relative references, offline use, version pinning, provenance and review of upstream changes. Never let template text grant execution authority.
- **Packet validation.** DESIGN should display resolved instructions before drafting. A candidate validation result should identify the phase, rule, expected output, location and correction. Missing or malformed required artifacts should fail. Recommendations should remain visible without failing a complete packet. Distinguish an invalid selection from an incomplete packet.

## Acceptance examples for design review

| Change | Expected selection | Review exercise |
| --- | --- | --- |
| UI interaction | Applicable interaction and accessibility material | Remove one required output. Check the diagnostic, restore it and verify the reviewer can follow the interaction. |
| Backend contract | API behavior, permission checks and failure handling | Remove a recommendation. Confirm it is advisory. Avoid requesting an unrelated screen design. |
| UI and backend | Both relevant sets with one owner per shared contract | Introduce conflicting IDs. Show the conflict before any write, then resolve and revalidate. |
| Story planning | Existing generation policy and configured story source | Exercise a supplied story, a locally edited template and a repository that declines generation. Preserve each choice. |

Run each example through human CLI and agent entry points once the contract is accepted. Compare effective selections and diagnostics. Mechanical checks can examine paths, metadata and declared sections. A reviewer must judge clarity, missing decisions and whether examples actually support the work. Use meaningful headings, short paragraphs, whitespace and lists. Reject a packet filled with empty boilerplate even if its shape passes.

Before implementation, settle the schema version, precedence, compatibility and migration policy, CLI failure semantics and the evidence needed for agent parity. Any accepted implementation needs adjacent tests for the resolver, safe edits and validator, plus a packaged consumer exercise.
