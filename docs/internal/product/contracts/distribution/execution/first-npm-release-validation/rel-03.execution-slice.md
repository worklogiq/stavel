# Build and accept the exact release candidate

<!-- mdcomposer:meta
title: "Build and accept the exact release candidate: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Build/pack the qualified revision and verify NPM-01 through NPM-11 against the exact release candidate and declared CI/host matrix. Perform fresh global/local installation, complete standalone skill setup/discovery/invocation/refresh/removal, first/repeat init and public docs/status flows, including preservation/refusal/recovery. Inspect the candidate's public content and notices, and record support limitations. This is local/CI candidate acceptance, not publication.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

DEPENDENT: require rel-02 complete against real integrated upstream evidence and selected release policies; freeze and verify the exact final candidate, preserving unavailable/failing checks.

See [coordination and external gates](<../../../../capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A durable acceptance record identifies the exact source/tarball/export digests, selected versions/matrix and command receipts, with all required checks/review actually passed or explicit unresolved findings. Any candidate byte/revision drift invalidates affected acceptance. No known failed full run, unavailable host invocation or missing notice is hidden behind an aggregate pass count.

## Dependencies and integration

[rel-02](<rel-02.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Run npm test, npm run check and the declared CI matrix for the selected candidate; resolve the actual hook-init timeout cause/correction and retain skip/failure limits. Configuration of CI alone is not a passed matrix.

2. Install the exact candidate under a temporary global prefix and intentionally as a local dependency; initialize two unrelated repositories without unsolicited project dependencies, verify selected host skill invocation and supported update/removal paths.

3. Follow every public quick-start/config/status/troubleshooting example, render the actual README Mermaid diagram, and check repository plus packaged links/audiences/conventional filenames.

4. Independently verify complete export catalog/runtime/notices, stale-input refusal, custom edits/additions, separate-root partial effects, retries/recovery and content-aware same-version freshness.

5. Compare final artifact hashes to the frozen candidate evidence and document the chosen authenticated publishing path/read-only access result. Stop before any external write.

## Source designs

- [npm-release.design.md](<../../npm-release.design.md>); SHA-256: 87f6329a538ee6669ce7c548eac7a4979b798f6463ef7b163fcceec81a0144fc
- [first-npm-release.requirements.md](<../../../framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

The canonical execution block below records current state, qualified checks and unavailable gates. Capability work remains the initiative-state owner. Passed subchecks do not imply slice closure or authorize publication.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Run npm test, npm run check and the declared CI matrix for the selected candidate; resolve the actual hook-init timeout cause/correction and retain skip/failure limits. Configuration of CI alone is not a passed matrix.",
      "evidence": "Run npm test, npm run check and the declared CI matrix for the selected candidate; resolve the actual hook-init timeout cause/correction and retain skip/failure limits. Configuration of CI alone is not a passed matrix.",
      "id": "check-1",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Install the exact candidate under a temporary global prefix and intentionally as a local dependency; initialize two unrelated repositories without unsolicited project dependencies, verify selected host skill invocation and supported update/removal paths.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md",
      "id": "check-2",
      "required": false,
      "state": "unavailable"
    },
    {
      "description": "Follow every public quick-start/config/status/troubleshooting example, render the actual README Mermaid diagram, and check repository plus packaged links/audiences/conventional filenames.",
      "evidence": "Follow every public quick-start/config/status/troubleshooting example, render the actual README Mermaid diagram, and check repository plus packaged links/audiences/conventional filenames.",
      "id": "check-3",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Independently verify complete export catalog/runtime/notices, stale-input refusal, custom edits/additions, separate-root partial effects, retries/recovery and content-aware same-version freshness.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Compare final artifact hashes to the frozen candidate evidence and document the chosen authenticated publishing path/read-only access result. Stop before any external write.",
      "evidence": "Compare final artifact hashes to the frozen candidate evidence and document the chosen authenticated publishing path/read-only access result. Stop before any external write.",
      "id": "check-5",
      "required": true,
      "state": "unavailable"
    },
    {
      "id": "final-package-runtime-scenarios",
      "required": true,
      "state": "unavailable",
      "evidence": "Pending final exact-candidate installed runtime check",
      "description": "Install and qualify the final exact0.2.0 candidate globally/locally with two-repository first/repeat and preserving update/removal paths; native Claude observation is closed by explicit owner acceptance, not asserted as observed."
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md"
  ],
  "packetId": "first-npm-release-validation",
  "result": "Current candidate export/runtime/notices and preservation/refusal/recovery are verified. Final gate readiness, hosted CI, all selected host profiles, GitHub rendering and release version/access scope remain open.",
  "schemaVersion": 1,
  "sliceId": "rel-03",
  "status": "planned"
}
-->
