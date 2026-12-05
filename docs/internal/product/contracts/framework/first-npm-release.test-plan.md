# First npm release acceptance test plan

<!-- mdcomposer:meta
title: "First npm release acceptance test plan"
kind: test-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

This is the proposed verification plan for [first-release requirements](first-npm-release.requirements.md). Scenarios are future acceptance obligations unless a result is explicitly linked; the presence of this table does not establish release readiness.

## Coverage and independent expected results

| Gate | Fixture/action | Expected result and evidence layer |
| --- | --- | --- |
| NPM-01 | Install the exact candidate tarball under an isolated npm global prefix; run in two unrelated repositories. Separately install as a project dependency and select its pinned version. | Real npm-generated command works with the correct repository scope. Global use creates no project package/dependency files. Selected local runtime/version is actually used or missing/incompatible state is reported. |
| NPM-02 | In fresh selected host profiles, install the complete skill, invoke it in another repository and use a bundled read-only command/reference. | Host lists the expected identity/path/version and executes from the correct installation. Retain host/version/OS receipts; demonstrate resources/runtime, not just SKILL.md existence. |
| NPM-03 | Empty, existing, manually adopted, installed healthy, ordinary-edit, fresh-cache, partial and conflicting setups; guided and explicit answers-based init. | Applicable choices only; true no-op repeats have zero prompts/writes; partial gaps remain specific. Selected missing/stale skill is checked even with healthy repo setup. |
| NPM-04 | Install old candidate, update CLI, then exercise managed refresh. Include same-version changed content, edited owned file, custom addition and removed file. | Freshness is content-aware; safe files update; user changes remain preserved/conflicted; repo baseline/config/templates stay byte-identical. |
| NPM-05 | Hash snapshots of repo and user destinations across preview, dry-run, decline, stale preview, invalid ownership, foreign hooks and injected interruption. | No preflight writes; preserving refusal; actual partial progress identified and recoverable. Retry/resume/rollback never hides intervening edits or claims false all-or-nothing success. |
| NPM-06 | Follow public quick start from a clean install with only documented prerequisites; review public links and contribution steps. | A new user reaches actual skill invocation/work discovery without this checkout. Proposed commands/unsupported hosts are absent or explicitly labeled; public/internal audience rules hold. |
| NPM-07 | Inspect README Mermaid source and render through a compatible renderer, then check actual GitHub rendering when the branch is available. | Diagram parses, is readable and follows the requested flow. TASK is visibly proposed; REVIEW / CLOSE matches delivered semantics. A syntax check is not evidence of final GitHub rendering. |
| NPM-08 | Inspect npm pack manifest and extracted tarball; install offline where supported; export and relocate complete skill. | Required assets/notices/runtime present; tests/private caches/credentials absent; no absolute developer/sibling dependencies; exported local source contracts excluded. |
| NPM-09 | Run checks on the selected candidate commit and declared CI matrix; retain artifact and command digests/results. | Passing evidence binds the actual candidate; skips/failures/unavailable host trials remain explicit. Existing suite count is not new installer coverage. |
| NPM-10 | Read-only scope/authentication preflight, then publish only with actual authorization. Install the published version in clean global/local fixtures. | Correct public scope/version/tag, repeatable artifact provenance, registry version/content and commands match. No republish/move tag/rollback is automatic after a failure. |
| NPM-11 | Query mixed active/planned/completed work, ideas and blockers through actual stavel status and --json. Include valid-empty, missing/invalid registry and source records. | Human output is readable and exposes declared state/next actions and source paths; structured results retain provenance. Source failures are non-successful findings, never an empty-success summary. Verify byte snapshots show no writes or prompts. |

## Preservation, failure and recovery details

- Selected host disabled/unavailable, custom home, duplicate names, enterprise restrictions, Windows paths with spaces and Node/npm prefix changes have explicit outcomes. Verify each host's actual precedence instead of assuming a project skill wins.
- npm install with lifecycle scripts disabled still has a documented setup path. Missing Node/runtime, offline environment, headless unresolved choices and removed global CLI remain distinguishable.
- Exercise separate repository and user-root effects. Saved user choices must not turn CI/local dependency installation into unsolicited host-home mutation.
- Validate concurrent/stale operations, ownership receipts, unknown/corrupt manifests, interrupted publication evidence and update/removal conflicts. Do not remove custom files to make cleanup appear successful.
- Existing branch guards, scoped exceptions, migration recovery, configuration pins and archived hash-bound evidence must retain their behavioral coverage.

## Source-owned implementation checks

Use the repository's existing colocated Node tests when services change: managed operations beside their source owner, CLI/API integration in their established owners, and package distribution checks beside package.json. The [service verification plan](../../capabilities/cli/service-verification.test-plan.md) continues to own per-service obligations. This documentation pass adds no placeholder tests or new test framework.

Current supported repository commands:

~~~sh
npm test
npm run check
npm pack --dry-run
node dist/stavel.cli.cjs work list --target .
node dist/stavel.cli.cjs export-skill --output /chosen/temporary/location --dry-run
~~~

The [existing CI workflow](../../../../../.github/workflows/framework-checks.cicd.yml) currently declares Windows/Linux and Node 20/22/24/26 checks. Select and document the actual release-supported matrix; configuration presence or old CI results do not establish a passing candidate. A dedicated publish workflow is not currently supplied by those checks.

## Existing evidence and limits

The [global skill recon](../../capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md) records a bounded Windows packed global-install trial across two temporary repositories and the older installed skill with matching version but different content. It does not establish full init orchestration, host discovery or public registry availability.

The [existing delivery verification](../../capabilities/skill/guided-workflows/ideas-delivery.verification.md) records real initialization, capture and guard trials. Preserve their actual scope rather than rerun unrelated application experiments or claim new host support from them.

## Documentation-pass evidence

The [preparation verification](first-npm-release-preparation.verification.md) owns actual documentation, selected status/diagram checks and independent review. Installer, host and publication scenarios above remain unexecuted by this task.

