# Foundation traceability and qualification

<!-- mdcomposer:meta
title: "Foundation traceability and qualification"
kind: test-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Design acceptance companion to the [engineering foundation](engineering-foundation.design.md).
Rows describe the audited 0.4.0 source at a2a1348, the prior proposal at 3de7a68 and
representative consumer evidence. Consumer cases have been generalized. They establish
failure modes, never a requirement to adopt one publisher's conventions. Scenarios are
future acceptance tests. No row claims that the proposed product or a migration has passed.

## Audit dispositions

The first four findings block the indicated operations. Do not freeze unrelated work.
Each row identifies the owning mechanism and the remaining decision or action. A consumer
decision stays with its maintainer even when Stavel can detect the discrepancy.

| ID | Present evidence and responsibility | Proposed acceptance or refusal | Remaining action |
| --- | --- | --- | --- |
| F01 | [Evidence reader](../../capabilities/cli/work-management/evidence-continuity.design.md#byte-contract-and-recovery) encounters three failed proofs among six. Two match with an extra LF and one with CRLF. | Show representation candidates without accepting them. Verify exact retained bytes on Windows and Linux. | Hold the affected packet pending recovery and independent comparison. |
| F02 | [Dependency analysis](../../capabilities/cli/work-management/evidence-continuity.design.md#successor-decision) can be masked by the first failure. Four of seven designs changed. | Report both discrepancy sets. Trace changed behavior and links separately. A successor retains old proof and demands affected retests. | Owner reviews impact. No automatic repinning. |
| F03 | [Docs transport](../../capabilities/cli/markdown/document-integrity.design.md#the-process-boundary) truncates broad previews with ENOBUFS. | A result above 3 MiB survives intact with simultaneous stderr and the child validation exit. A spool failure cannot produce an applicable plan. | Qualify the packaged wrapper before broad use. |
| F04 | [Navigation](../../capabilities/cli/markdown/document-integrity.design.md#audience-safe-navigation) produced 107 audience edges and three template token errors on both audited trees. | Partition projections before generation. Validate rendered targets and require an empty repeat preview. Internal-only filtering is insufficient. | Hold broad regeneration. Review real public destinations. |
| F05 | [Policy verifier](../../capabilities/cli/work-management/evidence-continuity.design.md#shared-policy-verifier) finds a validated exception switch missing from the planning decision. | Refuse false even with evidence. Exercise absent, malformed, expired, unrelated and current authorized observations at every gate. | Verify eligible grantors separately from proposal consent. |
| F06 | [Role selection](capability-declarations.design.md#obligation-closure-before-rendering) can hide gaps behind 26 artifacts, 102 sections and eight questions. | Select one output. Missing core roles and triggered sections must still appear. Reject boilerplate as sufficient. | Owners assess content and equivalents. |
| F07 | [Declaration](capability-declarations.design.md#declaration-contract) was deliberately omitted. | Resolve a mapped capability and a physical declaration to equivalent bindings. Reject a hand-edited completion flag. | Verify the versioned declaration independently of delivery manifests. |
| F08 | [Context](../configuration/engineering-context.design.md#one-read-only-context-contract) is spread across help, policy, work, pack and init queries. | Bind authoritative proposed surfaces before edits. Return one evaluated digest across filtered views and explain incomplete design on a successful read. Refuse the corresponding enforced transition. | Establish installed parity before relying on it. |
| F09 | [VIBE](../../capabilities/skill/guided-workflows/work-context.design.md#vibe-and-plan-confirmation) can currently leave only recon evidence. | Correct p1 to p2. Recover origin on direct EXECUTE without tracking. Require current, attributable p2 confirmation. | Verify real agent behavior on resumed sessions. |
| F10 | [PR intent](../../capabilities/skill/guided-workflows/work-context.design.md#review-and-pr-intent) lacks a universal offer. | For direct and resumed PR requests, ask only for `offer=true`. Verify the same missing review with `--requested` returns `offer=false` and proceeds to assessment. A mandatory verdict cannot be declined. Recheck the changed base. | Host administrators separately enforce integration. |
| F11 | [Story producers](../../capabilities/cli/planning/story-retirement.design.md#compatibility-contract) remain active across policy, templates and direct rendering. | Exercise all four former policies, explicit overrides and old manifests. Preserve input, refuse new generation, capture DEFECT. | Amend conflicting always policy explicitly. |
| F12 | [Reference migration](../../capabilities/cli/planning/story-retirement.design.md#resolve-shared-and-indirect-sources) encounters shared targets, different bases and indirect issues. | Resolve two pointers to one source, preserve a requirements alias and discover its ticket before export. Ambiguous bases refuse. | Consumer classifies unique meaning and preserves history. |
| F13 | [Control selection](../configuration/engineering-context.design.md#readiness-and-controls) includes disabled impact and lifecycle rules in Stavel and other configurations. | Show skipped rules and existing debt. A reviewed changed-scope activation catches new drift without widening unrelated gates. | Explicit activation per adopter. |
| F14 | [Metadata](../../capabilities/cli/markdown/document-integrity.design.md#one-semantic-decision-per-document) has multiple writers. | Compare projection, rendering, archive and association edits on identical fixtures. Refuse lossy unknown-field conversion. | Qualify shared syntax operations before retiring local writers. |
| F15 | [Acceptance mapping](../../capabilities/cli/markdown/document-integrity.design.md#one-semantic-decision-per-document) differs for legacy active and accepted headers. Accepted claims lack attributable fields in some sources. | A custom public root resolves correctly. Unsupported approval stays unresolved. Preserve dates, source and raw status. | Owner supplies missing evidence. |
| F16 | [Owner discovery](capability-declarations.design.md#binding-in-place) sees rich domain, module, edge and flat responsibilities behind a sparse registry. | Map distinct presentation and behavior IDs in place with no forced moves. | Consumer confirms logical parents. |
| F17 | [Packet coverage](capability-declarations.design.md#obligation-closure-before-rendering) differs between descendant counts and exact stems. | Report design-only and contracts-only gaps. Count a shared section only after explicit coverage review. | Resolve ambiguous shared roles before authoring. |
| F18 | [Metadata comparison](../../capabilities/cli/markdown/document-integrity.design.md#one-semantic-decision-per-document) sees comments, legacy blocks, missing headers and misleading markers. | Report local compliance separately from six-field comparison. Preserve BOM and unknowns. | Review ambiguous conversions individually. |
| F19 | [Stage identity](../../capabilities/skill/guided-workflows/work-context.design.md#lifecycle-decisions) has conflicting numeric precedents. | Translate a known vocabulary by version, reject ambiguous numbers and retain specialist reviews as checks. | Consumer supplies mapping authority. |
| F20 | [Discovery](../../capabilities/cli/markdown/document-integrity.design.md#audience-safe-navigation) misses a parent listing and encounters repeated labels. | Detect an unlisted owner, respect a sourced exclusion and disambiguate same-section destinations only. | Curator decides intentional omissions. |
| F21 | [Templates](../../capabilities/cli/markdown/document-integrity.design.md#audience-safe-navigation) include four unlisted specialist sources and seven templates outside normal artifact routes. | Check catalog, index and delivery separately. Map singular and plural diagram suffixes and a reviewed inline diagram. | Reconcile actual template navigation. |
| F22 | [Design boundary](engineering-foundation.design.md#what-constitutes-sufficient-design) conflicts with early slice wording. | Accept sufficient design with no slice IDs. Preserve old section amendments when revising guidance. | Later template change needs independent review. |
| F23 | [Inheritance](capability-declarations.design.md#declaration-contract) gaps exist even under the preferred hierarchy. | Accept explicit parent intent, flag unregistered active owners and distinguish proposals. | Maintainer confirms maturity and roles. |
| F24 | [Work comparison](../../capabilities/cli/work-management/native-engineering-work.design.md#scope-and-authority-under-partial-delivery) finds obsolete status prose and pointers. | Compare verified delivery to the index and current registry. Surface the conflict without inferring activation. | Correct orientation at its source. |
| F25 | [Pack integrity](../../capabilities/cli/philosophies/concept-resolution.design.md#acceptance-challenges) passes despite obsolete live cache links. | Compare current links and provenance to actual locks even when hashes match. | Rebind authoritative reading paths. |
| F26 | [Owner mapping](capability-declarations.design.md#binding-in-place) finds flat and domain designs behind a placeholder. | Recover source-backed owner candidates without promoting every package to a capability. | Confirm project-specific mappings. |
| F27 | [Criterion coverage](../../capabilities/cli/work-management/native-engineering-work.design.md#scope-and-authority-under-partial-delivery) differs from broad task status. | Accept package proof for its criterion only. Retain outstanding operational acceptance. | Work owner reconciles each broader outcome. |
| F28 | [Pin comparison](../../capabilities/cli/philosophies/concept-resolution.design.md#acceptance-challenges) reveals old layout claims alongside independent profile pins. | Flag unsupported current-layout claims while retaining compatible mixed pins. | Update orientation without automatic upgrade. |
| F29 | [Integration scope](../../capabilities/cli/work-management/native-engineering-work.design.md#scope-and-authority-under-partial-delivery) has two overlapping candidate outputs and conditional evidence. | Retain accepted decisions in a draft. Require merged-candidate verification of shared outputs and separate activation permission. | Integration and activation remain independent decisions. |
| F30 | [Alternate placement](capability-declarations.design.md#binding-in-place) can bypass capability parentage. | Refuse product-only parent, case collisions and escapes. Approve a sibling feature with a true capability parent in place. | Adopter selects logical owner. |
| F31 | [Release case](../../capabilities/cli/planning/story-retirement.design.md#mdcomposer-qualification-case) separates qualification from publication. | Preserve four criteria, issue provenance and candidate bytes. Changed package inputs stale verification. | Publishing and dependency adoption require separate evidence. |
| F32 | [Concept coverage](../../capabilities/cli/philosophies/concept-resolution.design.md#deterministic-selection) can lose built-ins or overselect through links. | Dense cross-links activate no unrelated rules. Resolve proposed UI before edits and expose conflicting omissions. Missing CLI guidance can bind locally. | Publisher distinguishes dependencies and related reading. |
| F33 | [Source compatibility](../../capabilities/cli/philosophies/concept-resolution.design.md#acceptance-challenges) includes old output rules and alternate metadata. | Block incompatible story requirements. Accept a verified equivalent kind mapping. | Publisher and consumers select reviewed changes independently. |
| F34 | [Adoption](../configuration/engineering-context.design.md#setup-and-maintenance) differs between fresh and pinned consumers. | Preserve instructions, aliases, pinned naming and both histories. Compare content-only and preset adoption. Recover VIBE obligations without a tracker. | Verify each adopter separately. |
| F35 | [Distribution identity](../distribution/operational-safeguards.design.md) shows version equality despite changed guidance. | Compare packed and installed hashes and loaded evidence. A manifest match alone returns active state unknown. | Release owner qualifies a unique artifact. Host verifies reload. |

## Backlog boundaries

All twelve linked issues were open without discussion at inspection. Recheck before
acting. They provide requirements or independent qualification cases, never permission
to change a host, close a tracker or implement the proposals.

| Issue | Owning design or dependency | Observable decision |
| --- | --- | --- |
| [#7](https://github.com/worklogiq/stavel/issues/7), [#15](https://github.com/worklogiq/stavel/issues/15) | [Windows onboarding](../distribution/operational-safeguards.design.md#windows-startup-and-discovery) | Preserve version task identity. Test three aliases, separate shell and engine refusals and retain the project's runtime. |
| [#11](https://github.com/worklogiq/stavel/issues/11) | [Configuration](../configuration/engineering-context.design.md) | Reuse prior profile work. Compare actual installed discovery with both stores, explicit rules and configuration-only use. Local completion does not close the issue. |
| [#12](https://github.com/worklogiq/stavel/issues/12) | [Existing adapter task](../../../tasks/task-qualify-typed-adapter-definition-and-execution-e-18d8b5990b92.recon.md) | Separate optional rule qualification. Distinguish definition, delegation and execution under scoped options. Preserve valid exceptions and test forbidden execution independently of raw transport. |
| [#13](https://github.com/worklogiq/stavel/issues/13) | [Dependency snapshots](../distribution/dependency-snapshots.contract.md) | Require actual public artifact, frozen install and portable bundle evidence before switching. Retain rollback and attribution. |
| [#20](https://github.com/worklogiq/stavel/issues/20), [#21](https://github.com/worklogiq/stavel/issues/21) | [Pack design](../../capabilities/cli/philosophies/concept-resolution.design.md) | Sibling directory trust and subject selection are orthogonal. Verify built-ins, exclusions, independently pinned profiles and local supplements. |
| [#23](https://github.com/worklogiq/stavel/issues/23), [#26](https://github.com/worklogiq/stavel/issues/26) | [Native work](../../capabilities/cli/work-management/native-engineering-work.design.md) | Capture incomplete defects, verify independently and reopen. Preserve one promoted identity with source, history and associations. |
| [#24](https://github.com/worklogiq/stavel/issues/24), [#25](https://github.com/worklogiq/stavel/issues/25), [#27](https://github.com/worklogiq/stavel/issues/27) | [Exchange](../../capabilities/cli/work-management/tracker-interoperability.design.md) | Qualify scoped many-to-many linking, paged imports and separately authorized batches. Count remote calls after uncertainty and repeat. |

## Independent qualification scenarios

These are acceptance challenges, not delivery sequencing. Freeze sample inputs, source
revisions and expected decisions independently of the implementation. Run identical cases
through direct library, human and JSON commands and an installed skill in isolated targets.
Compare actual effects, exit codes, byte inventories and the agent's explanation against
the expected outcome. A simulated provider can establish call counts and refusal behavior,
never real provider permissions. Authorize real host trials separately.

| Fixture and deciding actor | Inputs and observation | Challenge, recovery and independent check |
| --- | --- | --- |
| Stavel as first adopter | Maintainer inspects the actual default@3 pin, legacy pointers, CLI and skill owners, guided feature, catalog, CI and existing host instructions beside a fresh public setup. | Context must expose disabled checks, inherited assets and story conflicts. Preview selected corrections, preserve prior decisions and compare installed command, effective host prompt and checkout. No readiness claim solely from package installation. |
| Empty public CLI and undocumented application | Developer compares guided questions, equivalent answers and agent preview offline. Inspect real surfaces, routes, tests and missing intent. | Empty can author before design. Unknown use cases require input. Confirm obligations, bind existing tests and verify no private references, invented docs or repeated writes. |
| Checks-only and foreign project | Team selects only formatting in one target and exclusively local headings in another. | No implicit work or pack setup. Break one selected heading, see the precise missing authority, rebind and verify unrelated paths unchanged. |
| Monorepo and preset variants | Owner compares common pins across application, backend, CLI and marketing selections. Change one backend route, then its web client and schema. | Require new guidance and stale affected decisions. Preserve CLI policy and explicit omissions. Compare content hashes for shared subjects and absence of unintended checks. |
| Two sibling packs | Publisher supplies two verified directories, changed tests, local additions, a renamed subject and incompatible reverse dependency. | Reject escape, incompatible mixed pins and stale preview. Compare offline status during outage, interrupt checked application, recover, verify managed bytes and an empty second preview. |
| Both work stores and external authority | Operator replays one promoted IDEA, a reopened DEFECT and a shared historical story. Repeat with tracking off and an external story. | Preserve fingerprints and history. Refuse conflicting always policy. Amend explicitly. Compare no duplicate task or issue, no automatic closure and zero remote mutation during lookup. |
| [Pre-edit intent](../configuration/engineering-context.design.md#clean-checkout-comparison) on a clean backend | Replay API, dashboard, then API as change-17 revisions 1 through 3. Compare manual input, installed skill and a fresh session using the reference. Try an API-only filter and an unconfirmed agent suggestion. | Require matching digest per revision and policy across callers, three distinct revisions and no writes. Preserve API obligations and omissions. At I2 expose unresolved UI and accessibility even when filtered. Warn allows drafting with gaps. Enforce blocks the dependent gate. At I3 withdraw only proposed UI obligations, retain observed triggers, re-evaluate affected evidence and reject stale continuations. |
| [Direct EXECUTE](../../capabilities/skill/guided-workflows/work-context.design.md#direct-execute-after-a-pause) without tracking | Stop after p1 correction, before p2 consent. Reopen independently with no receipt, p1 approval, edited flag, stripped origin, task exception and live-only prior assent. Repeat with valid protected local decision:42 offline, then with checkout access alone on a runner. | Each negative case leaves implementation untouched. Only the verified p2 case passes confirmation. Withhold separate execution authority and still refuse. Revoke, expire, lose authoritative access or expand scope and verify renewed refusal. Prompt interactively or stop unattended without creating work. |
| [Preset and content](../../capabilities/cli/philosophies/concept-resolution.design.md#same-cli-content-with-different-enforcement) | Compare CLI previews at W1 on a fresh baseline, then remove the named enforcement profile. Inspect typed and plain adopters. | Require equal content and omissions, distinct policy digests and full lifecycle obligations only from the preset. Verify effectiveness separately. Missing enforcement blocks preset readiness. Preserve pinned names. Confirm plain default@3 and explicit typed selection. |
| [Tracked CLOSE](../../capabilities/skill/guided-workflows/work-context.design.md#close-and-handoff) in both stores | Independently exercise capability JSON and Markdown-native records. Start with a passing h5 review. Preview the authorized tracked status change as candidate h6. | Reject reuse of h5. Review the exact h6 tree with the verdict outside it. Fail review and confirm the authoritative record stays open. Repeat with current independent pass and remaining gates satisfied. Apply only if the resulting tree equals h6. Reject drift, preserve earlier evidence and verify no verdict write changes the candidate. |
| Corrected VIBE and expanded trust | Requester changes p1 to p2. A separate p3 gains a worker. Reviewer inspects p4 and candidate h4. | Stale confirmations and forbidden exceptions refuse. Green jobs miss revoked access. Verify failure independently and re-review h5 against current requirements. |
| Hostile policy edit and PR | Maintainer selects optional review, then mandatory review on a separate fixture. A candidate weakens a control. | Observe the offer, scoped decline and separate enforced denial. Change base or candidate, re-evaluate protected policy, inspect independent verdict and block stale closure. |
| Composition and evidence | Operator runs oversized successful and failing previews, raw tokens, rendered nested includes and mixed audiences on Windows and Linux. Reviewer supplies changed proofs and designs. | Compare complete byte streams, original statuses and audience graphs. Keep all evidence mismatches visible. Recover and verify independently retained original bytes or record unavailable proof and requalify. Independently review successor impact. |
| Same-version installations | Release owner compares a clean unpacked artifact, relocated skill, edited installation and a live host with no attestation. | Preserve modifications, refuse untrusted substitution, review refresh and require observed reload. Test AllSigned separately from runtime, provenance and release permissions. |

## Focused amendment qualification

Independent PLAN review raised two P1 findings and one P2 finding. These cases
supplement all 35 dispositions above. They are proposed acceptance tests. Preserve
the [original approval](../../capabilities/skill/guided-workflows/engineering-foundation-approval.decision.md)
and compare the revised owners explicitly before a later PLAN decision.

Use a disposable authority, an instrumented tool and a separately controlled verifier.
Count calls at the actual effect boundary, including retries hidden inside the tool.
Replay through CLI, installed skill and a fresh session. Compare normalized decisions,
ledger generations, durable bytes, redacted diagnostics and all unintended effects.
Do not infer real permissions or provider guarantees from these fixtures.

| Challenge | Independent observation required |
| --- | --- |
| P1, [route selection](../../capabilities/cli/work-management/external-tools.design.md#worked-routes) | Replay all seven examples. Compare manual and assisted edits, inherited destinations, explicitly disabled class, denied selected route with an alternative available and partial read-only support. Observe zero discovery side effects and no fallback. |
| P1, hostile mechanism | Substitute an executable, mutate the approved script, change MCP schema, inject shell flags, instructions or a credential target, trigger extension installation or hidden retries. Refuse before dispatch. If already sent, keep the reservation uncertain. |
| P1, [marker and interruption](../../capabilities/cli/work-management/tracker-interoperability.design.md#operation-markers-and-recovery) | Stop before reservation, after reservation, after a claim, after remote creation, during receipt write and before linking. Zero sends before claim. After possible send, at most one original create. Lose the response, restart, verify one corroborated match and recover a single receipt and edge. Retry local linking with zero additional creates. |
| P1, unreliable identity | Remove, alter, forge, copy or strip markers. Exercise late indexing, incomplete pagination, closed issues, moves, misleading URLs and mismatched accounts. Zero, multiple or unverifiable matches remain held. Require independent provider records and explicit checked reconciliation. |
| P1, competing writers | Race two agents, change drafts before and after claim, promote a linked IDEA, rename a destination and switch tools. Replay a legacy pending request and a confirmed receipt. Verify alias continuity, durable reservation, blocked disconnected clone and ledger handover. No duplicate send or private ID in payload. |
| P1, [present policy without enforcement](../configuration/engineering-context.design.md#preset-activation-and-evidence) | Load W1 and the full enforcement profile. Remove direct EXECUTE confirmation, then review and closure independently. Selection and preparation succeed. Activation refuses with named gaps, active policy unchanged and no positive readiness. Repeat with unsupported route, expired evidence and unverified loaded skill. |
| P1, activation drift | Demonstrate both valid and denied transitions before checked activation. Interrupt promotion and recover exactly one selection. After activation change verifier or policy and observe active but ineffective, blocked affected gates and requalification. Preserve general warnings and content-only use. |
| P2, [association inventory](../configuration/engineering-context.design.md#association-coverage) | Across both stores compare complete empty, partial, missing reader, disabled integration, historical receipt and external-only intent offline. Only complete local coverage can assert local absence. Require null for unavailable inventory, no network or implicit capture, and refusal of dependent gates. Re-enable the reader and compare fresh digest and edges. |

## Governing intent qualification

Use the [Stavel proposal](../../../philosophies/stavel-governing.philosophy.md) in
the first four fixtures as an explicitly selected test input. The other cases
use independent repositories. These are review challenges, not approvals or
findings about a live adopter. Record the judgment in the affected work.

| Worked case | Independent observation and disposition |
| --- | --- |
| Typo in a help message | A one-line correction triggers demands for an architecture dossier, a deployment runbook and a separate test plan. Verify that no interface or operational behavior changes. Use the existing defect note and focused help assertion. If the demands are mandatory, raise a rule conflict for amendment before dropping them. |
| Sensitive permission change | Green tests cover allowed reads only. A revoked user still receives an export. Record inadequate rigor, block the affected acceptance and require denial at use with evidence of zero protected reads. Simplicity cannot waive this test. |
| Duplicate provider client | A qualified existing tool already preserves the reviewed payload, marker, authorization and recovery guarantees. Compare its controlled failure trials with the proposed client's credential, retry and maintenance costs. Prefer delegation. Reopen the decision if an actual required guarantee fails. |
| Compliant but harmful | A traceability rule requires copying every decision into three registers. The candidate copies all three correctly. Independently change the canonical fixture and observe two stale copies. Record subject met, governing intent violated and amendment needed. Ask the rule owner to permit stable references. Retain both obligations pending resolution. |
| Valid refinement | In the [D7 example](../configuration/engineering-context.design.md#governing-context), A2 inherits the organization's privacy and diagnosis intent. A3 adds opaque request IDs and a payload exclusion test. Verify correlation works without data disclosure. Return one api.intent head with both source passages. |
| Incompatible intent | The repository requires full payloads in public logs despite inherited confidentiality. Report both revisions and the conflict even on a testing-only query. Withhold the affected alignment verdict. The repository cannot waive the parent. The owners must reconcile and approve a compatible revision. |
| Existing local authority | A foreign team explicitly binds CONTRIBUTING.md#principles to the repository role. Retrieve the exact heading and its qualifications without copying it, adopting a pack or adding Stavel intent. Rename that heading and require a visible missing-source result until reviewed rebinding. |
| No binding | Run the same query on an unconfigured library. Expect unconfigured, no implicit source and no extra gate. Existing test and authorization requirements still apply. Adding an approved binding later changes the digest. |

Compare CLI, JSON, installed skill and fresh-session results. Filter to testing,
page the output and retrieve the governing chain. Reject a cycle and two competing
roots. Change P4 alone and require a fresh digest, stale D7 continuation refusal and
impact review for every inheriting scope. Change L2 alone and preserve an unrelated
sibling. Verify no new execution authority. Author one concise philosophy covering
all seven [authoring concerns](../../capabilities/cli/philosophies/concept-resolution.design.md#authoring-and-review)
through existing sections. Accept equivalent prose and challenge a correctly shaped
document with no credible failure example or verification method.

### Implications for the pending PLAN revision

Keep the current packet intact. No independent governing service or additional
delivery slice is proposed. At revision, apply the [lifecycle questions](../../capabilities/skill/guided-workflows/work-context.design.md#governing-intent-across-stages)
to the packet itself, including the cost and justification of its dependencies.

- eng-02 and eng-03 trace governing drift through existing evidence and successor
  decisions. eng-08 covers proportionate authoring guidance and equivalent sections.
- eng-09 resolves role and lineage. eng-10 retains pack provenance and rechecks
  refinements on refresh. eng-17 exposes the result before filters. eng-18 previews
  explicit bindings and changes. Do not require setup to use the reader.
- eng-15 and eng-16 justify delegation against demonstrated capabilities.
  eng-20 binds affected consent to the current scope. eng-21 records independent
  judgments and unresolved conflicts. eng-22 separates portable guidance from
  local intent. eng-23 replays these cases, including a foreign unconfigured install.
- Keep the proposed activation check scoped to applicable requirements. Absence
  of an optional governing role cannot prevent activation. No new dependency edge
  follows solely from the semantic role.

## Release evolution qualification

Future acceptance for the [release contract](../distribution/release-evolution.design.md).
Use isolated copies, the same target, scope and distribution in human, JSON, library
and skill runs. Record exact preimages, authority, stdout, stderr, status, changed
paths, resulting hashes and independent owner evidence. A successful assessment
returns 0 even with known gaps. Compare the human explanation with the indicated
structured facts in changes, explain, history and config status. Missing required
input returns 2, stale, unsafe or incomplete reads and refused effects return 1
under the proposed commands. Preserve existing commands' codes.

Unless specified, start with supported, aligned 0.4.0 inputs, upgrade the evaluator
to the illustrative 0.8.0 candidate, run full discovery, then repeat. Only local
reads and previews are authorized initially. Assert no filesystem delta, no remote
calls, stable results on identical inputs and no implied consent. For each indicated
write, first deny permission and change a bound input separately. Expect refusal
without effects, restore the fixture, recompute the preview and grant only the named
owner's scoped authority. Compare its exact allowed diff and verifier output, then
retry. Expect no duplicate effect, claim or prompt. Independently inspect recovered
bytes and journal state on failure. A decision alone proves only that decision.

| Case and trigger | Expected explanation and structured evidence | Authorized effect, recovery and repetition |
| --- | --- | --- |
| A01 All previous answers, selected philosophies, no charter question before upgrade | One optional governing capability, applicable yes, unreviewed, alignment complete. Older coverage stays visible. | Show the available binding without demanding an answer. No adoption on reread. |
| A02 A01 with a suitable Principles heading | Explain the source, edit costs and optional bind route. Preview one local governing reference. | After explicit selection and config approval bind that heading. Compare unchanged document bytes and filtered context lineage. A renamed anchor blocks proof until rebound. |
| A03 Decline A01 | History shows B1 decline and all view still shows available. Default and agent omit the offer. | Approve only the decisions extension and review batch. Clone, reinstall or change punctuation and verify no renewed offer. Reconsider explicitly. |
| A04 External-only work with a new tracker tool route | Explain candidate and missing qualification. Availability true, binding absent, dispatch blocked. | Preview selection only. Even with credentials, preserve manual exchange and zero reservations or remote calls. Separate binding and qualification precede any authorized operation. |
| A05 Skip 0.5 through 0.7 where old import is replaced twice | One current recommendation, both predecessors superseded in history. Show both required data steps in order. | Reject a missing second transition. With complete support, approve each conversion, verify preserved ids at each boundary and zero residual migration on replay. |
| A06 Older supported baseline pinned | Report newer CLI and unchanged profile digest. Candidate dependency blocked on baseline. | Preserve local overrides and pin. Only a separately approved baseline migration may change them. Test restored pin after rollback. |
| A07 Same CLI, API-only I1 becomes browser I2 | [Dashboard comparison](../configuration/engineering-context.design.md#dashboard-decision-before-edits) returns incomplete and interfaces.expectations before any edit. | Ask only for the gap. Check the answer-file preview and separately resolve omitted guidance. Reverting intent removes that trigger. |
| A08 New required review-owner question, no source | Show unanswered id in unresolved and explain dependent gate. | Refuse unattended missing input. Authorized scoped answer with supported source clears only that gap. |
| A09 Accepted value no longer allowed at question v2 | Answered, invalid, alignment incomplete. Show old source and replacement. | Preserve bytes until approved conversion. Contrast a compatible revision retaining a supported answer and a deferred choice becoming required. |
| A10 Editorial prompt edit | Exact input changed, semantic version and alignment stable. | Refuse pre-edit stale preview. Recompute without re-answering. Also test additive optional choice retaining the old value. |
| A11 Declined capability now has materially changed scope at revision 2 | One reopened item with reason and prior decline. | Approve new disposition only. Same-revision conflicting semantics instead blocks adoption pending corrected source. |
| A12 Deprecated active exporter | Explain actual usage, replacement, support limit and recommendation. Unused control excluded. | Acknowledgment suppresses optional reminder only. On removal refuse dependent export and offer checked replacement. |
| A13 Required schema conversion | Show migration-required, handler and affected gate. Quiet and decline cannot bypass. | Approve existing migration plan only. Verify preserved custom files and new reader. Interrupt and roll back before retry. Unrelated reads still work. |
| A14 Older reader meets newer review schema | Compatible reader reports incomplete newer coverage or legacy reader explicitly refuses. Never claim reviewed. | Prove no truncation through all old writers. Use compatible CLI or verified lossless reverse plan. Exclude unsafe writer pairs. |
| A15 Clean bootstrap with only current choices | No backlog. Show optional capabilities on explicit request. | Approve only listed init choices. Inspect setup manifest and scoped coverage. No automatic acceptance or old prompts. |
| A16 Adopted before history, partial setup | Origin evidence but unknown coverage. Explain current applicable choices and incomplete init. | Offer one alignment review. Resolve missing inputs before dependent work. Approve a subset and confirm sibling remains outstanding. |
| A17 Two contributors on different supported versions | Older tool sees newer lineage. No global last-version advancement. | After newer review reject older stale preview. Re-read on compatible build. Personal quiet choice changes no shared state. |
| A18 Branches decline and adopt same basis | Union shows conflicting tips with both sources. Evaluate-only sibling cannot decide. | Refuse silent merge. Recover omitted batch from parents, explicitly retain decline joining both tips, verify one effective decision in either merge order and no write on replay. |
| A19 Config write interrupted after adoption intent | History adopted, journal pending, verification unknown. | Refuse second writer. Resume exact plan once or roll back to original bytes. Inspect changed files before retry and reverify context. |
| A20 Package updated, skill stale | Show runtime, installed digest mismatch and loaded host unknown independently. | Authorize only managed refresh. Compare installed bytes. Require separate observation after reload before reporting active. |
| A21 Same label, different executable bytes | Report different-content against retained identity. No inherited proof. | Hold dependent changes until trusted distribution restored or requalified. Relocate identical bytes and recheck without reopening matching decisions. |
| A22 Independent pack update with two pins and omitted UI | Show selected subject delta, governing impact, untouched second pin and omitted UI. | Approve only selected lock changes. Inspect diff and effective lineage. Refuse override conflict or spoofed publisher. Repeat with CLI unchanged. |
| A23 WorkLogiq preset requested without enforcers | Show prepared selection, activation blocked, effective false. | Approve preparation only. Deny promotion until independent controls pass. Remove a verifier after promotion and observe degraded status. |
| A24 Checks-only, notifications off | No optional output, unrelated questions absent. Explicit assessment still available. | Confirm unchanged streams and exit codes. Negative compatibility control still refuses affected write. |
| A25 Only internal refactoring in candidate | Same semantic coverage and no adopter delta, new artifact identity. | Retain reviewed impact rationale in existing work. Compare package behavior and confirm no new declaration or prompt. |
| A26 Correct trivial typo with proposed mandatory migration service | Technical checks pass. REVIEW records disproportionate complexity, affected closure held. | Drop the service, retain focused regression and impact explanation. Recheck with independent verdict before CLOSE. No adopter write. |

Exercise the positive hint on human status with cheap known uncovered keys and a
settled sibling. Compare missing evidence, large history, host deduplication,
help, version, JSON-only config explain, redirected streams, CI, noninteractive,
agent, quiet and uninitialized controls. Capture open counts, bytes and elapsed
cost. Assert no unbounded scan. Inject unsupported schemas, cycles, duplicate ids,
oversized pages, malicious text, missing docs and a broken route into candidate
fixtures. Require qualification failure with reason and no execution. Independently
verify the supported matrix against actual packaged bytes before release.

## PLAN impact of the focused amendment

Proposed revisions only. The [existing graph](../../capabilities/skill/guided-workflows/execution/engineering-foundation/engineering-foundation.execution-plan.md#canonical-delivery-graph)
and all original slice records remain unchanged. Its reader can still return eng-01
as dependency-ready. That result cannot approve the amendment or authorize work.

| Owner in existing PLAN | Required amendment after approval |
| --- | --- |
| eng-01 through eng-08 | Keep existing integrity, exception, ownership and authoring boundaries. Reuse controlled effects and policy verification. Do not turn the docs helper into a general external command runner. |
| eng-09, eng-10 | Expose required controls separately from subject pins. A qualified pack or named enforcement profile alone cannot satisfy activation. |
| eng-11 to eng-13 | Maintain stable work and historical alias identity, including legacy receipts and uncertain references. Keep authority independent of routing and classification. |
| eng-14 | Deliver the offline association projection in both stores, including historical edges, unavailable evidence and local receipt observations. No provider installation prerequisite. |
| eng-15 | Keep eng-14. Establish the minimal typed route schema, explicit binding resolver and host trust checks for authorized reads before comparison and import. Use existing workflow configuration and controlled fixtures. Do not wait for eng-18 guided editing. |
| eng-16 | Keep eng-15. Replace a native provider client with verified delegated submission, explicit carriers, designated writer claims, independent readback and manual holds. Depend on the read boundary and stable ledger, never a future retry fix. |
| eng-17 | **Add eng-14 as a direct prerequisite.** Keep eng-04, eng-08, eng-09 and eng-11. An incomplete runtime projection is valid under genuine uncertainty. Shipping a unified reader that cannot inspect any association would leave its central claim untestable. No dependency on live exchange. |
| eng-18 | Retain eng-17 and eng-10. Add eng-15 for route editing. Limit preset work here to selection, checked preparation and explicit pending state. Refuse unsupported activation. |
| eng-19 | Preserve the existing compatibility cutover. Test legacy tracking choices and old marker aliases without restarting production or creating replacement issues. Do not require preset activation for retirement. |
| eng-20 | Keep existing prerequisites. Supply observable runtime confirmation enforcement and negative evidence across direct and resumed routes, independent of preset activation. |
| eng-21 | Keep eng-20, eng-12 and eng-14. Add eng-16 for end-to-end proof of required exchange receipts. This build dependency never makes exchange mandatory for local use. Prove current review, closure, policy integrity and explicit receipt requirements with positive and refusal controls. |
| eng-22 | Establish actual tool, bundle and loaded-host identities. No signing, admin changes or rollout. |
| Activation boundary after eng-18, eng-21 and eng-22 | Require a separately verifiable promotion and drift check before eng-23. eng-21 already brings eng-20. This keeps the lifecycle controls independently testable before promotion. Deferring all setup until enforcement would unnecessarily block general adoption. |
| eng-23 | Retain existing joins and require the activation boundary. Compare pending, qualified and degraded states on disposable copies. Replay designated writer recovery and offline uncertainty. Keep real administration, publication and downstream adoption separate. |

Keep the approval, graph, evidence objects and source digests intact. A later reviewed
successor must assess changed owners, preserve unaffected proof and bind any new approval
to exact revisions. The present amendment neither regenerates the packet nor claims
a successor operation has shipped.

A consumer rollout remains pending until these claims have actual scope-appropriate
evidence. A failure blocks the affected operation. Do not convert unrelated product
launches, administration or a particular pack release into prerequisites for local use.

## Consolidated DESIGN assessment

The following refinements take precedence over sequencing suggestions above for
a **future** PLAN. All amendments remain pending. The original acceptance, three
decisions, F01–F35, issue links, snapshot and 23 planned slices retain their
historical meaning. A graph check is no authority to start.

### Cost and safeguards

| Challenge | Decision and consequence |
| --- | --- |
| One new workflow for every concern? | Use existing work, external evidence or equivalent owner sections, including an inline no-impact rationale. Keep IDEA, TASK and DEFECT only. Use the legacy inventory to read prior stories without a second live work model. |
| Can guidance, readiness and configuration collapse into a checklist? | One scoped resolver joins capability declarations, supported answers, proposed surfaces and offline associations. Derive readiness. Keep unknown distinct from empty. A checklist cannot prove activation, present enforcement or a complete association set. Recheck affected evidence on changes. |
| Is every stage needed on a small correction? | Use proportional design and planning evidence under applicable policy, focused regression and the existing review record. Preserve direct and resumed VIBE confirmation, independent REVIEW and checked CLOSE wherever required. A trivial diff cannot waive a protected gate. |
| Can a provider SDK or task id simplify exchange? | Prefer a qualified selected tool or manual exchange. A provider-independent operation marker, durable reservation before dispatch and independent readback prevent duplicate effects after lost responses. Hold ambiguous outcomes. Release history never substitutes for this ledger. |
| Does every adopter need organizational infrastructure? | No service, AI, remote tracker, mandatory charter or WorkLogiq pack. Local CLI, existing documentation, selective pins and checks-only operation must work. Keep a public pack independent of private administration. Preserve full preset guarantees once requested. |
| Could a release number or log replace this design? | A number loses partial decisions. Logging every run causes noise and privacy risk. Use bounded declarations and only explicit material reviews. Load history on demand. No plugin language, automatic download, background polling or second migration engine. |

### Proposed delivery boundaries

Keep independently falsifiable outcomes, not a quota of slices. Document transport,
safe reading, destructive recovery, external dispatch and enforcement have different
failure or rollback tests. Combining them would require unsafe intermediate positives.
Consolidate definition work into the existing owners. Remove redundant ordering joins
only when reachability and explicit proof obligations survive.

1. Keep eng-01 through eng-08 as the integrity and ownership base. eng-02/03 can
   compare opaque evidence references before eng-09 supplies actual governing
   semantics. Replay with eng-17. eng-07/08 include declaration ownership, proportional
   guidance and no-impact alternatives. eng-22 can qualify identity in parallel
   with domain work after eng-01. Include packaged data delivery and exact byte
   comparison there. Starting with eng-01 is a delivery preference.
2. Keep eng-09/10 for governing resolution, independent pack comparison and
   versioned manifest compatibility. Keep eng-11 through eng-16 with the offline
   and delegation constraints above. Add eng-14 to eng-17. Deliver the common
   status and alignment evaluation, proposed intent, preserved config reads and
   compatibility refusals in eng-17. Before trusted verifiers ship, report unknown
   and refuse dependent positive gates. Wire and replay at eng-20, eng-21 and
   activation. No reverse dependency.
3. eng-18 adds eng-15 and owns all checked config editing including schema
   preservation, preparation and baseline recovery. No second questionnaire.
   For eng-19 replace the broad eng-18 dependency with eng-17, retaining eng-13/14.
   Put necessary legacy config compatibility checks before cutover, including
   safe writer refusal. If a writer cannot be isolated safely, hold cutover until
   it is qualified. Inventory and reader support precede coordinated retirement.
   Pack refresh and optional tool editing need not gate it.
4. Add one **release discovery** boundary after eng-17, eng-10 and eng-22.
   Validate cumulative declarations, unsupported history, skipped upgrades,
   projections, CLI/agent parity and bounded hints without a writer. Test on
   fixtures. Withhold any unsupported adoption offer. Add one **review persistence**
   boundary after discovery and eng-18. Prove writer compatibility, exact preview,
   migration, selective decisions, merge, downgrade refusal and recovery. Reuse
   owner verifiers. These split safe read-only delivery from the first shared
   mutation. Neither needs a slice per command, pack, notice or scenario.
5. Retain eng-20 and eng-21 with eng-16 feeding eng-21. Include actual change
   coverage and no-impact review in the existing verdict and closure. Preserve
   **activation** after eng-18, eng-21 and eng-22. This independently tests both
   promotion and loss of enforcement. It cannot depend on an optional review log.
6. For eng-23 the minimal direct joins here are eng-19, activation and review
   persistence. Verify transitive coverage of every earlier node and retain their
   explicit acceptance references. This gives 26 testable boundaries including
   activation. Requalify the final candidate after any cutover or rebuild. Exercise
   clean, older and partial Stavel copies, external-only and foreign minimal cases,
   both backends, stale skills and the full refusal matrix. Check the candidate's
   own declarations and release guidance. Keep live repository changes, publication,
   public pack release, hosted controls and downstream adoption separate.

### Successor bootstrap

A future PLAN must resolve who can safely install its successor. eng-03 itself
proposes the [atomic successor operation](../../capabilities/cli/work-management/evidence-continuity.design.md#successor-decision).
First demonstrate a qualifying existing path or obtain separate authorization
for a narrow reviewed precursor under the same TASK using supported planning and
evidence mechanisms that leave the active packet untouched. Scope it to the
missing capability and actual prerequisites. If neither is available, hold
selection and execution. Reconcile exact pins, authority and carried evidence
before activation. No hand-edited pointer or automatic credit for precursor work.
