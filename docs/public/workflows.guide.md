# Work with Stavel day to day

<!-- mdcomposer:meta
title: "Work with Stavel day to day"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-02
-->

The [agent mode index](../internal/process/prompts/index.md) and [lifecycle](../internal/process/development-lifecycle.policy.md) define the workflow. Modes guide the agent; they are not feature-execution CLI subcommands. The CLI plan command prepares adoption/migration, whereas the agent PLAN workflow produces delivery slices.

## Begin with the selected repository

After [installation](installation.guide.md), use `stavel init --target /path/to/project` to check repository readiness and ensure explicitly selected or saved skills. The first invocation asks for unresolved host/project choices; use `--agent codex` or `--agent claude-code` to select a host directly and `--save-selection` to remember it. Ready repeats preserve setup. Stale skills require a deliberate [skill update](skill-installation.guide.md), while adopted pins remain unchanged.

Select the installed skill through your agent's supported interface, then request a workflow such as “Use Stavel EXPLORE to understand this change” or “Use Stavel PLAN for the accepted design.” Each session starts from the target's actual instructions, configuration and current work. A CLI report that skill bytes are ready does not prove the agent loaded them or completed a representative workflow.

## Capture, understand and deliver

| Activity | Result |
| --- | --- |
| IDEA | Preserve a thought and source in an owner-local record, registered for later work. |
| EXPLORE or EXPERIMENT | Clarify requirements/code evidence, or test a bounded hypothesis/POC. |
| DESIGN | Record intended behavior, boundaries, mechanisms and unresolved choices. |
| PLAN | Create coherent slices, dependencies and checks from the selected design, with optional local stories. |
| EXECUTE | Implement ready authorized slices using STRICT MODE, verify and record actual results. |
| REVIEW | Assess evidence and reconcile closure/handoff. CLOSE describes that outcome. |

TASK is still proposed. The [README diagram](../../README.md#recommended-workflow) marks it with a dashed entry. Small changes may combine activities in one short record; a mode label never grants implementation, Git, issue-tracker or publication authority. VIBE combines applicable activities while retaining contemporaneous decisions and evidence.

## See current work

~~~sh
stavel status --target /path/to/project
stavel status --json --target /path/to/project
stavel work list --target /path/to/project
~~~

Human status groups open initiatives and ideas, showing declared state, next action, blockers and source paths. JSON includes the full records and source/configuration hashes. Completed/cancelled items remain counted and available in structured records. Following the linked evidence is still necessary to assess actual readiness.

The configured registry contains capability/status-file pointers only; it is not a second editable backlog. Capability records own lifecycle state, while execution slices own their actual results/checks. Status creates no persisted summary, changes no lifecycle state and never prompts. Missing/invalid sources fail distinctly from a valid empty registry.

## Capture a thought

In an adopted repository with a configured capability:

~~~sh
stavel idea "Remember this improvement" --capability CAPABILITY_ID --preview
stavel idea "Remember this improvement" --capability CAPABILITY_ID --request-id MY_REQUEST_ID
~~~

Replace CAPABILITY_ID with an existing configured owner. An agent can resolve the proper owner from current context; ambiguity is reported rather than inventing a product feature. The preview writes nothing. A stable request ID makes a matching retry preserve the original capture; conflicting retry input refuses.

IDEA does not accept a design, generate stories or start implementation. Capture requires adopted configuration and a valid work registry; it does not silently bootstrap a missing setup.

## Plan and execute with evidence

Ask the agent to use DESIGN/PLAN/EXECUTE for the selected scope. PLAN asks whether to generate local story documents unless an applicable answer or always/never policy already exists. A story output does not create an external tracker issue. The editable repository template and exact behavior are described in the [story guide](../internal/dev/story-workflow.guide.md).

Use supported packet/work operations for source state changes and actual checks/review to close work. A packet reader's local dependency eligibility is not proof of semantic readiness, selected product choices, integrated prerequisites or external authority. Preserve open decisions and contrary evidence; do not infer completion from file presence, inactivity or checkboxes.
