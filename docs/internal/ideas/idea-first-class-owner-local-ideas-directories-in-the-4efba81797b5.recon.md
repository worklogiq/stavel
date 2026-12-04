# First-class owner-local ideas directories in the documentation taxonomy

<!-- mdcomposer:meta
title: "First-class owner-local ideas directories in the documentation taxonomy: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-02
-->



## Original idea

<pre>IDEA: we already have an idead register right? do you think it makes sense to have a like "brainstorm" or "ideas" directory where we keep each file&gt;? and we keep that in our documentation taxonomy as part of a first class directory in our design docs? (and for that matter, ouir consumer's design docs</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:56:00.874Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: There is already one recon file per idea under the selected owner's ideas/ directory. workflow.ideas.directory and statusFiles are configurable. The taxonomy does not explicitly describe that first-class owner-local home.

Evidence: [Capture location policy](../../../src/idea/idea.service.ts); [Documentation taxonomy](../process/documentation-taxonomy.policy.md); [Accepted capture design](../product/capabilities/skill/guided-workflows/idea-capture.design.md).

Proposed: Document ideas/ as a first-class owner-local design/discovery home for Stavel and adopters, with configurable naming such as brainstorm. Retain the pointer-only global registry plus capability status as the single current-state register; directory navigation must not become another backlog.

Next: Draft the small taxonomy/adopter/template amendment, link ideas to later design/task owners, and preserve existing paths/identities unless a separately aligned migration selects moves.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.

## Selected direction

On 2026-12-02 the owner selected a root-level internal directory for this repository and new adopters. The [shared-home decision](../decisions/shared-ideas-home.decision.md) supersedes the owner-local recommendation above while preserving this original idea and its identity. The selected home is docs/internal/ideas; capability status files remain the lifecycle owners. Existing explicit locations remain configurable, and record relocation requires a selected migration.


## December 2 scope addition: taxonomy customization during adoption

The owner requested: "during setup/adoption, we should be giving the adopters the ability to modify/augment the document taxonomy are we already doing that?" After reviewing the current support and gaps, the owner instructed: "ok document that within the idea". Source: user:2026-12-02:adoption-taxonomy-customization.

This expands the existing taxonomy idea. The shared ideas-home implementation described above is complete in source; the broader adopter-facing customization flow below has not been implemented. Preserve the original capture identity and completed delivery history when carrying this follow-up forward.

### Current support and gap

The [configuration contract](../dev/configuration.contract.md) and [resolver](../../../src/configuration/configuration.service.ts) support documentation roots, ownership locations, document kinds, naming, metadata, lifecycle and archive overrides. Stable artifact/section amendments can add or replace definitions and templates within their supported contracts. This provides much of the customization mechanism.

However, the [adoption question catalog](../../../config/decisions.catalog.json) offers only default taxonomy or mapped canonical homes. Mapping preserves an existing structure; it does not explicitly invite adopters to start with the defaults and augment them. More detailed choices currently require explicit configuration rather than a clear guided customization path. Configuration arrays replace prior arrays, so extending a list such as document kinds requires the full resulting list today. Arbitrary configuration entries do not by themselves prove that generation, navigation and checks support a new category consistently.

### Requested outcome and design scope

- During setup/adoption, explicitly offer keeping the default taxonomy, extending/customizing it, or mapping an existing taxonomy.
- Gather the intended additional or modified documentation categories, document kinds, locations, owner mappings and templates, including relevant naming, metadata, lifecycle and archive choices. Reuse already accepted choices and preserve required framework concerns.
- Show the complete effective taxonomy, including inherited defaults, additions, replacements and any supported omissions, before alignment and target generation. Handle list extension clearly so adding one kind does not accidentally discard the default kinds.
- Persist aligned repository choices and preserve them across repeat setup, package updates and explicit baseline upgrades. Configuration changes must not silently relocate existing documents or reinterpret their acceptance/history; physical moves remain separately selected migrations.
- Verify that generation, template selection, navigation/routing and checks consume the same selected taxonomy. Distinguish supported customization from configuration that can merely be stored. Exercise default, augmented and mapped paths, conditional follow-ups, preview/dry-run preservation, repeat setup and stale/invalid-input refusals.
- Keep documentation naming independent of source naming, capability status as the lifecycle owner, and the work registry as pointers only. Reuse the current resolver/amendment machinery where it satisfies the selected behavior.

Next: explore the supported customization boundaries and design the guided questions, effective-taxonomy recap, persistence and verification contract. This instruction authorizes recording the requirement; it does not select a new configuration schema, approve implementation, or reopen the completed shared-home implementation itself. The capability-owned work item tracks this newly added scope as planned with the earlier implementation retained as partial coverage of the expanded idea.

<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-first-class-owner-local-ideas-directories-in-the-4efba81797b5",
  "title": "First-class owner-local ideas directories in the documentation taxonomy",
  "originalText": "IDEA: we already have an idead register right? do you think it makes sense to have a like \"brainstorm\" or \"ideas\" directory where we keep each file\u003e? and we keep that in our documentation taxonomy as part of a first class directory in our design docs? (and for that matter, ouir consumer's design docs",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:56:00.874Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:idea-taxonomy"
}
-->


## December 3 VIBE implementation

Source: user:2026-12-03:vibe-open-work-items. Earlier proposals above remain historical capture context; capability work owns current lifecycle.

Adoption offers default, augmented or mapped taxonomy choices, effective recap, additive list customization, persistent overrides and discoverable follow-ups. See the inspection adoption-taxonomy design/verification. Existing pinned choices and shared ideas placement are preserved.

The [integration verification](../product/capabilities/skill/guided-workflows/open-work-vibe.verification.md) owns actual final results and limitations. AI-assisted semantic choices are nondeterministic; deterministic application does not prove semantics.
