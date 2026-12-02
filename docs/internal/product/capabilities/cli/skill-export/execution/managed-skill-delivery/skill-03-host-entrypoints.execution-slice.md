# Deliver selected host adapters and pre-adoption skill setup

<!-- mdcomposer:meta
title: "Deliver selected host adapters and pre-adoption skill setup: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Expose the selected reusable operation through host adapters and a real CLI setup/inspect path that works before repository adoption. Keep argument parsing, prompts, rendering and exit mapping in the CLI; adapters own host-specific destination/metadata/reload/invocation behavior. Reuse saved personal choices while keeping personal receipts outside repositories. Install complete bundles for the hosts actually selected in skill-01; do not install into every detected home, edit plugin caches or bypass enterprise/user-disabled policy.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

NOT YET IMPLEMENTATION-READY: require the named local predecessor complete and integrated, and the actual selected skill-01 contract. No future unmerged safety repair may be needed to make this endpoint coherent.

See [coordination and external gates](<../../../../skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A user can explicitly install and inspect a complete skill for each selected local host, then invoke it from another unadopted repository using its matching bundled runtime. Missing input, foreign/same-name installations, unsupported hosts and required reload/discovery outcomes are truthful. Global use adds no project dependency; optional explicit local runtime use remains coherent.

## Dependencies and integration

[skill-02-managed-core](<skill-02-managed-core.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Run real built/packed CLI subprocess cases for explicit host/scope/custom home, saved-choice reuse, JSON/noninteractive unresolved input, invalid inputs and preview/dry-run preservation; no hidden prompts or read-only repairs.

2. Use isolated host profiles/homes for actual discovery, location/identity selection, required reload and explicit invocation; read a bundled reference and run the bundled read-only CLI from a different repository with spaces in its path.

3. Verify duplicate-name behavior separately for each selected host; report foreign/plugin/enterprise copies and unknown winner states without deleting, renaming or disabling them.

4. Verify global package invocation, matching standalone skill runtime and intentionally installed project binary/API separately. A missing/incompatible explicit local selection must not silently fall back to global, combine mismatched assets or download through unrestricted npx.

5. Install with npm lifecycle scripts disabled and exercise the documented explicit setup path. Local/CI dependency installation without a selected host policy must not mutate user homes; no agent binary is implicitly downloaded.

6. Update actual command help, CLI/public installation guidance and capability/service verification ownership with only the selected implemented interfaces; keep untested remote/cloud/plugin surfaces explicit.

## Source designs

- [managed-skill-installation.design.md](<../../managed-skill-installation.design.md>); SHA-256: 5ac24cdd8cb9b11f7e224f49a06d40f6c84e4ef8d3db8ec1047a133aad77d211
- [first-npm-release.requirements.md](<../../../../../contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d
- [global-installation-and-skill-availability.recon.md](<../../../../skill/guided-workflows/global-installation-and-skill-availability.recon.md>); SHA-256: f3f7077f8afb9129c712e1da78e3935d0612a8e4751368c0be3e944d47047f88

## Result and handoff

PLANNED. Implementation has not started in this PLAN task; required checks are unavailable and evidence is empty. Record actual sources/results/checks/review through supported packet update operations when execution is authorized. Capability work remains the initiative-state owner.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Run real built/packed CLI subprocess cases for explicit host/scope/custom home, saved-choice reuse, JSON/noninteractive unresolved input, invalid inputs and preview/dry-run preservation; no hidden prompts or read-only repairs.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Use isolated host profiles/homes for actual discovery, location/identity selection, required reload and explicit invocation; read a bundled reference and run the bundled read-only CLI from a different repository with spaces in its path.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-2",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Verify duplicate-name behavior separately for each selected host; report foreign/plugin/enterprise copies and unknown winner states without deleting, renaming or disabling them.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-3",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Verify global package invocation, matching standalone skill runtime and intentionally installed project binary/API separately. A missing/incompatible explicit local selection must not silently fall back to global, combine mismatched assets or download through unrestricted npx.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Install with npm lifecycle scripts disabled and exercise the documented explicit setup path. Local/CI dependency installation without a selected host policy must not mutate user homes; no agent binary is implicitly downloaded.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Update actual command help, CLI/public installation guidance and capability/service verification ownership with only the selected implemented interfaces; keep untested remote/cloud/plugin surfaces explicit.",
      "evidence": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
      "id": "check-6",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
    "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-host-observations.verification.md"
  ],
  "packetId": "managed-skill-delivery",
  "result": "CLI setup/inspect and complete packed global/project/bundled-runtime trials pass, including actual SIGKILL journal-only recovery. Actual Codex project discovery observed; selected-host invocation, managed user-scope loading and Claude Code acceptance remain unavailable. No complete host endpoint is claimed.",
  "review": {
    "source": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md",
    "state": "required"
  },
  "schemaVersion": 1,
  "sliceId": "skill-03-host-entrypoints",
  "status": "in-progress"
}
-->
