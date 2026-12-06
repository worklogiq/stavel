# Structured execution responses

<!-- mdcomposer:meta
title: "Structured STRICT and VIBE execution responses"
kind: recon
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-06
acceptance: "user:2026-12-06:implement-structured-execution-responses"
-->

## December 6 implementation plan

Source: user:2026-12-06:implement-structured-execution-responses. The owner selected implementation of the archived-slice response structure discussed immediately before this instruction. The December 5 exploration below remains historical rationale; it no longer defines the current implementation boundary.

Plan: place the single canonical chat format in the already cataloged STRICT prompt; route source skill, EXECUTE and VIBE to it; link template navigation and retire the earlier competing candidate. Keep STATUS first with COMPLETE/PARTIAL/BLOCKED and explicit scope, changed files, implementation results, governing docs, actual checks, boundaries, tracking, deferred work and next action. Include slice-specific fields when relevant. Require it for replies covering code changes; requirements-only discussion can remain conversational. Do not add a runtime schema, config property, generated response file, tracker or adoption asset.

Acceptance: all selected entrypoints reach the same packaged definition; a complete relocated export retains working references; a fresh agent demonstrates the structure after a bounded code change without fabricated verification/tracking. Preserve existing policy/permissions and unrelated working changes. Run repository tests/checks, validate skill/export integrity and update this existing work item through supported operations. No stories, new verification file, real installed-skill update, commit or publication is selected.

Implementation and actual evidence are recorded at the end of this record. The canonical format is authoritative after the linked prompt changes; the original proposed envelope below is superseded.

## Initial exploration authority

Source: user:2026-12-05:explore-structured-execution-responses. The owner remembers using structured STRICT-mode output with a second chat agent directing execution. They requested comparison with MenuLogiq execution templates, identification of existing response templates, and initial template capture for improving Stavel skill responses in STRICT and VIBE.

This pass investigates and drafts a response contract. It does not enable a new response policy, implement CLI behavior, publish a skill, or alter existing execution evidence. The [guided-workflows feature](../../../../../product/capabilities/skill/guided-workflows/index.md) owns conversational lifecycle behavior; the [delivery workflow design](../../../../../product/capabilities/skill/guided-workflows/delivery-workflows.design.md) remains the current contract. Existing authorization and higher-priority host instructions govern any eventual use.

Confirmed cadence: the owner's follow-up, user:2026-12-05:structured-responses-after-code-changes, says: "Every time we change code. When we are just talking about requirements, it is not necessary, but if we actually modify code then we need to return in that format". This is an explicit reporting requirement for the proposed STRICT/EXECUTE/VIBE integration. Replies covering code changes must use the structured format; requirements-only discussion need not. The cadence is settled; exact template wording and portable implementation remain proposed.

## Initial source comparison (December 5)

Inspected MenuLogiq checkout: C:/Users/steve/Projects/menulogiq, commit e01c01e49a40e4565abed3bebae87ce36eb31c98. The eight source files below had no working-tree modifications. These were read as reference material, not activated as instructions for Stavel.

| MenuLogiq source | Observed responsibility |
| --- | --- |
| docs/internal/prompts/execution-strict-mode-c.prompt.md, sections 3, 4 and 9 | Embeds exact BLOCKED, OK and planning READY response shapes. Successful responses identify the slice, governing docs, public/schema/migration changes and TODOs. Blocked responses identify reasons, conflicting docs, questions and suggested doc updates. |
| docs/internal/templates/execution/execution-prompt.template.md | A copy/paste execution prompt, recon/implementation phases and step checklist; delegates final status structure to STRICT MODE C. |
| docs/internal/templates/execution/execution-slices.template.md | Initiative slice scope, dependencies and done criteria, including the child prompt's STATUS: OK. |
| docs/internal/templates/execution/macro-execution.template.md | Coordinates child prompt order and completion. |
| docs/internal/templates/execution/project-phase-status.template.md | Durable current phase/persona, evidence links, exit criteria and next steps; useful handoff context, but not a chat-response template. |
| docs/internal/prompts/execution-script-executor.prompt.md | Supports show status, next step, selected step and output STATUS commands. Requires the active prompt's response shape. Contains inconsistent instructions about editing checklist files versus maintaining them conversationally. |
| docs/internal/prompts/execution-script-guide.prompt.md | Explicit second-agent role: read the latest executor output and current prompt/tracker, then return a concise copy/paste continuation prompt. This is the closest source match to the owner's remembered workflow. |
| docs/internal/prompts/execution-script-author.prompt.md | Authors separately scoped prompts and their allowed final outputs; references the STRICT response patterns. |

No dedicated general response-template file was found among tracked response filenames or the inspected prompts/execution templates. The relevant response templates are embedded in the STRICT prompt. This bounded search is not a claim about every historical branch, scratch file or conversation.

| Stavel source | Present behavior and gap |
| --- | --- |
| [Execution-slice template](../../../../../templates/execution/execution-slice.template.md) | Scope, contract, steps and result for a durable slice document; no prescribed chat envelope. |
| [Verification template](../../../../../templates/execution/verification.template.md) | Requirement/evidence matrix, defining mechanisms, actual checks, limitations and next action; a durable evidence document rather than a chat response. |
| [STRICT prompt](../../../../../process/prompts/strict.prompt.md) | Requires COMPLETE, PARTIAL or BLOCKED and evidence at finish. Does not fix field names, order, scope identity or progress/handoff format. |
| [EXECUTE prompt](../../../../../process/prompts/execute.prompt.md) | Applies STRICT automatically and reports the same scoped outcomes; no shared chat template. |
| [VIBE prompt](../../../../../process/prompts/vibe.prompt.md) | Requires contemporaneous records, actual checks and handoff context; no prescribed response structure. |
| Source skill at skills/stavel/SKILL.md | Routes to selected mode prompts, with no response-template selection or separate guide role. |
| Explicit config/assets.catalog.json and config/artifacts.catalog.json | Include the current prompts and durable execution/verification templates. No execution-chat response asset or configurable response-template setting was found. |

## Superseded initial proposed contract

The [draft response template](../../../../../product/capabilities/skill/guided-workflows/structured-execution-response.template.md) uses stable labels so a person or another agent can read a pasted response without the entire original chat. This is a proposed Markdown convention, not a validated machine-readable protocol.

- Use one common envelope for direct STRICT, EXECUTE with STRICT fidelity, and VIBE. Identify the actual active scope and phase; VIBE can be exploring or planning without claiming implementation.
- Use structured reporting whenever a reply covers code changes, including an incomplete code-changing iteration. Requirements discussion and exploration without code changes can remain conversational. A compact report suits ongoing code work; use the evidence/handoff form at completion, a handoff or a material blocker. Preserve actual host requirements for questions and tool interactions.
- Preserve Stavel's existing final outcomes COMPLETE, PARTIAL and BLOCKED. IN_PROGRESS is proposed solely as a chat progress label, not a new persisted work, document or slice state. COMPLETE applies to the named scope only; completing a VIBE iteration does not close its initiative.
- Link canonical records and actual evidence. Preserve failed/unavailable checks, explicit non-goals and unresolved decisions. A stable response format cannot establish that a test ran or that requirements were met.
- Keep actionable questions separate from the next authorized action. Pause dependent work for a material blocker while continuing independent authorized scope. Missing routine detail alone does not imply BLOCKED.
- A second agent may suggest a continuation prompt from the report and its sources. Its output does not accept requirements, authorize execution or automatically close records. Stavel need not add an agent runtime/provider integration to support copy/paste coordination.

Carry forward MenuLogiq's explicit reporting structure and guide/executor handoff concept. Do not import its app-specific selector checks, tenant/domain invariants, OK vocabulary, blanket stop-on-ambiguity policy, or completion/archival inferred solely from a chat status. Preserve Stavel's current constitution, proportional records and supported packet/work operations.

## Original candidate integration slice

1. Review the draft against a successful slice, partially completed scope, material blocker, failed verification and a VIBE iteration that changes phases. Include a plain status question during ongoing work.
2. Promote an accepted generic template into the portable execution-template home. Link it from STRICT, EXECUTE and VIBE, the template indexes and source skill. Keep a single canonical format rather than copying it into three prompts.
3. If customization is selected, define one repository-editable response-template path with package fallback and existing safe-path/configuration conventions. No workflow.responses or similar configuration property is implemented or accepted by this recon. A separate guide prompt is an optional later addition.
4. Add the portable asset explicitly to the export catalog; include artifact catalog ownership only if it becomes a generated durable artifact. Do not introduce a new document kind or write a response file on every chat turn merely to support formatting.
5. Update origins and public skill guidance for the actual extraction. Build/export/relocate a complete skill and verify that template links resolve, private owner docs remain excluded, and overrides preserve existing files. Run the required repository checks for the implemented slice.
6. Observe actual agent sessions using the exported skill, including a second agent reading a report. Structural tests can prove packaging and routing; they cannot prove agent compliance or useful execution steering. Record actual host/version, observations and limitations.

## Initial tradeoffs and open design choices

Selected cadence: every reply covering code changes is structured; requirements-only discussion does not require it. Recommended detail level: compact progress for unfinished code work, with a fuller end-of-scope/handoff form. A full evidence report for every acknowledgment would add noise; final-only reporting would leave a directing agent without intermediate code-change state. JSON could support later automation but is not required for the owner's copy/paste workflow and needs a separately versioned schema if selected.

Still to settle during DESIGN: the exact editable-template override mechanism and whether to ship a separate execution-guide prompt. Do not reopen the selected code-change cadence as an unanswered question. These remaining choices do not block capturing the draft.

## Initial exploration verification and next action

Read the source prompts/templates and their current Stavel counterparts; verify MenuLogiq revision and source-file cleanliness; inspect effective Stavel configuration and existing capability work before registering this exploration. No native STRICT/VIBE agent-behavior trial was performed. The candidate template remains owner-local and absent from portable asset membership; current skill behavior and shipped 0.2.0 are unchanged.

Repository verification: npm run check passed with no diagnostics; formatting passed and the existing 40 lint-debt allowances remained unchanged. git diff --check passed. These validate the edited repository structure, not the proposed conversational behavior.

npm test also passed: 542 tests, 541 passed, zero failed, one skipped, duration 412517.3733 ms. Raw local output is .stavel/runtime/structured-execution-responses-test.log. This was the existing repository suite; no conversational compliance test was invented from template text.

Next: review the proposed format, then select a bounded DESIGN/implementation slice if authorized. Capability-owned work records retain actual phase and next action.

## December 6 implementation and evidence

The owner-selected archived-slice structure is now defined once in the [STRICT prompt](../../../../../process/prompts/strict.prompt.md#response-format). Its exact common fields are STATUS, Slice / scope, Files changed, Implementation results, Docs / contracts verified, Tests / commands and results, Guardrails / boundaries checked, Tracker / status updates, Deferred work / blockers and Next action. COMPLETE/PARTIAL/BLOCKED preserve Stavel's scoped result vocabulary. Incomplete code-changing work uses PARTIAL rather than a competing progress-only format.

Source skill, EXECUTE, VIBE and both template indexes route to that definition. The old owner-local candidate is deprecated and points there rather than duplicating the response contract. Canonical placement inside an existing cataloged prompt avoids a new adoption asset, artifact kind, generated file or configuration knob. Requirements-only discussion remains conversational; a short task can use terse field values. The format requires actual checks and explicitly supports absent tracking without manufacturing records or authority.

Archived comparison was extended to actual auth-boundary Slice01 final-response instructions, core-entity-tag-library Slice05, workflow-template-parameters Slice01 and service-oriented-express-runtime-split S3/S9. These require files/results/commands/boundary and tracking details rather than merely a generic outcome envelope. MenuLogiq's OK/BLOCKED vocabulary and unconditional stopping rules were not imported as new lifecycle/permission policy.

Complete export was physically relocated into an isolated temporary path. Actual Markdown link/fragment checks passed for the skill, three mode prompts and both template indexes. All 120 manifest-owned hashes verified; exported routing files match the selected source bytes, catalog data/membership is unchanged, and the private deprecated candidate is excluded. Report: .stavel/runtime/response-export-check.json. Its initial probe compared CRLF working bytes against the LF Git blob; corrected the harness to compare complete parsed catalog data, without changing the catalog or runtime. That observation is retained in response-export-first-attempt.json.

Skill-creator validation passed. Existing preservation audit passed for all 15 packet readers and 81 pinned references; baseline 1 is unchanged. No historical hash was refreshed, baseline migrated or actual installed skill replaced.

Fresh-agent trial: supplied the complete relocated skill and an isolated existing JavaScript flag library with accepted design and external request FLAGS-12. The agent read applicable guidance, recorded PLAN, reproduced string/rejection defects with 1 passing / 2 failing cases, implemented the bounded contract and reported 3 tests passing. It saved its final response verbatim; all ten canonical fields appear in order, including explicit unchanged scope and tracker not applicable. Only the expected library/test files changed inside the project; no native work/config/story artifacts were added. The parent inspected the actual source/tests and independently reran node --test: 3 passed, zero failed.

Independent source and trial-artifact reviews found no blocking issue. The observed response reports specific outcomes, actual checks, preservation boundaries and absence of tracking without fabricated synchronization. This is one VIBE completion sample, not proof of all hosts/modes or every PARTIAL/BLOCKED scenario. Auxiliary resolver-summary/Windows quoting failures remain in the action log and were not represented as implementation-test failures. Trial artifacts: C:/Users/steve/AppData/Local/Temp/stavel-response-trial-d2fa6b60d0a14873a01ee5e1a6fc7217, including trial-actions.md and final-response.md.

Final repository results and bounded completion are recorded below. Configurable response-template overrides and a separate directing-agent prompt remain outside this instruction; they are not prerequisites for the selected shared format.

Verification correction: the first repository check found that the SKILL Markdown link resolved in an exported layout but not in the source checkout. It now directs readers to the named section through the skill's normal literal packaged-path instruction. The original diagnostic is retained in .stavel/runtime/structured-response-integration-check-first.log; the corrected repository check passed. A fresh final export was relocated and its six routed files and 120 manifest hashes reverified; independent review confirmed the same canonical definition/routing. The fresh-agent trial predates only this link-syntax correction, not a response-contract change.

The first full suite reported 549 tests: 544 passed, four init-related failures and one skip. SKILL source was corrected during that run, while existing init fixtures cache matching managed bundle fingerprints. That mixed-source run is retained as structured-response-integration-test.log and is not final acceptance. All four failed cases passed unchanged against stable final source (four passes, 28 pattern skips; structured-response-init-rerun.log). A clean full run is being qualified with packaged-source fingerprints recorded before and after; assertions/timeouts remain unchanged.

The parent also independently reconstructed the original Boolean implementation in an isolated negative control and ran the trial's actual tests: one passed, two failed. The repaired project passed all three. Direct byte comparison verified its original AGENTS, design, request and unrelated note, and exact six-file inventory excluded new tracking/configuration artifacts. Report: .stavel/runtime/response-trial-independent-check.json, with retained negative-control/final logs. This strengthens the observed sample without claiming all host/status variants were exercised.

## Bounded completion and remaining test limitation

The frozen-source full run completed 549 tests: 546 passed, two init timing failures, one existing platform skip (475849.76 ms). Source fingerprint d8693854f1bd1fd6f654cd8efa232702312601b1ad161221658e97dcef886eb7 was identical before/after. The hook case's first init succeeded at 44622.7348 ms against 45 seconds; its following repeat returned null after the remaining roughly 30 seconds. The legacy preview returned null at 15021.1968 ms against 15 seconds. These are timing-limit results, not a fully green suite.

Both affected cases then passed in isolation with the same assertions/timeouts: two passes, 15 pattern skips, zero failures (93686.3551 ms). Logs: .stavel/runtime/structured-response-integration-test-clean.log and structured-response-init-isolated.log; fingerprint receipts are response-test-source-before.json and response-test-source-after.json. The earlier four-case stable rerun also passed. The [published-release evidence](../../../../../product/contracts/distribution/release-0-2-0-scoped-publication.verification.md) retains prior Windows repeat/preview timing failures; no underlying scheduling/performance fix is claimed here. Do not summarize the parallel full run as passing.

npm run check passed after the source-link correction: formatting clean, no diagnostics, the same 40 existing lint allowances. git diff --check, skill validation, relocated export integrity, existing pinned-evidence/baseline audit and independent response review passed. The selected response-format implementation is COMPLETE on that bounded evidence. Parallel init timing remains a broader verification limitation for future release qualification, not a change to the response contract or permission to waive checks.

The existing structured-execution-responses work item is closed through supported work operations with this record as evidence. Source changes remain local/uncommitted; no package publication, actual installed-skill refresh or reference-repository modification occurred. Refreshing the installed skill is a separately selected action. Next action for this scope: use the canonical format; any future override/provider/guide work needs its own selected scope.


## Archive placement

The configured archive rule requires completed delivery recon to reside in the archive. This record was moved with its stable work identity and source bytes retained by the checked recovery journal. The archive/reference mapping is AI-authored against user:2026-12-06:implement-structured-execution-responses; mechanical hash-checked application does not prove semantic selection correct. The active response contract remains the STRICT prompt.

Final archive verification: live historical links now sit under the required Historical context (archived) headings. npm run check passed with no diagnostics and unchanged 40 lint allowances (structured-response-archived-check-final.log). A fresh complete export was physically relocated to the trial root's archived relocated skill directory; all six routed files and 120 manifest hashes passed verification, with unchanged catalog membership and the private candidate excluded. Skill validation and git diff --check passed. The preservation audit again verified 15 packets and 81 pinned references without mismatches; baseline 1 remains unchanged. These final navigation/provenance corrections do not change the response contract or the full-suite timing limitation recorded above.
