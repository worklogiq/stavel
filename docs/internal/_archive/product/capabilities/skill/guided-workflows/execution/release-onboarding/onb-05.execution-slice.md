# Integrate and verify public setup, update and recovery guidance

<!-- mdcomposer:meta
title: "Integrate and verify public setup, update and recovery guidance: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Finish NPM-06 public onboarding after onb-04 qualifies the implemented managed-skill/init contract. Update the existing skill-installation owner and planned public installation/update/configuration/troubleshooting/workflow guides, concise README and contributor routing using actual commands and supported hosts. Keep npm executable, complete skill, optional project dependency and pinned repository baseline distinct. Validate with a provisional packed integrated build; final release-candidate verification independently repeats the quick start on its exact artifact so no circular dependency is created.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

DEPENDENT: require onb-01 through onb-04 complete with real evidence. Use a provisional integrated package for guide verification; do not wait on rel-03 final candidate or publication.

See [coordination and external gates](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

Public installation/skill setup/update/removal and troubleshooting steps work against the provisional integrated package in isolated selected environments, link to canonical public policy, and truthfully identify unsupported surfaces and publication state. The final release packet receives a stable documentation route and explicit candidate-specific checks without requiring publication in this slice.

## Dependencies and integration

[onb-01](<./onb-01.execution-slice.md>), [onb-02](<./onb-02.execution-slice.md>), [onb-03](<./onb-03.execution-slice.md>), [onb-04](<./onb-04.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Follow README and each public guide from a clean provisional global install and an explicitly selected local installation; test two repositories, selected host skill discovery/invocation/resources/runtime and status --json provenance.

2. Exercise the advertised update/conflict/recovery/removal, skipped-install-hook, offline/custom-path and missing/invalid configuration diagnostics; verify project baselines/templates/instructions and custom skill content are preserved.

3. Review host-specific precedence and remote/cloud limitations against the selected implemented support contract; avoid promising a universal local override or unverified host parity.

4. Verify repository and extracted-package links/anchors/audiences and required source/catalog scope; rerun npm run check and npm test at integration, retaining actual results and any remaining rendering/platform limitations.

5. Hand final-release verification the exact quick-start scenario, provisional artifact identity, doc revision and remaining registry/host/platform checks; do not claim public availability, publish, merge or change package version here.

## Source designs

- [public-onboarding.design.md](<../../../../../../../product/capabilities/skill/guided-workflows/public-onboarding.design.md>); SHA-256: d1fc6d3a263318cb3918329e45d40b7efdcaa98b395ae24e6f8ecd478082e38f
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

The canonical execution block below records current state, qualified checks and unavailable gates. Capability work remains the initiative-state owner. Passed subchecks do not imply slice closure or authorize publication.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Follow README and each public guide from a clean provisional global install and an explicitly selected local installation; test two repositories, selected host skill discovery/invocation/resources/runtime and status --json provenance.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md",
      "id": "check-1",
      "required": false,
      "state": "unavailable"
    },
    {
      "description": "Exercise the advertised update/conflict/recovery/removal, skipped-install-hook, offline/custom-path and missing/invalid configuration diagnostics; verify project baselines/templates/instructions and custom skill content are preserved.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Review host-specific precedence and remote/cloud limitations against the selected implemented support contract; avoid promising a universal local override or unverified host parity.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Verify repository and extracted-package links/anchors/audiences and required source/catalog scope; rerun npm run check and npm test at integration, retaining actual results and any remaining rendering/platform limitations.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Hand final-release verification the exact quick-start scenario, provisional artifact identity, doc revision and remaining registry/host/platform checks; do not claim public availability, publish, merge or change package version here.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Owner explicitly accepts closing the current Claude host item for personal later verification/reopening and accepts current Mermaid rendering; retain unavailable empirical observation state.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md",
      "id": "owner-acceptance-0-2-0",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run current0.2.0 clean local/global package examples, two-repository first/repeat setup, status/help/config/inspection and preserving update/removal smoke checks; host observation is owner-accepted for later personal verification.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-feature.verification.md",
      "id": "candidate-public-examples",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-feature.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md"
  ],
  "packetId": "release-onboarding",
  "result": "Fresh0.2.0 public package examples and preserving43-command first/repeat/update/removal checks pass; owner host/rendering acceptance is explicit and empirical unobserved states retained.",
  "review": {
    "source": "docs/internal/product/contracts/distribution/release-0-2-0-feature.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "onb-05",
  "sourceHashes": {
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md": "bc21025362cedeccbc0f9aa5a8b352389bed3c1fbb70d79bbff9ba9bafe16884",
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md": "bf9466ca52111f95184ce6987e4a8ef86f904364b5dba4abce937a29cd0d82a6",
    "docs/internal/product/contracts/distribution/release-0-2-0-feature.verification.md": "5de491f164dc9e7eca51e906776dec67f123ca32372e9de039f0537fcaa3862c",
    "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md": "a4edf522a0ac1f674c05b42c02b54370332fad55e8ea9d36e88ff1dec819b0d9"
  },
  "status": "complete"
}
-->
