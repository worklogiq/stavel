# Stories during discovery and planning

<!-- mdcomposer:meta
title: "Stories during discovery and planning"
kind: guide
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-12-27
acceptance: "user:2026-12-06:resolve-architecture-and-continue"
-->

## Supplied stories

Use an existing story, ticket, epic, issue or Markdown file wherever it helps explain the work. A filename alone cannot establish whether Stavel generated a document. Keep the source, identity and acceptance criteria available throughout EXPLORE, DESIGN, PLAN and STRICT execution. Link the source from the accountable record when useful. Check the actual design, plan and evidence before relying on them.

Stavel has retired native story generation and maintenance, including supplementary files. Do not offer a generation choice, render a replacement or create another coordination document for this purpose. A supplied story can remain external. If the owner explicitly requests native capture, agree on its classification, preserve the external identity and use the supported capture operation once. External changes require separate authorization.

## Repository policy

New configurations omit story output choices. Read existing `workflow.stories` values for compatibility. Preserve the original settings and their provenance.

| Prior selection | Handling |
| --- | --- |
| `ask`, `ask-when-relevant` or `never` | Explain retirement when relevant. Continue without a generation question. |
| `always` | Report the unsatisfied expectation. Pause affected packet creation until the owner reviews and amends the policy. Other work can continue. |

An old preview cannot authorize a new story write. For an interrupted operation, inspect the original journal and use checked recovery or rollback. Check the active CLI and installed skill versions before resuming.

## Repository-owned template

Preserve earlier seeds, overrides and local edits. Stavel no longer distributes or restores a story template. A missing retired template does not block unrelated work. Report a missing historical input separately when evidence depends on it.

## Historical evidence

Keep existing packet members, source references and original criteria readable. Preserve links to the relevant slices and verify their actual outcomes. A new packet retains an empty `stories` array for compatibility. Retirement alone does not complete work or authorize migration, deletion or conversion.

Before moving an old member, inspect inbound and outbound references, unique commitments, decisions and evidence. Resolve conflicts with the owner. Use checked packet archival to preserve linked members together. Never detach an open member or rewrite its content to imply completion.
