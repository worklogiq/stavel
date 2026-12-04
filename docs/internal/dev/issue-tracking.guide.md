# Optional external issue tracking

<!-- mdcomposer:meta
title: "Optional external issue tracking"
kind: guide
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-12-03
acceptance: "user:2026-12-03:vibe-open-work-items"
-->

IDEA and TASK remain useful local workflows without an external tracker. On first use, the agent asks whether to track that workflow externally unless current instructions or repository configuration already answer it. Unanswered is an explicit question with no external effect. An explicit disabled policy settles the choice. Shell idea/task capture stays local; it does not create external issues or call a provider.

## Select the workflow policy

Record independent idea and task choices under workflow.issueTracking in the normal [configuration](configuration.contract.md). In a directory configuration's workflow topic, an explicitly disabled selection looks like:

```json
{
  "schemaVersion": 1,
  "workflow": {
    "issueTracking": {
      "idea": { "enabled": false },
      "task": { "enabled": false }
    }
  }
}
```

An enabled workflow supplies enabled: true, provider and project, plus an optional repository-relative template. The provider and project identify a destination; they do not authorize issue creation or imply that a provider client is installed. Keep credentials outside repository files. Existing user choices count as answers. Policy changes use the repository's normal explicit alignment and checked configuration path.

## Prepare, review and create

The public API prepareIssueDraft({root, workflow, title, text, requestId}) reads the selected configuration and returns input-required, disabled or a ready draft. It writes nothing and performs no network calls. A ready draft includes the exact provider, project, title, body and stable requestId for review.

Use the editable [IDEA issue template](../templates/execution/idea-issue.template.md) or [TASK issue template](../templates/execution/task-issue.template.md). Configure template to select another existing repository-relative file. Supported substitution fields are TITLE, TEXT, REQUEST_ID and PROJECT; unresolved fields refuse. The default uses the installed repository template, including its actual framework home and naming. A complete distribution supplies the fallback only when no installation manifest exists; a missing installed template refuses for explicit restoration. Explicit template selections always read the target repository. Local template edits are preserved by setup; they are never overwritten as a side effect of drafting.

After explicit scoped authorization, an authorized host adapter can call createTrackedIssue({root, draft, authorization: {confirmed: true, source}, create}). The caller provides the actual transport function create; Stavel does not silently select a network client or contact a provider. The function receives the reviewed draft and must return its actual provider/id/HTTP(S) URL reference.

A local hash-bound receipt reserves the workflow/provider/project/requestId before the transport call. A completed matching retry returns the recorded reference without another create. A conflicting draft refuses. A pending receipt means the outcome is uncertain: inspect actual provider evidence rather than replaying the request. planIssueReceiptReconciliation({root, draft, reference, source}) prepares a checked local amendment for the exact pending draft and observed reference, without creating another issue. Preview and apply that standard plan through the normal migration API; retain the actual source establishing the provider result.

## Attach external references

planExternalReferences({root, path, references, source, field}) prepares a preserving Markdown metadata amendment. Each reference has provider, id, url and optional relationship. The default field is externalIssues; an explicit field selects another non-reserved metadata key. Local tracker and lifecycle fields remain separate. The function preserves unrelated metadata and document body, refuses malformed/duplicate identities and unsafe URLs, and binds application to the inspected file hash.

This operation plans local metadata only. It does not verify the existence of a remote issue, create work automatically or authorize external communication. Reference evidence must come from the actual provider or user, and external tracking must not become a second authority for local lifecycle state.
