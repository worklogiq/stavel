# Consolidated engineering foundation: Macro execution tracker

<!-- mdcomposer:meta
title: "Consolidated engineering foundation: Macro execution"
kind: macro-execution
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-27
-->



## Accepted scope

Link the initiative plan, accepted design/review and applicable requirements. A tracker does not authorize implementation or publish acceptance.

## Slice index and dependencies

| Slice | Coherent endpoint | Dependencies |
| --- | --- | --- |
| [eng-01](<eng-01.execution-slice.md>) | Installed and source docs commands can report large successful and failing previews intact. Generation semantics stay unchanged. | None declared |
| [eng-02](<eng-02.execution-slice.md>) | An operator can distinguish representation candidates from changed obligations without touching the packet. | [eng-01](<eng-01.execution-slice.md>) |
| [eng-05](<eng-05.execution-slice.md>) | All writers agree on field meaning and refuse lossy edits without requiring a dependency upgrade. | [eng-01](<eng-01.execution-slice.md>) |
| [eng-22](<eng-22.execution-slice.md>) | A user can distinguish verified installed bytes, stale guidance and unknown active host state. Windows startup failures identify their actual boundary. | [eng-01](<eng-01.execution-slice.md>) |
| [eng-03](<eng-03.execution-slice.md>) | One active selection survives recovery. Missing original proof requires fresh qualification with an attributable new decision. | [eng-02](<eng-02.execution-slice.md>) |
| [eng-04](<eng-04.execution-slice.md>) | No entry route can rely on a prohibited or unverifiable design-review exception. Preserve historical inspection. | [eng-02](<eng-02.execution-slice.md>) |
| [eng-06](<eng-06.execution-slice.md>) | A clean projection is independently reproducible and unsafe previews cannot be applied. | [eng-05](<eng-05.execution-slice.md>) |
| [eng-07](<eng-07.execution-slice.md>) | Physical and mapped declarations produce equivalent ownership and derived gaps in separate project scopes. | [eng-05](<eng-05.execution-slice.md>) |
| [eng-08](<eng-08.execution-slice.md>) | A single requested output cannot hide missing roles. A sufficient design needs no delivery IDs. | [eng-06](<eng-06.execution-slice.md>), [eng-07](<eng-07.execution-slice.md>) |
| [eng-09](<eng-09.execution-slice.md>) | The same clean checkout yields different applicable rules for API and first-dashboard requests before edits. | [eng-07](<eng-07.execution-slice.md>) |
| [eng-11](<eng-11.execution-slice.md>) | One promoted IDEA retains original capture, associations and history under the same identity in both stores (#26). | [eng-07](<eng-07.execution-slice.md>) |
| [eng-10](<eng-10.execution-slice.md>) | A selective refresh changes only reviewed managed content and pins. Offline status distinguishes known local integrity from upstream freshness. | [eng-09](<eng-09.execution-slice.md>), [eng-05](<eng-05.execution-slice.md>) |
| [eng-12](<eng-12.execution-slice.md>) | A defect may be reported incomplete, resolved only against current proof and reopened without losing the original report (#23). | [eng-11](<eng-11.execution-slice.md>), [eng-03](<eng-03.execution-slice.md>) |
| [eng-13](<eng-13.execution-slice.md>) | Retirement impact can be reviewed without changing an authored source or duplicating an existing task. | [eng-11](<eng-11.execution-slice.md>), [eng-03](<eng-03.execution-slice.md>), [eng-07](<eng-07.execution-slice.md>) |
| [eng-14](<eng-14.execution-slice.md>) | Offline queries explain external authority and uncertainty with no provider access (#24). | [eng-13](<eng-13.execution-slice.md>), [eng-12](<eng-12.execution-slice.md>) |
| [eng-15](<eng-15.execution-slice.md>) | Reviewed imports atomically capture or associate selected items without remote writes (#25). | [eng-14](<eng-14.execution-slice.md>) |
| [eng-17](<eng-17.execution-slice.md>) | Human and JSON views explain the same blockers and next action. An empty project may author its first design while execution stays unavailable. | [eng-04](<eng-04.execution-slice.md>), [eng-08](<eng-08.execution-slice.md>), [eng-09](<eng-09.execution-slice.md>), [eng-11](<eng-11.execution-slice.md>), [eng-14](<eng-14.execution-slice.md>) |
| [eng-16](<eng-16.execution-slice.md>) | A lost response leaves a recoverable pending operation. Replaying confirmed work creates no duplicate issue (#27). | [eng-15](<eng-15.execution-slice.md>) |
| [eng-18](<eng-18.execution-slice.md>) | A fresh public CLI, checks-only library and foreign monorepo can each set up and edit their choices without private sources. | [eng-17](<eng-17.execution-slice.md>), [eng-10](<eng-10.execution-slice.md>), [eng-15](<eng-15.execution-slice.md>) |
| [eng-19](<eng-19.execution-slice.md>) | No current route offers or creates native stories. Explicit incompatible legacy policy is actionable and preserved. | [eng-13](<eng-13.execution-slice.md>), [eng-14](<eng-14.execution-slice.md>), [eng-17](<eng-17.execution-slice.md>) |
| [eng-20](<eng-20.execution-slice.md>) | A fresh direct EXECUTE with tracking off reaches the same confirmation decision as resumed VIBE and unattended checks. | [eng-17](<eng-17.execution-slice.md>), [eng-03](<eng-03.execution-slice.md>), [eng-04](<eng-04.execution-slice.md>) |
| [release-discovery](<release-discovery.execution-slice.md>) | An unassisted operator can discover current obligations offline without a startup hint or stored review. | [eng-17](<eng-17.execution-slice.md>), [eng-10](<eng-10.execution-slice.md>), [eng-22](<eng-22.execution-slice.md>) |
| [eng-21](<eng-21.execution-slice.md>) | A green candidate can fail meaningful review. Closure cannot rely on a stale verdict or a proposed status alone. | [eng-20](<eng-20.execution-slice.md>), [eng-12](<eng-12.execution-slice.md>), [eng-14](<eng-14.execution-slice.md>), [eng-16](<eng-16.execution-slice.md>) |
| [review-persistence](<review-persistence.execution-slice.md>) | Authorized decisions survive clones and interrupts without changing unrelated policy or granting an effect. | [release-discovery](<release-discovery.execution-slice.md>), [eng-18](<eng-18.execution-slice.md>) |
| [activation](<activation.execution-slice.md>) | Prepared, blocked, effective and degraded states are independently observable. Real repository protection stays outside fixture work. | [eng-18](<eng-18.execution-slice.md>), [eng-21](<eng-21.execution-slice.md>), [eng-22](<eng-22.execution-slice.md>) |
| [eng-23](<eng-23.execution-slice.md>) | An independent reviewer can reproduce the local adoption decision and residual gaps from the same candidate without credentials or consumer writes. | [eng-19](<eng-19.execution-slice.md>), [activation](<activation.execution-slice.md>), [review-persistence](<review-persistence.execution-slice.md>) |

Read actual slice status at its owner. This is a navigation/dependency projection, not a second independently edited completion ledger.

## Closure and archive

Verify the complete packet against acceptance and philosophies before PR preparation. Retain failed evidence and archive the whole closed packet under the configured owner-relative mirror. Do not archive incomplete work.

<!-- stavel:generated execution-tracker -->
Derived from canonical slice execution blocks.

| Slice | Status |
| --- | --- |
| [eng-01](eng-01.execution-slice.md) | complete |
| [eng-02](eng-02.execution-slice.md) | complete |
| [eng-05](eng-05.execution-slice.md) | complete |
| [eng-22](eng-22.execution-slice.md) | complete |
| [eng-03](eng-03.execution-slice.md) | complete |
| [eng-04](eng-04.execution-slice.md) | complete |
| [eng-06](eng-06.execution-slice.md) | complete |
| [eng-07](eng-07.execution-slice.md) | complete |
| [eng-08](eng-08.execution-slice.md) | complete |
| [eng-09](eng-09.execution-slice.md) | complete |
| [eng-11](eng-11.execution-slice.md) | complete |
| [eng-10](eng-10.execution-slice.md) | complete |
| [eng-12](eng-12.execution-slice.md) | complete |
| [eng-13](eng-13.execution-slice.md) | complete |
| [eng-14](eng-14.execution-slice.md) | complete |
| [eng-15](eng-15.execution-slice.md) | complete |
| [eng-17](eng-17.execution-slice.md) | complete |
| [eng-16](eng-16.execution-slice.md) | complete |
| [eng-18](eng-18.execution-slice.md) | complete |
| [eng-19](eng-19.execution-slice.md) | complete |
| [eng-20](eng-20.execution-slice.md) | complete |
| [release-discovery](release-discovery.execution-slice.md) | complete |
| [eng-21](eng-21.execution-slice.md) | complete |
| [review-persistence](review-persistence.execution-slice.md) | complete |
| [activation](activation.execution-slice.md) | complete |
| [eng-23](eng-23.execution-slice.md) | complete |
<!-- /stavel:generated execution-tracker -->
