# Build and accept the exact release candidate

<!-- mdcomposer:meta
title: "Build and accept the exact release candidate: Execution slice"
kind: execution-slice
state: complete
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

See [coordination and external gates](<../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A durable acceptance record identifies the exact source/tarball/export digests, selected versions/matrix and command receipts, with all required checks/review actually passed or explicit unresolved findings. Any candidate byte/revision drift invalidates affected acceptance. No known failed full run, unavailable host invocation or missing notice is hidden behind an aggregate pass count.

## Dependencies and integration

[rel-02](<./rel-02.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Run npm test, npm run check and the declared CI matrix for the selected candidate; resolve the actual hook-init timeout cause/correction and retain skip/failure limits. Configuration of CI alone is not a passed matrix.

2. Install the exact candidate under a temporary global prefix and intentionally as a local dependency; initialize two unrelated repositories without unsolicited project dependencies, verify selected host skill invocation and supported update/removal paths.

3. Follow every public quick-start/config/status/troubleshooting example, render the actual README Mermaid diagram, and check repository plus packaged links/audiences/conventional filenames.

4. Independently verify complete export catalog/runtime/notices, stale-input refusal, custom edits/additions, separate-root partial effects, retries/recovery and content-aware same-version freshness.

5. Compare final artifact hashes to the frozen candidate evidence and document the chosen authenticated publishing path/read-only access result. Stop before any external write.

## Source designs

- [npm-release.design.md](<../../../../../../product/contracts/distribution/npm-release.design.md>); SHA-256: 87f6329a538ee6669ce7c548eac7a4979b798f6463ef7b163fcceec81a0144fc
- [first-npm-release.requirements.md](<../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

The canonical execution block below records current state, qualified checks and unavailable gates. Capability work remains the initiative-state owner. Passed subchecks do not imply slice closure or authorize publication.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Run npm test, npm run check and the declared CI matrix for the selected candidate; resolve the actual hook-init timeout cause/correction and retain skip/failure limits. Configuration of CI alone is not a passed matrix.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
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
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Independently verify complete export catalog/runtime/notices, stale-input refusal, custom edits/additions, separate-root partial effects, retries/recovery and content-aware same-version freshness.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Compare final artifact hashes to the frozen candidate evidence and document the chosen authenticated publishing path/read-only access result. Stop before any external write.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Install and qualify the final exact0.2.0 candidate globally/locally with two-repository first/repeat and preserving update/removal paths; native Claude observation is closed by explicit owner acceptance, not asserted as observed.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "final-package-runtime-scenarios",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-candidate.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-unscoped-candidate.verification.md",
    "docs/internal/product/contracts/distribution/unscoped-package-name.decision.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
    "docs/internal/product/contracts/distribution/scoped-package-name.decision.md"
  ],
  "packetId": "first-npm-release-validation",
  "result": "Exact scoped archive, fresh eight-cell CI, 43 local-tar scenarios, archive/public/export checks and authenticated manual publish path qualified. Original owner-accepted native host observation limits remain explicit.",
  "review": {
    "source": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "rel-03",
  "sourceHashes": {
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md": "bc21025362cedeccbc0f9aa5a8b352389bed3c1fbb70d79bbff9ba9bafe16884",
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md": "bf9466ca52111f95184ce6987e4a8ef86f904364b5dba4abce937a29cd0d82a6",
    "docs/internal/product/contracts/distribution/release-0-2-0-candidate.verification.md": "e03543093b4374977adccc67eecfe4da361611d4f66265b43c55ae389a86af40",
    "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md": "a4edf522a0ac1f674c05b42c02b54370332fad55e8ea9d36e88ff1dec819b0d9",
    "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md": "93b798eb36fd4f4d9016f6898ab2ce59e753dd483cb9ebb9b6c7f15399a86cf6",
    "docs/internal/product/contracts/distribution/release-0-2-0-unscoped-candidate.verification.md": "3b276ad7fb6188354508d305f2a9db18d2c99fd6fac5f3aceb5fd510ad32617b",
    "docs/internal/product/contracts/distribution/scoped-package-name.decision.md": "25151f22af52e60e6bd59dd79f507393766a1739e083a91b73deef2dde5dbd06",
    "docs/internal/product/contracts/distribution/unscoped-package-name.decision.md": "b3165ebc455a05a52a0920f67b91633a832c0392b6e45038517a8db32eecbd2b"
  },
  "status": "complete"
}
-->
