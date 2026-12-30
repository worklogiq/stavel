# Delegating external engineering operations

<!-- mdcomposer:meta
title: "Delegating external engineering operations"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Focused DESIGN amendment for independent review. Apply the
[tooling principle](../../../../philosophies/tooling.philosophy.md#delegate-specialized-operations)
and [CLI boundary](../../../../philosophies/cli-tools.philosophy.md). The first use is
[issue exchange](tracker-interoperability.design.md). Git revision inspection, PR
submission, CI reruns and deployment illustrate reusable boundaries only. No new
automation for those operations or additional provider implementations is implied.

## Contract and authority

Stavel retains intent, workflow, policy, exact preparation, authorization decisions,
evidence, independent verification and recovery. Delegate the provider operation
through a narrow typed host call. A native HTTP client would duplicate identity,
authentication, endpoint maintenance and enterprise routing. A general plugin loader
would give repository data unnecessary execution power. Keep the existing injected
operation boundary, explicit supported operation shapes and a finite set of trusted
host bindings. If no existing tool qualifies, report the gap and retain local use.

| Step | Actor and evidence | Limit |
| --- | --- | --- |
| Discover | Skill inspects existing instructions, effective config, surrounding workflow, local executable metadata and already exposed host tool descriptions. Return candidate IDs, observed versions, likely scopes and unknowns. | No process launch from a checkout, auto-install, login, network probe or write. An agent's inference is a suggestion. |
| Select | Maintainer chooses bindings per project, scope, destination and capability through the shared resolver. Manual and answer-file previews show old and new choices. | Explicit disabled wins. Reject ambiguous competing bindings. A missing, denied, stale or broken selection stays visible. Never try another tool, account, script or manual route automatically. |
| Qualify | Trusted host checks the selected tool identity, version, supported schema, principal, audience, scope and tested guarantees. Obtain separate authority for any live read or test. | Discovery alone proves none of these. Report supported, unsupported, missing, denied, stale or unknown per operation. A weaker capability may still serve a narrower authorized request. |
| Authorize | Operator or trusted policy grants a bounded effect on the reviewed subject, including route, scope, principal, payload digest and expiry. Revalidate immediately before use. | Selection is insufficient. Read, reservation, disclosure, creation, local association and reconciliation have distinct effects. Never widen a denial. |
| Execute and verify | Designated host consumes a single dispatch claim, calls the selected typed operation and returns evidence to Stavel. A separate authoritative read validates the result. | An exit code, agent statement, URL, marker or tool response alone cannot confirm a receipt. Persist uncertainty before returning control. |

Use versioned capabilities such as issue.read, issue.list, issue.create and
issue.verify. The last requires independent authoritative readback and comparison.
Each binding declares constraints such as complete pagination, raw marker readback,
stable IDs, supported fields and single-attempt dispatch. Resolve each independently
against the same immutable destination. A read tool and a writer may differ only by
explicit selection. Verification may reuse a qualified read tool on a fresh request.
A route name, provider brand or broad write permission cannot imply another capability.

A bounded request conveys schema version, capability, stable target, expected principal,
typed projection or exact payload, operation and decision references, deadline and
limits. Return version, tool identity, actual target and actor, timestamp, outcome,
typed data, cursor and coverage, stable identity, evidence references and limitations.
Validate length, schema and scope. Distinguish refusal before dispatch, authoritative
rejection without effect, candidate success and unknown outcome. Malformed output
after dispatch is uncertain. Keep provider-specific formatting in the selected boundary.

### Host controls

Resolve a binding ID through separately trusted host policy. Pin the actual executable
or server identity, allowed version, signer or digest and operation schema outside
candidate control. Reject checkout shadowing, untrusted endpoints, path traversal,
changed scripts, dynamic imports, shell strings and arbitrary flags. Use fixed argument
positions with option-safe typed values, a neutral working directory, restricted environment,
no ambient repository hooks or extensions, minimal credentials and bounded private
input and output. Refuse unsupported redirect, retry, telemetry or auto-install behavior
for the requested effect. Guard credential delivery and network destinations outside
the agent. Do not execute a script merely because it is tracked or listed in config.
A repository script requires separate review of its exact bytes, dependencies and
interpreter and a constrained host invocation. Requalify on change.

An MCP server or agent integration must expose the selected tool and schema to a
trusted mediator enforcing the same grant, dispatch ledger and limits. An agent can
suggest mappings and present evidence. It cannot attest to its own actions, mint
authority, modify an approved payload, select a fallback or retry an uncertain call.
If the agent can bypass the mediator or the tool silently retries, withhold automated
creation. Expose reviewed manual exchange separately. CLI-only sessions report an
unavailable host capability and can still inspect approved local evidence.

## Configuration and operation examples

All syntax below is proposed. These are synthetic workflow topic fragments under
the [existing resolver](../../../contracts/configuration/engineering-context.design.md#external-operation-selection).
Names refer to vetted host bindings, never commands. Project names are human aliases
verified against immutable IDs before use. No secret or trust grant is serialized.

```json
{
  "workflow": {
    "issueTracking": {
      "idea": {"enabled":false},
      "task": {"enabled":true,"destinations":["public","ops"]},
      "defect": {"enabled":true,"destinations":["ops"]},
      "destinations": {
        "public": {
          "provider":"github","instance":"github.com","project":"demo/sample",
          "bindings":{"issue.read":"gh-read","issue.list":"gh-pages","issue.create":"gh-create","issue.verify":"gh-read"},
          "marker":{"storage":"body-comment","format":"stavel-v1"}
        },
        "ops": {
          "provider":"jira","instance":"demo.atlassian.net","project":"OPS",
          "bindings":{"issue.read":"jira-host","issue.list":"jira-host","issue.create":"jira-host","issue.verify":"jira-host"},
          "marker":{"storage":"field","field":"customfield_12001","format":"stavel-v1"}
        }
      }
    }
  }
}
```

```text
stavel tracking discover --local --json
stavel config explain --scope packages/api
stavel config edit --scope packages/api --answers routes.json --preview
stavel apply --plan reviewed-routes.json --dry-run
stavel apply --plan reviewed-routes.json
stavel tracking compare --input public-read.json --json
stavel tracking export --input selected.json --preview
stavel tracking reserve --input selected.json
stavel tracking prepare --operation OP1 --json
stavel tracking apply --input reviewed-OP1.json
stavel tracking recover --operation OP1 --input evidence.json --preview
stavel tracking recover --operation OP1 --input evidence.json --apply
```

The local operator supplies the same workflow answers through guided init or
routes.json. Save the checked edit preview as reviewed-routes.json. A later edit follows the same
path, showing invalidated grants and outstanding operations. Preserve existing prepare
without an operation ID and legacy reconcile. OP1 abbreviates a private ledger handle.
The final create input identifies the reserved operation and exact authorized digest.
A trusted invocation supplies independent authority. Comparison requires explicit read
access. Recovery preview is local over supplied evidence. Any new remote read needs
separate permission. The recovery apply operation can only record verified recovery
or a local hold. It cannot submit a create.

### One interrupted operation

For the public route, suppose the approved writer already verified demo/sample as
stable repository R7 under the selected host. A local preview identifies one gap.
Reservation returns OP1. The following proposed private review projection abbreviates
the digests. The outbound body contains exactly the shown text, with one blank line
before the comment. Only the title and body travel as issue content.

```json
{
  "operation":"OP1", "destination":"R7", "binding":"gh-create",
  "principal":"demo-writer", "visibility":"public",
  "payload":{
    "title":"Document offline export",
    "body":"Explain how to export while disconnected.\n\n<!-- stavel:operation=550e8400-e29b-41d4-a716-446655440000 -->"
  },
  "payloadDigest":"P1", "policyDigest":"K1", "state":"reserved"
}
```

The operator authorizes this exact projection through a trusted channel. The writer
checks the current selection and consumes the claim. The agent exits before saving
the result. A second session sees OP1 claimed. An early search finds nothing and
the tool reports pending. After an authorized complete enumeration, a closed issue
at demo/sample#83 carries the marker. Fetch stable object I83 and verify the original
create event, actor, R7, issue type, time window and exact P1 fields against independent
authoritative evidence. A title match or the current body alone is insufficient.
If the selected read mechanism lacks event evidence, request explicit reconciliation
instead of assuming it. On verified recovery persist OP1 to I83, then preview a local
link to TASK-104. If the record changed, preserve the receipt and repeat only the
link review. An authorized repeat yields one external creation, one receipt and one
edge. The closed issue stays closed.

### Worked routes

| Scenario | Selection and authorized operation | Evidence, refusal and next action |
| --- | --- | --- |
| GitHub CLI | Skill observes gh and a repository convention. Maintainer selects public above. Inspect the vetted host capabilities, approve bounded listing, review TASK-104, reserve OP1 and prepare the exact body. Approve one create through gh-create. | Parse the returned locator as a candidate. Verify through gh-read using stable repository and issue IDs, actor, raw body and operation evidence. Persist receipt then link. A different authenticated account or missing gh blocks dispatch. |
| Agent or MCP | Select ops for a DEFECT. Host confirms Jira project and field access. Skill shows the exact serialized field, summary and description. After authorization the mediator invokes the selected create tool once. | Read the returned ID through the selected verifier and check the immutable project and field. Missing raw field access or an advisory-only mediator disables automated creation. CLI without this host reports unavailable. |
| Enterprise | An administrator separately approves a pinned internal bridge around Azure Boards. Repository selects boards-bridge for list, read, create and verify with a provisioned correlation field. Review organization, project, work item type and field mapping. | Bind the exact writer identity and payload, dispatch once and reread the work item. Reject changed bridge bytes, auto-install or a field dropped by the process. Preserve pending evidence if already submitted. |
| Two destinations | TASK-104 selects public and ops. Ask about a bare issue number. Compare each destination separately. Authorize only public. | One receipt and association for public, zero ops creates. A later approved ops operation has a distinct marker, disclosure review and reservation. Never copy a private draft across audiences. |
| Tracking off | Disable every tracking class. Skill resolves existing instructions and local work only. No discovery prompts, registration, login or provider access. | Return disabled, preserve historical links and allow local engineering. An explicit create request reports disabled. Enabling later requires a reviewed config edit. |
| Limited integration | A portal strips markers and cannot list closed cases. Select only local draft preparation. | Refuse automated submission. A separately chosen manual handoff requires the same writer reservation, a verified duplicate check by an authorized operator, a reviewed payload and explicit release authority. Without those, stop at local preparation. Hold as potentially sent until independent review of a provider record. With insufficient proof leave unresolved. |
| Interrupted dispatch | OP1 reaches the external tool and the session stops. The next caller reads the durable dispatch claim. | No second create. Under read authority enumerate all pages and closed items and verify one candidate against independent evidence. Recover the receipt, then retry only the local link. See [recovery](tracker-interoperability.design.md#operation-markers-and-recovery). |

## Documentation evidence and limits

Documentation review on 2026-12-26 informs candidate selection. No live connector,
extension, CLI installation or marker round trip is attested here.

- GitHub CLI supports [issue creation](https://cli.github.com/manual/gh_issue_create)
  from a body file, [JSON readback](https://cli.github.com/manual/gh_issue_view)
  and [listing](https://cli.github.com/manual/gh_issue_list) that defaults to open
  issues with a limit of 30. Require explicit repository and host. Exclude attachments
  and unreviewed rewrites. For complete listing consider a fixed, vetted
  [paginated gh api read](https://cli.github.com/manual/gh_api), filtering
  [pull requests](https://docs.github.com/en/rest/issues/issues) on every path.
  No caller-supplied endpoints. Test network constraints and retry semantics before use.
- Microsoft documents [az boards work-item](https://learn.microsoft.com/en-us/cli/azure/boards/work-item?view=azure-cli-latest)
  creation, field assignment and show. First use may install the azure-devops extension.
  Require separate provisioning. A field must exist and be readable under the chosen
  project process. These commands alone cannot establish complete enumeration.
- Atlassian documents [ACLI JSON creation](https://developer.atlassian.com/cloud/acli/reference/commands/jira-workitem-create/),
  [field reads](https://developer.atlassian.com/cloud/acli/reference/commands/jira-workitem-view/)
  and [paginated JQL search](https://developer.atlassian.com/cloud/acli/reference/commands/jira-workitem-search/).
  Its [MCP tool catalog](https://support.atlassian.com/atlassian-ai-gateway/docs/supported-tools)
  includes createJiraIssue, getJiraIssue and searchJiraIssuesUsingJql. Check actual
  tenant scopes, field representation, completeness and indexing lag. No documented
  command name alone guarantees marker preservation or safe recovery.
