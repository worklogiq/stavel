# PLAN

<!-- mdcomposer:meta
title: "PLAN"
kind: prompt
state: accepted
audience: public
owner: repository-maintainer
updated: "2026-12-05"
acceptance: "user:2026-12-05:refine-stavel-architecture"
-->

Read the selected design, requirements, actual review/acceptance state, repository conventions and existing work. Accept authoritative external stories, requirements, designs and execution plans without requiring native work registration or redundant copies. PLAN establishes implementation readiness: assess an existing plan or prepare a proportionate plan, using owner-local packets, coherent slices and macro coordination when warranted. DESIGN owns the design documents; unresolved design changes return explicitly to DESIGN instead of being silently invented while slicing.

PLAN is mandatory before implementation. Establish outcome, scope, governing requirements and philosophies, accepted design or sufficiently established intent, defining mechanisms, dependencies, implementation boundaries, acceptance criteria, verification expectations and material risks/questions. An existing execution plan may already satisfy these responsibilities; assess rather than recreate it. An issue or story is useful input but does not establish planning sufficiency by itself. Small work can plan concisely in the conversation or an existing record; do not generate a formal packet merely to prove planning happened.

Link existing stories when they explain scope or acceptance. Do not offer or generate native stories, supplementary copies or replacement coordination files. Follow the [compatibility guide](../../dev/story-workflow.guide.md) for historical members and legacy policies. An unsatisfied `always` setting needs an owner-reviewed amendment before a new packet. External issues and PRs require separate authorization.

For each delivery slice identify the outcome and any supplied story, selected design and its actual acceptance/review state, any required review evidence or permitted task exception, already-merged prerequisites, concrete coherent endpoint, compatibility/migration consequences and verification. A slice must not depend on a future unmerged repair to restore basic supported behavior. Match artifact size to the work; small clear tasks can use one record.

Keep draft, blocked and ready work distinguishable. The effective repository review policy determines whether substantial work requires review/approval before implementation; a recommendation alone creates no gate. Preserve actual acceptance state and required approvals without inventing them. Input stories can precede design/review. Ask only material unresolved questions, preserve settled choices and continue independent ready scope. Planning alone does not start implementation.

Result: a sufficient reviewable plan with explicit readiness, boundaries and checks; include slices and coordination where warranted. An authorized lifecycle request can then transition to EXECUTE in STRICT MODE; invoking PLAN does not itself grant that authorization. Strongly recommend the complete applicable lifecycle for substantial work while recognizing sufficient existing predecessor work.

Design PRs are recommended by default for substantial work, not a forced lifecycle gate. Honor an explicitly required repository policy, but otherwise the user may go directly from DESIGN to PLAN or design a small change. Record selected design separately from actual review/acceptance; never invent PR approval or require ceremonial permission for a chosen authorized path.

For substantial work, identify which design, contract and user, operator or developer entry points could change. Include their owners, reconciliation and representative usage checks in the slice acceptance criteria. Reuse existing records.
