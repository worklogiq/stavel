# First-install feedback: Stavel 0.1.0 on Windows with Claude Code

<!-- mdcomposer:meta
title: "First-install feedback: Stavel 0.1.0 on Windows with Claude Code: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-03
-->



## Triage

Captured on 2026-12-02 (America/Chicago) as first-install field feedback, with CLI accountability across inspection, planning, application/recovery, checking and help. The original report below is preserved as supplied, with presentation line breaks normalized. This is a draft intake record, not reproduced verification, accepted requirements or an implementation plan. Priorities below are proposed triage judgments.

| Finding | Proposed priority and owner | Investigation or decision needed |
| --- | --- | --- |
| 1. Large working-folder scan crashes | Blocker; [inspection](../product/capabilities/cli/inspection/inspection.design.md) | Attach this evidence to the [existing large-scan idea](idea-gracefully-handle-ignored-directories-and-large-cf2eb687749a.recon.md). Reproduce with a bounded synthetic ignored tree; compare full folder and committed-files-only input. Isolate the immediate stack error and later null-data error separately before choosing traversal, Git inventory, progress or diagnostic changes. |
| 2. Plan target binding and recovery gap | High; [application/recovery](../product/capabilities/cli/migration/migration.design.md), with [help](../product/capabilities/cli/help/help.design.md) | Clarify root binding in help as the smallest candidate improvement. Retargeting is a separate design choice requiring input/hash, destination and journal safety analysis. The reported manual copy leaves the real target without the copy's rollback journal; do not describe that workaround as a supported recovery path. |
| 3. Conditional questions discovered only at refusal | High; [inspection/questions](../product/capabilities/cli/inspection/inspection.design.md), with [planning](../product/capabilities/cli/planning/planning.design.md) | Re-run the mapped taxonomy/lifecycle selections through questions, then questions with answers, then plan. The reporter did not test questions --answers FILE. Determine whether iterative question discovery works and how dependent questions should be exposed. |
| 4. Free-text commit convention contradicts structured defaults | High; [planning/alignment](../product/capabilities/cli/planning/planning.design.md), with the [configuration contract](../dev/configuration.contract.md) | Preserve the explicit Build NNNN preference as evidence. Inspect answer precedence and how structured commit choices are presented/aligned; decide how to expose conflicts without claiming arbitrary prose can be interpreted deterministically. |
| 5. Existing link failures read as failed adoption | Medium; [checking](../product/capabilities/cli/checking/checking.design.md) | Reproduce with pre-existing broken links and clean generated files. Evaluate baseline/delta checking or clearer attribution as proposals while retaining visibility of repository-wide failures. |
| 6. --version refuses | Low; [help/discovery](../product/capabilities/cli/help/help.design.md) | Verify the published-package invocation and define expected version output and exit behavior. |
| 7. Contextual help emits JSON without --json | Low; [help/discovery](../product/capabilities/cli/help/help.design.md) | Compare help --target ., plain --help and explicit --json; decide the readable contextual-help contract. |
| 8. Answers-file schema is difficult to find | Medium; [inspection/questions](../product/capabilities/cli/inspection/inspection.design.md), with [help](../product/capabilities/cli/help/help.design.md) | Verify available documentation and consider linking the [answers/configuration contract](../dev/configuration.contract.md) and a minimal example from questions output. The claim that this is the only documentation remains reporter-supplied. |

The immediate investigation should use the existing large-scan work identity rather than opening a duplicate scan implementation item. This report remains the shared source for all eight findings; split independently selected work later and link back here.

## Evidence boundaries and positive feedback

The reporter supplied Windows/Node/npm/Claude versions, repository sizes, exact errors, the 14 min 12 s failed run, the 3.6 s committed-only comparison, eight pre-existing link errors and the 106-file manual-copy workaround. The affected repository, raw logs, answers file and generated plan were not provided here. No fresh reproduction on that repository or verification of the published package was performed during capture. Recursive traversal and missing ignore handling are hypotheses from the report, and the suggested fixes remain alternatives.

Retain the reported successes when investigating: clean installation, immediate Claude skill discovery, successful skill preview/inspection, fast normal-sized planning/application, create-only operations, and understandable journals and structural-verification limits. The report's claim that installation ran no code is preserved as the reporter's wording, not independently certified by this record.

The source's final question about a shareable page or GitHub is part of the supplied feedback. This capture creates a repository record; publication or issue filing is a separate action.

## Owner follow-up: Claude skill behavior and affected commands

Source: user:2026-12-02:claude-feedback-closure-and-invocation:host-confirmation. The owner explicitly confirmed that the published Stavel skill was invoked in Claude, its bundled references were read and its bundled CLI was run. Only this published Stavel skill was installed in Claude; no competing same-name copy was present. This extends the original installation/discovery evidence without rewriting the capture below. The owner also reports that doctor and init were not workable on the real repository because of the stack overflow and believes Claude used the documentation to work around it. Keep successful skill loading separate from those command failures. See the host acceptance review (archived; see historical context).

## Original idea

<pre>First-install report: stavel 0.1.0 on Windows with Claude Code
Environment: Windows 11 (10.0.26300), Node 24.16.0, npm 11.13.0, Claude Code (VS Code extension). Installed with npm install --global @worklogiq/stavel@0.1.0. Target repo: an existing Python research project with 3,447 tracked files. Its working folder holds about 295,000 files and about 160 GB, almost all of it under a gitignored state/ directory.

What worked well
Clean global install. No lifecycle scripts and no dependencies, so the install ran no code.
Skill install. skills install --agent claude-code --scope user wrote 115 files, skills inspect reported it ready, and Claude Code listed the stavel skill straight away without a restart. --preview before applying worked as expected.
Plan and apply on a normal-sized repo. questions, then plan, then apply took seconds. Every operation was a create, and the journal and the "this proves structure, not semantics" notes were clear.
Issues
1. inspect and questions crash on large working folders (blocker).

On the real repo, both fail at once with Refused: Maximum call stack size exceeded.
With node --stack-size=65500 they run for 14 min 12 s at full CPU, then fail with Refused: The "data" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received null.
On a copy holding only the committed files (git archive HEAD), the same questions finishes in 3.6 s.
The walk looks recursive and doesn't honour .gitignore. Suggestions:
walk iteratively, or list files with git ls-files
skip ignored paths
show progress
name the file involved when a "Refused:" error comes from inside the scan
2. apply --plan won't apply to a different --target.

The help shows apply --plan FILE &#91;--target PATH&#93;, but a plan built on the copy failed against the real repo with --target conflicts with the plan repository.
The workaround was to apply to the copy and copy the 106 files over by hand. That leaves the recovery journal attached to the copy, so migrate rollback can't be used on the real repo.
Either allow retargeting after checking hashes, or make the help text say a plan is tied to one folder.
3. Follow-up questions only show up when plan refuses.

Answering documentation.taxonomy: mapped and documentation.lifecycle: mapped-legacy led plan to refuse with configuration.documentation.roots, ownership, configuration.documentation.states, lifecycleMappings unresolved.
None of those appeared in the earlier questions output.
(questions --answers FILE may surface them; we didn't try it.)
Either way, listing conditional follow-ups next to the option that triggers them would help.
4. Free-text answers and structured settings can disagree silently.

The workflow.review answer said commits use an existing Build NNNN: summary style.
With useDefaults: true, configuration.workflow.commits was still recorded as conventional, and nothing warned about the mismatch.
5. check fails right after adopt because of existing docs.

Straight after an adopt, check returned ok: false with 8 markdown-links errors.
All 8 were in files that existed before adoption; stavel's own files were clean.
For adopt mode, a baseline or "only check files stavel added or changed" option would stop this reading as a broken install.
Minor
stavel --version gives Refused: unknown command: --version.
stavel help --target . prints JSON (the artifact catalog) even without --json, while plain stavel --help prints readable text.
The answers-file format (answers / useDefaults / alignment) is only documented in the bundled configuration.contract.md. The questions output doesn't link to it.
In this repo I worked around these by building the plan on a committed-files-only copy and copying the result over. Want this as a shareable page, or should I file it on GitHub once gh is logged in?</pre>

## Source

user:2026-12-02:first-install-report-windows-claude-code

Captured: 2026-12-03T03:01:36.529Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-first-install-feedback-stavel-0-1-0-on-windows-w-f0fc62e75fff",
  "title": "First-install feedback: Stavel 0.1.0 on Windows with Claude Code",
  "originalText": "First-install report: stavel 0.1.0 on Windows with Claude Code\nEnvironment: Windows 11 (10.0.26300), Node 24.16.0, npm 11.13.0, Claude Code (VS Code extension). Installed with npm install --global @worklogiq/stavel@0.1.0. Target repo: an existing Python research project with 3,447 tracked files. Its working folder holds about 295,000 files and about 160 GB, almost all of it under a gitignored state/ directory.\n\nWhat worked well\nClean global install. No lifecycle scripts and no dependencies, so the install ran no code.\nSkill install. skills install --agent claude-code --scope user wrote 115 files, skills inspect reported it ready, and Claude Code listed the stavel skill straight away without a restart. --preview before applying worked as expected.\nPlan and apply on a normal-sized repo. questions, then plan, then apply took seconds. Every operation was a create, and the journal and the \"this proves structure, not semantics\" notes were clear.\nIssues\n1. inspect and questions crash on large working folders (blocker).\n\nOn the real repo, both fail at once with Refused: Maximum call stack size exceeded.\nWith node --stack-size=65500 they run for 14 min 12 s at full CPU, then fail with Refused: The \"data\" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received null.\nOn a copy holding only the committed files (git archive HEAD), the same questions finishes in 3.6 s.\nThe walk looks recursive and doesn't honour .gitignore. Suggestions:\nwalk iteratively, or list files with git ls-files\nskip ignored paths\nshow progress\nname the file involved when a \"Refused:\" error comes from inside the scan\n2. apply --plan won't apply to a different --target.\n\nThe help shows apply --plan FILE [--target PATH], but a plan built on the copy failed against the real repo with --target conflicts with the plan repository.\nThe workaround was to apply to the copy and copy the 106 files over by hand. That leaves the recovery journal attached to the copy, so migrate rollback can't be used on the real repo.\nEither allow retargeting after checking hashes, or make the help text say a plan is tied to one folder.\n3. Follow-up questions only show up when plan refuses.\n\nAnswering documentation.taxonomy: mapped and documentation.lifecycle: mapped-legacy led plan to refuse with configuration.documentation.roots, ownership, configuration.documentation.states, lifecycleMappings unresolved.\nNone of those appeared in the earlier questions output.\n(questions --answers FILE may surface them; we didn't try it.)\nEither way, listing conditional follow-ups next to the option that triggers them would help.\n4. Free-text answers and structured settings can disagree silently.\n\nThe workflow.review answer said commits use an existing Build NNNN: summary style.\nWith useDefaults: true, configuration.workflow.commits was still recorded as conventional, and nothing warned about the mismatch.\n5. check fails right after adopt because of existing docs.\n\nStraight after an adopt, check returned ok: false with 8 markdown-links errors.\nAll 8 were in files that existed before adoption; stavel's own files were clean.\nFor adopt mode, a baseline or \"only check files stavel added or changed\" option would stop this reading as a broken install.\nMinor\nstavel --version gives Refused: unknown command: --version.\nstavel help --target . prints JSON (the artifact catalog) even without --json, while plain stavel --help prints readable text.\nThe answers-file format (answers / useDefaults / alignment) is only documented in the bundled configuration.contract.md. The questions output doesn't link to it.\nIn this repo I worked around these by building the plan on a committed-files-only copy and copying the result over. Want this as a shareable page, or should I file it on GitHub once gh is logged in?",
  "source": "user:2026-12-02:first-install-report-windows-claude-code",
  "capturedAt": "2026-12-03T03:01:36.529Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "first-install-report-windows-claude-code-0.1.0-2026-12-02"
}
-->

## Historical context (archived)

- [host acceptance review](../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md)


## December 3 VIBE implementation

Source: user:2026-12-03:vibe-open-work-items. Earlier proposals above remain historical capture context; capability work owns current lifecycle.

All eight findings have source changes: scalable ignore-aware inventory; explicit root-bound plan/help/recovery; conditional follow-ups; explicit commit-setting reconciliation; optional managed-files checking; version flag; readable contextual help; answers-format discovery. Scoped evidence is in inspection/first-install-repairs.verification.md and adoption-taxonomy.verification.md. Current-candidate native Claude behavior remains separate acceptance evidence.

The [integration verification](../product/capabilities/skill/guided-workflows/open-work-vibe.verification.md) owns actual final results and limitations. AI-assisted semantic choices are nondeterministic; deterministic application does not prove semantics.
