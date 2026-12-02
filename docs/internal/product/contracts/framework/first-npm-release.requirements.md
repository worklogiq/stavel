# First npm release requirements

<!-- mdcomposer:meta
title: "First npm release requirements"
kind: requirements
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Authority and release boundary

The owner requested subagents to document the recommended minimum first npm release scope, then explicitly added item 10, the README Mermaid workflow diagram, and the readable status command. This authorizes documentation, the diagram and read-only status implementation; other proposed CLI features and publication remain outside this task. Earlier directions select global npm use across repositories with project dependency installation optional, and require consideration of skill availability, initialization and updates across agents.

This is the proposed release-specific supplement to the accepted [package requirements](framework.requirements.md), not an accepted replacement. The first-release version is undecided: package.json and VERSION currently say 0.1.0; “v1” in discussion does not authorize changing them to 1.0.0. Claude Code and Codex are recommended initial host candidates, not an accepted exhaustive support commitment.

The skill capability owns the single first-npm-release initiative in its [status file](../../capabilities/skill/skill.status.json). That record owns lifecycle state; the tables below own proposed acceptance, not a second progress tracker. The [source recon](../../capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md) retains host research and the bounded global-install experiment.

## Proposed first-release gates

| ID | Required outcome in this proposed baseline | Minimum acceptance |
| --- | --- | --- |
| NPM-01 | Global CLI with optional project installation | A packed release installs under an isolated global prefix and operates in two repositories without adding project dependencies. Explicit project installation/pinning works when selected; missing pins and incompatible versions are diagnosed. |
| NPM-02 | Discoverable complete skill for each declared supported host | Install the full catalog-derived export before adoption; each selected host discovers it and actually reads its resources/runs its runtime from another repository. Document host/version/OS and precedence; no universal local-over-user assumption. |
| NPM-03 | Reliable first and repeat initialization | Both guided and explicit answers-based routes resolve repository readiness and selected skill readiness. Healthy no-op repeats reuse choices without prompts/writes; partial/conflicting states produce actionable preserving results. Host refresh remains separately visible. |
| NPM-04 | Safe managed skill refresh | Detect stale content using version and content provenance, update only safely owned files, preserve user edits/additions and repository baselines, and recover interrupted updates. Provide an explicit documented path even when npm lifecycle scripts are skipped. |
| NPM-05 | Existing preservation and authorization properties survive | Preview/dry-run changes no destination; stale input/conflicts refuse; multi-destination failures are reported/recoverable. Existing AGENTS, configuration, templates, work history and foreign hooks are preserved. Installation grants no Git or release authority. |
| NPM-06 | Sufficient public onboarding | Sparse README, concise CONTRIBUTING.md and navigable public install/skill setup, supported hosts, configuration, update/removal and troubleshooting guidance. Examples match the actual release artifact; internal draft designs are not public usage instructions. |
| NPM-07 | README Mermaid workflow diagram | Explicitly included by the owner. Show IDEA/TASK/EXPLORE to DESIGN, PLAN, EXECUTE and reviewed closure. TASK remains visibly proposed until delivered; REVIEW / CLOSE describes current closure without claiming a new command. |
| NPM-08 | Reviewable, self-contained package | Review exact tarball contents, runtime dependencies, license/notices and provenance. Fresh installation/export works without a sibling checkout, private dev path or unavailable build snapshot at runtime. Resolve the build-time mdcomposer snapshot policy explicitly. |
| NPM-09 | Evidence for the exact candidate | Pass repository checks and selected CI matrix on the release commit; exercise the actual packed artifact, installation/upgrade/refusal paths, supported host invocation and public commands. Local package tests alone do not establish host or registry availability. |
| NPM-10 | Controlled publication and post-publication verification | Record package version/tag, scope/access, authenticated publishing method, candidate digest and publication authority. After an authorized publication, verify registry installation in a clean environment; failures stop progression with honest evidence. |
| NPM-11 | Readable source-backed status | The owner explicitly selected this addition. stavel status summarizes declared in-flight work, ideas, blockers, next actions and source records using the existing reader; --json preserves structured provenance. Missing/invalid sources remain distinct from valid empty state. Queries do not mutate state or add another register. |

Detailed owners: [managed skill installation/update](../../capabilities/cli/skill-export/managed-skill-installation.design.md), [initialization](../../capabilities/cli/initialization/first-release-initialization.design.md), [public onboarding](../../capabilities/skill/guided-workflows/public-onboarding.design.md), [npm release mechanics](../distribution/npm-release.design.md), and [acceptance test plan](first-npm-release.test-plan.md).

## Relationship to open ideas and existing delivery

The [idea overview](../../capabilities/skill/guided-workflows/workflow-ideas.recon.md) retains eleven distinct source identities. This baseline coordinates ideas 1, 2 and 3 as installation/refresh, idea 9 as minimum public documentation, and the explicitly added ideas 10 (diagram) and 5 (readable status). Diagram/status implementation is authorized; referencing other ideas here does not close them or approve their feature execution.

The existing repeat-initialization initiative already delivered healthy repeat/manual adoption recognition and bounded guard completion. Require those properties and useful preserving incomplete-state diagnostics for release; general automatic reconstruction of non-guard damage remains separate work.

Proposed deferrals: TASK mode; external issue creation/templates and metadata schema; lifecycle heuristics as commit blockers; a broader first-class ideas taxonomy change; all-host/plugin/cloud parity; a comprehensive documentation website. The diagram must not present these as shipped. The existing work list remains supported alongside the selected readable status command. The owner may change scope before selection.

## Required mechanisms and contract reconciliation

Keep one catalog-derived complete skill and reusable managed operation; host adapters own discovery metadata/paths/reload, not divergent workflow logic. Repository acceptance/configuration remain distinct from user-scoped skill receipts and npm executable installation. Content hashes distinguish same-version rebuilds and modified exports; version-string equality is insufficient.

The accepted package requirements currently call automatic agent-skill installation a non-goal, and public install guidance separates export from activation. Before feature implementation is selected, record the scoped amendment for explicit managed setup/init ensuring, host destination effects and preservation. Keep existing dry-run/refusal/standalone-export invariants; do not silently reinterpret the old acceptance.

The [dependency snapshot contract](../distribution/dependency-snapshots.contract.md) and public CLI/profile currently defer publication. Documenting this release does not revoke that boundary. Reconcile their release-specific statements with an actual selected release decision; do not fabricate registry access or approval. Public product/config prose that still labels delivered commands as planned must be checked against current implementation/evidence during onboarding work.

## Decisions needed before execution/release

| Decision | Recommendation for selection | Boundary |
| --- | --- | --- |
| Version and stability promise | Treat first publication and semantic 1.0 as separate choices; current source remains 0.1.0 | No version bump during documentation |
| Initial hosts and platform matrix | Verify Claude Code and Codex first; label other researched agents according to actual evidence | No untested support guarantee |
| Setup guarantee and scope | User-level complete skill by selected host, explicit setup usable before adoption, init ensure; optional repo dependency | Define hook-skipped recovery and duplicate-name handling |
| Refresh/removal policy | Explicit managed update and cleanup, with freshness diagnostics and safe ownership checks | No blind overwrite or automatic repo-baseline migration |
| Dependency delivery and publishing | Choose reviewed snapshot or released dependency and a repeatable authenticated publishing path | No assumption that upstream must publish first or that credentials already exist |

The diagram and readable status inclusion are selected; other technical recommendations are draft. Next: verify those bounded deliveries, resolve the remaining relevant choices, select/amend the design, then PLAN coherent remaining execution slices with existing source-backed work/packet operations. No execution packet is manufactured for unselected features by this pass.

