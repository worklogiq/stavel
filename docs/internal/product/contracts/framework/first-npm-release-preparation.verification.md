# First-release documentation and selected delivery verification

<!-- mdcomposer:meta
title: "First-release documentation and selected delivery verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Authorized scope and actual changes

The owner requested parallel documentation of first npm release prerequisites, then explicitly added the README Mermaid diagram and readable status command. Three subagents drafted separate owners and reviewed integration; the parent integrated release requirements, distribution design, acceptance coverage and source-backed work records.

The [release requirements](first-npm-release.requirements.md) and [test plan](first-npm-release.test-plan.md) remain drafts. They link [managed installation/update](../../capabilities/cli/skill-export/managed-skill-installation.design.md), [initialization](../../capabilities/cli/initialization/first-release-initialization.design.md), [public onboarding](../../capabilities/skill/guided-workflows/public-onboarding.design.md) and [npm release mechanics](../distribution/npm-release.design.md). None establishes implemented installer features, selected host support or publication readiness.

README now contains the requested Mermaid flow. TASK is visibly proposed; REVIEW / CLOSE describes current closure. Independent source review and local link checks found no diagram issue, but no local renderer or actual GitHub rendering was exercised. The diagram work record therefore retains rendering/final-onboarding verification as its next action.

The selected status change adds a transient work summary operation to the existing work service and human rendering in the CLI. It groups open initiatives and ideas, reports declared state/next actions/blockers and canonical source references, preserves full records/provenance under --json, and distinguishes source errors from valid-empty results. It introduces no persisted summary. Its [feature owner](../../capabilities/cli/work-management/work-management.design.md) and public help/contract own the delivered interface after checks below.

## Independent review and correction

Cross-review found a real reference-normalization defect: the initial summary normalized Markdown fragments and did not match native Windows file reference resolution. The correction reuses ownerReference for the file portion and appends the unchanged fragment. A focused regression covers native separators, a slash/parent-segment fragment and byte preservation. The reviewer checked the correction; tests below own runtime evidence.

Draft review checked the four proposed initial priority ideas, explicitly added diagram/status, bounded initialization, preserved accepted requirements, candidate host/precedence distinctions, runtime compatibility and single accountable release initiative. Local links resolve. The optional future installer command names remain labeled proposals.

## Actual checks

- npm run build passed after status integration.
- Focused status/work/help checks passed: 12 passed, zero failed, with 38 unrelated cases filtered out. This includes all seven new status cases; filtered cases are not passed coverage.
- Actual human, --json, --preview and --dry-run status queries found the current release initiative and owning records. An independent preservation script verified the pointer-only registry, original capture identities, unchanged unrelated work records and no query writes.
- The first documentation-only suite was explicitly stopped when the user added status implementation; its retained log is superseded, not a passing result.
- Final integrated npm test completed with 401 tests: 399 passed, one failed and one skipped. The failure was the existing hook-initialization CLI case: its init subprocess returned null at the 45-second timeout under the full run. The test's isolated rerun passed (one passed, thirteen unrelated cases name-filtered). This is consistent with a load-sensitive timeout but does not establish its cause or turn the failed full run green. Retain .stavel/runtime/first-release-integrated-npm-test.log and .stavel/runtime/first-release-hook-isolated.log.
- npm run check returned zero diagnostics after integration. git diff --check passed. The full-suite timeout remains a release-readiness concern; all seven new status cases passed, along with the focused help checks and real source-preservation queries.

Historical tests and candidate scenarios in the test plan are not new verification results.

## Limits and next action

No host-home installer, automatic refresh, new dependency, package version change, credential setup, commit, push, merge or publication is part of this delivery. The existing npm/global/host research and source idea identities remain preserved. Release work state lives in the skill capability status; selected status command work keeps its original CLI work identity.

After final checks, select the remaining draft release version, host/platform scope, setup/refresh and dependency/publication policy, then PLAN remaining implementation. A passing local status/documentation update does not certify the unimplemented release gates.
