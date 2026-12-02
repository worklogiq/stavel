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

Evidence: [Local tracker references](../../../../../../../src/work.service.ts); [Metadata defaults](../../../../../../../config/default.profile.json); [Configuration owner](../../../../contracts/configuration/repository-configuration.design.md).

Proposed: Add configurable external references for GitHub, Jira and other providers, separate from local execution trackers. Consider provider, external ID, URL and relationship with per-repository field mappings/templates. Preserve unknown/local metadata and avoid storing credentials in documents.

Next: Design validation, multiple links and metadata/template/schema compatibility with optional tracking. The original sentence ends at “configurable so that”; its remaining condition is unresolved and must be clarified before dependent implementation.

See the [research overview](../workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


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
