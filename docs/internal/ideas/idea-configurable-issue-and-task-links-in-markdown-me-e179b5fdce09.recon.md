# Configurable issue and task links in Markdown metadata

<!-- mdcomposer:meta
title: "Configurable issue and task links in Markdown metadata: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: we need to make sure that stavel can include a link in markdown file metadata that will link to issues in issue management/task management toools such as issues on github, jira, etc. This also needs to be configurable so that</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:58.168Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: There is no standard provider-neutral external issue field in Markdown metadata. WorkItem.tracker is a repository-local file reference and rejects external URLs; it must keep that meaning.

Evidence: [Local tracker references](../../../src/work/work.service.ts); [Metadata defaults](../../../config/default.profile.json); [Configuration owner](../product/contracts/configuration/repository-configuration.design.md).

Proposed: Add configurable external references for GitHub, Jira and other providers, separate from local execution trackers. Consider provider, external ID, URL and relationship with per-repository field mappings/templates. Preserve unknown/local metadata and avoid storing credentials in documents.

Next: Design validation, multiple links and metadata/template/schema compatibility with optional tracking. The original sentence ends at “configurable so that”; its remaining condition is unresolved and must be clarified before dependent implementation.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-configurable-issue-and-task-links-in-markdown-me-e179b5fdce09",
  "title": "Configurable issue and task links in Markdown metadata",
  "originalText": "IDEA: we need to make sure that stavel can include a link in markdown file metadata that will link to issues in issue management/task management toools such as issues on github, jira, etc. This also needs to be configurable so that",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:58.168Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:issue-metadata"
}
-->


## December 3 VIBE implementation

Source: user:2026-12-03:vibe-open-work-items. Earlier proposals above remain historical capture context; capability work owns current lifecycle.

Implemented provider-neutral multiple references and caller-selected metadata fields, preserving local work.tracker, unknown metadata and document body. The missing condition after the original sentence ending "configurable so that" remains a concrete owner question.

The [integration verification](../product/capabilities/skill/guided-workflows/open-work-vibe.verification.md) owns actual final results and limitations. AI-assisted semantic choices are nondeterministic; deterministic application does not prove semantics.


## Owner follow-up routing

The owner's2026-12-03 follow-up defines configurability as tool toggles, filename suffixes and file-specific size/ratchet controls. That scope is owned by the [lint adoption record](../product/capabilities/cli/checking/lint-adoption.verification.md). No additional external-metadata condition is inferred from this follow-up; the existing provider-neutral metadata behavior is delivered under the prior verification. Original capture text and identity remain unchanged.
