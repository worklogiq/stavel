# IDEA

<!-- mdcomposer:meta
title: "IDEA"
kind: prompt
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-11-27
acceptance: "user:2026-11-27:execute-idea-and-guard-designs"
-->

Capture a short thought without starting exploration, design or implementation. Preserve the user's original text and source; infer the existing feature/capability owner from accepted mappings and current work, asking only if placement is genuinely ambiguous.

Use the packaged idea command with the selected target/capability, optional title and stable request ID for retries. It uses the shared checked capture operation to write one small recon record and register the idea in the capability-owned work file. The work registry remains pointers only. Preview/dry-run writes nothing; do not silently initialize a missing adopted setup or overwrite custom mode vocabularies.

Return the idea ID and record link. No story questionnaire, design packet, implementation or automatic phase promotion is part of capture. Later EXPLORE/DESIGN/PLAN work retains the work identity and original idea source. IDEA grants no Git, publication, dependency installation or external-message authority.

Use the configured idea home: documentation.ownershipRoots.ideas provides the shared repository-relative directory, defaulting to docs/internal/ideas for new default-profile adoptions. Explicit workflow.ideas.directory keeps owner-relative placement. Keep capability/feature ownership in the record and capability status file; never relocate existing captures just because a tool default changed.

Follow the [optional issue tracking guide](../../dev/issue-tracking.guide.md): ask on first use unless already answered, distinguish unanswered from explicitly disabled, and keep shell capture local. Prepare a separate reviewed draft before any explicitly authorized host transport creates an issue. Preserve uncertain receipt evidence instead of replaying creation.
