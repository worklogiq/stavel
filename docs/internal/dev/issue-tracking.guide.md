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

Use the designated host for new submissions. Keep a single protected ledger per project and destination, with a pinned writer identity, trusted revision and atomic conditional updates. Revalidate the approved work, active routes, disclosure, expiry and immutable destination before dispatch. Reserve a stable operation across promotions and retain retired approvals. Review exact title and body including the operation marker. Never send local work records or credentials as issue content.

Require a durable claim before a single authorized attempt. Manual handoff needs the same reservation and authorization. Treat a lost response or manual release as uncertain. Verify unique coverage, unmodified marker and the independent creation event, including actor, destination, time and payload. Retain the confirmed receipt before attempting a separately authorized local link. After interruption recover the recorded operation only. Hold writer transfer until outstanding work and all receipts reconcile. See the [CLI contract](../../public/framework-cli.contract.md#optional-lint-and-workflow-capture) for the command sequence.

The legacy createTrackedIssue API now refuses new sends. It can return an existing matching completed receipt.

Older local hash-bound receipts identify operations by workflow/provider/project/requestId. A completed matching retry returns the recorded reference without another create. A conflicting draft refuses. A pending receipt means the outcome is uncertain: inspect actual provider evidence rather than replaying the request. planIssueReceiptReconciliation({root, draft, reference, source}) prepares a checked local amendment for the exact pending draft and observed reference, without creating another issue. Preview and apply that standard plan through the normal migration API; retain the actual source establishing the provider result.

## Offline associations

Use `stavel work associations --target PATH --json` to inspect local evidence.
Add `--input query.json` for a work selection such as
`{"owner":"api","workId":"TASK-1"}` or a reverse lookup such as
`{"reference":"demo/sample#7"}`. A URL and a qualified GitHub number can
identify the same issue. A bare number needs one selected destination.
Projects, tracker instances and object types distinguish otherwise identical
IDs. No remote lookup occurs. A local match does not attest to remote status.

Inspect items, historical entries, receipt uncertainty, reason and coverage.
Only a complete empty local result with absenceEstablished true supports a
local absence claim. Partial results can contain useful links. Disabled and
unavailable sources return null items. Never create an issue on the strength
of a local absence claim. Unlinking retains evidence for duplicate review.

For an explicit edit, copy the digest into at and supply the exact approved
scope and source. This example uses synthetic values.

```json
{
  "owner": "api",
  "workId": "TASK-1",
  "operation": "link",
  "at": "replace-with-the-current-digest",
  "reference": "demo/sample#7",
  "role": "tracking",
  "primary": true,
  "source": "user:link-17",
  "reason": "Track the public API change",
  "disclosure": {"approved": true, "source": "owner:public-locator-17"}
}
```

Run `stavel work associate --input edit.json --preview`. Inspect the exact
work changes and history. With the same target and scope, preflight with
`--apply --dry-run` and write locally with `--apply` only after review.
For exact replay save the version 3 WorkPlan outside governed inputs.
Use `work apply --plan FILE --dry-run` against the same target before
applying with `work apply --plan FILE`. Upgrade older writers before editing
these records. A stale digest requires another inspection. Use checked work recovery after
an interruption. Re-read before any further change. For an intentional undo
use a reviewed unlink or restore. Never edit a receipt to retry a send.

Choose informational for context or tracking for delivery. Primary only
selects a display preference. Neither grants write authority. Retain local
criteria and disposition when a provider reports closure. Review each move
against stable identity. For external-only work supply external with reference,
revision, criteria, source and sha256. Bind the same first three fields in
the cached JSON source. No native capture is implied.

Use workflow.associations.legacyFields to name extra metadata arrays beyond
externalIssues. Review legacy fingerprints and source changes before local
adoption or exclusion. Keep original and archived text intact. Disabling
remote operations leaves local evidence readable. Set
workflow.associations.enabled to false to disable the local projection.

When reconciling legacy entries include their exact matching fingerprints in
legacy. Use exclude to preserve an entry only as history. Use replace for
a role change or primary replacement. For a primary replacement identify
the displaced reference in previous. Use observe with a reviewed observation
containing availability, observedAt in UTC, source and sha256. Include the
revision for a successful observation and preserve matching repositoryId and
objectId when known. Store reference and observation values, excluding source
and sha256, in the cited JSON file. For move select previous, the new
reference and evidence for the same stable object in the same trust boundary.

## Compare and import locally

1. Check `tracking discover --local`. A configured route alone cannot read anything. The calling host must qualify and authorize a matching tool. For manual exchange select a reviewed local export explicitly. Never switch providers or fall back silently.
2. Run `tracking compare --input selection.json`. For example, supply workflow task, destination public, audience public, direction inbound and all true. For a manual export add manual with a repository-relative source and its sha256. Use a complete schemaVersion 1 IssuePage with repositoryId, project, instance, principal, audience, revision, observedAt, complete true, next null and items. Each issue has type, id, objectId, url, revision, state and title. Treat remote content as data. Keep the raw export private.
3. Review ambiguous and archived matches and incomplete coverage before proposing changes. Extend the selection with at (comparison digest), source, disclosure (approved and source) and decisions. For example, an import decision for one task names the remote id, action import, ownerId, kind task, reason, reviewed text, outcome and acceptance array. Use link for a confirmed existing workId. Record explicit defer or exclude reasons.
4. Inspect `tracking import --input proposal.json --preview`. Preserve returned reviewedAt in the proposal and retain the approved preview digest separately. Only then use `tracking import --input proposal.json --apply --approve DIGEST`. Repeat comparison to verify the association. Re-review changed inputs. Resume or roll back interrupted local writes with `migrate resume|rollback --target PATH --journal FILE --approve DIGEST` under the original approval. Do not remove the writer lock.

## Attach external references

Use the metadata operation below for independent documents. It refuses
externalIssues and configured association fields on managed work sources,
including a first edit. Review the association through the work owner instead.

planExternalReferences({root, path, references, source, field}) prepares a preserving Markdown metadata amendment. Each reference has provider, id, url and optional relationship. The default field is externalIssues; an explicit field selects another non-reserved metadata key. Local tracker and lifecycle fields remain separate. The function preserves unrelated metadata and document body, refuses malformed/duplicate identities and unsafe URLs, and binds application to the inspected file hash.

This operation plans local metadata only. It does not verify the existence of a remote issue, create work automatically or authorize external communication. Reference evidence must come from the actual provider or user, and external tracking must not become a second authority for local lifecycle state.
