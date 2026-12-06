# Perform separately authorized publication and clean registry verification

<!-- mdcomposer:meta
title: "Perform separately authorized publication and clean registry verification: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

After rel-03, require a new concrete user publication instruction covering the reviewed version/tag/artifact and authenticated scope. Only then perform that exact publication and verify npm registry content plus clean explicit-version installs. If publication or network state is ambiguous, inspect registry state before retrying and preserve evidence; do not overwrite version bytes, move tags, unpublish or publish a correction automatically.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

SEPARATE AUTHORITY REQUIRED: even after rel-03 acceptance, require a concrete future user instruction covering scope/version/tag/artifact and authenticated publishing. No prior PLAN, source commit or generic permission supplies this authority.

See [coordination and external gates](<../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

With actual separate publication authority, the intended public version/artifact is available from the registry and clean global/local installations reproduce the accepted CLI/complete-skill/init/status experience. Otherwise this slice remains planned as an authorization-bound handoff. Source delivery or completion of this PLAN never authorizes an external write.

## Dependencies and integration

[rel-03](<./rel-03.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Require explicit current publication source plus exact scope/version/tag/candidate digest and access method. Missing authority is an unsatisfied execution gate, not permission inferred from prior planning or generic commit instructions.

2. Bind what is actually published to the accepted candidate; if CI rebuilds, compare bytes/provenance and verify any differences rather than assuming equivalence.

3. Inspect registry version/manifest/tarball and perform clean explicit-version global/local installations with documented CLI and selected host skill scenarios; retain command/exits and digests.

4. Record publication/post-publish verification failures honestly; any corrective version, tag move, deprecation or rollback requires its own authorized decision. Reconcile owner work/release docs only after actual evidence.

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
      "description": "Require explicit current publication source plus exact scope/version/tag/candidate digest and access method. Missing authority is an unsatisfied execution gate, not permission inferred from prior planning or generic commit instructions.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Bind what is actually published to the accepted candidate; if CI rebuilds, compare bytes/provenance and verify any differences rather than assuming equivalence.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Inspect registry version/manifest/tarball and perform clean explicit-version global/local installations with documented CLI and selected host skill scenarios; retain command/exits and digests.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Record publication/post-publish verification failures honestly; any corrective version, tag move, deprecation or rollback requires its own authorized decision. Reconcile owner work/release docs only after actual evidence.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Qualify and hash-bind the restored @worklogiq/stavel candidate before publication; unscoped archive and its historical passing checks cannot substitute for the selected package identity.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
      "id": "restored-scoped-candidate",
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
    "docs/internal/product/contracts/distribution/scoped-package-name.decision.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md"
  ],
  "packetId": "first-npm-release-validation",
  "result": "Published @worklogiq/stavel@0.2.0/latest from the exact qualified scoped tar; registry bytes match; all 43 fresh explicit-registry installed scenarios pass; older scoped versions remain unchanged.",
  "review": {
    "source": "docs/internal/product/contracts/distribution/release-0-2-0-scoped-publication.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "rel-04",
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
