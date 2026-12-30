# Work with Stavel day to day

<!-- mdcomposer:meta
title: "Work with Stavel day to day"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-28
-->

The [agent mode index](../internal/process/prompts/index.md) and [lifecycle](../internal/process/development-lifecycle.policy.md) define the workflow. Modes guide the agent; they are not feature-execution CLI subcommands. The CLI plan command prepares adoption/migration, whereas the agent PLAN workflow produces delivery slices.

## Begin with the selected repository

After [installation](installation.guide.md), use `stavel init --target /path/to/project` to check repository readiness and ensure explicitly selected or saved skills. The first invocation asks for unresolved host/project choices; use `--agent codex` or `--agent claude-code` to select a host directly and `--save-selection` to remember it. Ready repeats preserve setup. Stale skills require a deliberate [skill update](skill-installation.guide.md), while adopted pins remain unchanged.

Select the installed skill through your agent's supported interface, then request a workflow such as “Use Stavel EXPLORE to understand this change” or “Use Stavel PLAN for the accepted design.” Each session starts from the target's actual instructions, configuration and current work. A CLI report that skill bytes are ready does not prove the agent loaded them or completed a representative workflow.

## Capture, understand and deliver

Invoke the skill as `/stavel` in Claude Code, or `$stavel` / a selected `@stavel` skill mention in Codex. Follow it with the workflow and request. See [host invocation examples](skill-installation.guide.md#invoke-the-installed-skill).

| Activity | Result |
| --- | --- |
| IDEA | Preserve a thought and source in the configured ideas home, registered for later work. |
| TASK | Capture actionable outcomes and acceptance, or promote one existing idea while preserving its identity. |
| DEFECT | Record a reported mismatch and its source without starting investigation or filing a ticket. |
| PHILOSOPHY | Amend the relevant philosophy and indexes with its source, scope and enforcement limits. |
| EXPLORE or EXPERIMENT | Clarify requirements/code evidence, or test a bounded hypothesis/POC. |
| DESIGN | Record intended behavior, boundaries, mechanisms and unresolved choices. |
| PLAN | Create coherent slices, dependencies and checks from the selected design, using supplied stories when helpful. Native story output is retired. |
| EXECUTE | Implement ready authorized slices using STRICT MODE, verify and record actual results. |
| REVIEW | Assess actual work. A passing requested TASK review includes completion unless read-only. |

TASK and PHILOSOPHY are available agent workflows, matched case-insensitively. TASK also has a deterministic CLI capture/promotion interface; PHILOSOPHY remains agent guidance. Small changes may combine activities in one short record; a mode label never grants implementation, Git, issue-tracker or publication authority. VIBE combines applicable activities while retaining contemporaneous decisions and evidence.

## See current work

~~~sh
stavel status --target /path/to/project
stavel status --json --target /path/to/project
stavel work list --target /path/to/project
~~~

Human status groups open initiatives and ideas, showing declared state, next action, blockers and source paths. JSON includes the full records and source/configuration hashes. Completed/cancelled items remain counted and available in structured records. Following the linked evidence is still necessary to assess actual readiness.

For Markdown work, records live under the selected owner. For capability-backed work, the configured registry contains capability/status-file pointers only; it is not a second editable backlog. Capability records own lifecycle state, while execution slices own their actual results/checks. Status creates no persisted summary, changes no lifecycle state and never prompts. Missing/invalid sources fail distinctly from a valid empty registry.

## Capture a thought

In an adopted repository with a configured capability:

~~~sh
stavel idea "Remember this improvement" --capability CAPABILITY_ID --preview
stavel idea "Remember this improvement" --capability CAPABILITY_ID --request-id MY_REQUEST_ID
~~~

Replace CAPABILITY_ID with an existing configured owner. An agent can resolve the proper owner from current context; ambiguity is reported rather than inventing a product feature. The preview writes nothing. A stable request ID makes a matching retry preserve the original capture; conflicting retry input refuses.

IDEA does not accept a design, generate stories or start implementation. Capture uses the selected work store and an unambiguous owner. A capability-backed store requires a valid registry. It does not silently bootstrap a missing setup.

## Capture actionable work or amend a principle

Ask the skill to use TASK with the original request, intended outcome and acceptance criteria. The shell equivalent is stavel task --input task.json --preview, followed by the same command without --preview to capture the selected task. The input contains text, outcome, a nonempty acceptance array, source, a stable requestId and the existing capabilityId/ownerId when needed. It uses the configured tasks home, normally docs/internal/tasks, and the editable [task template](../internal/templates/execution/task.template.md). Registration does not start execution.

To promote an existing idea, use stavel task promote --input promotion.json to review a plan, then add --apply to apply it. The input identifies capabilityId, itemId, outcome, acceptance and source. Promotion preserves the original idea record and registered ID, and links the actionable record; it does not create another backlog item.

Ask for PHILOSOPHY followed by the principle to change. The [PHILOSOPHY prompt](../internal/process/prompts/philosophy.prompt.md) guides amendments to existing owners, relevant indexes, application-specific profile choices and portable export membership. Review actual document changes and checks; the mode does not implicitly authorize code changes.

## Finish a native TASK

Ask “Review this TASK” to compare each acceptance criterion and applicable philosophy with actual results. A pass marks it done right away. If a check failed or an important requirement is unverified, the agent explains the gap and leaves the TASK open. Ask for a read-only review to leave the record unchanged either way.

Ask “Mark this TASK done” or run `stavel work complete --id TASK_ID` to finish locally without another prompt. Failed, skipped and unknown checks remain visible. A dependent task still needs real prerequisites. Neither route closes a remote issue.

For inspection use `stavel work review --id TASK_ID`. For scripts, previews and retries see [native TASK completion](framework-cli.contract.md#native-task-completion).

## Optional external tracking

The agent asks about external tracking on the first IDEA/TASK use unless an existing policy answers it. Missing policy leaves that choice unresolved and causes no external effects; an explicit disabled policy settles it. Shell idea/task capture stays local and does not contact a provider. The separate [issue tracking workflow](../internal/dev/issue-tracking.guide.md) prepares a reviewable draft, uses editable templates, and requires explicit scoped creation authority through a host-provided transport. Provider credentials stay outside repository documents. External issue references use their own metadata field; the local work tracker retains its repository-path meaning.

## Plan and execute with evidence

Ask the agent to use DESIGN/PLAN/EXECUTE for the selected scope. Reuse supplied stories and keep original historical evidence as described in the [story guide](../internal/dev/story-workflow.guide.md).

Use supported packet and work operations for source state changes. Verify actual acceptance before closing a packet. A packet reader's local dependency eligibility is not proof of semantic readiness, selected product choices, integrated prerequisites or external authority. Preserve open decisions and contrary evidence; do not infer completion from file presence, inactivity or checkboxes.
