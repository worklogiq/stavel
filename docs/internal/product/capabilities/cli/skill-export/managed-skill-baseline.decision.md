# Managed skill execution baseline

<!-- mdcomposer:meta
title: "Managed skill execution baseline"
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-01
acceptance: "user:2026-12-01:execute-release-packets-and-selected-skill-policy"
-->

## Actual selection and scope

The owner instructed execution of the prepared release packets with subagents, then answered all three host questions: Claude Code and Codex first; user-level installation by default with explicit project scope optional; explicit managed updates with init/inspect detecting stale content; and standalone setup plus init ensuring selected skills, with no npm install hook initially. These answers select the corresponding policy in the [managed installation design](managed-skill-installation.design.md) and satisfy the material product choices of skill-01 (archived; see historical context).

The selected code-delivery scope includes reusable install/inspect/update/remove/recovery operations, a real CLI, both init routes and the existing preservation/acceptance obligations. It does not install or replace the user's current real host skills merely to verify implementation, publish npm/plugins, commit/merge, download agent binaries as a product side effect or select a package version/tag. Actual host/platform support remains bounded by the verification achieved; untested surfaces must be labeled.

## Required compatibility and effect policy

- Keep the complete portable catalog-derived export, matching bundled runtime/assets, license/notices and content manifest. Existing export-skill continues to refuse differing bytes; managed replacement is a separate operation.
- Claude Code uses its documented native skills directory; Codex uses .agents/skills. Preserve actual same-name precedence and existing enterprise/foreign installations. A directory found on disk is not installation consent or invocation proof.
- Default user scope uses the selected user's actual home. Explicit project scope uses the selected repository. Tests and previews use isolated supplied homes/roots. Public flags or structured inputs must make scope/roots visible; never derive user destinations from an arbitrary current directory.
- Explicit update only: inspect and healthy-repeat init detect stale or modified selected skills and show the concrete update/conflict path. Do not silently overwrite, apply background updates or change repository baselines, templates, guards or work state. First install/ensure follows the actually selected host/scope policy.
- No npm install/postinstall hook. The explicit setup operation works before repository adoption and init reuses it after checking repository and host readiness separately. Local/CI dependency installation alone writes no user host directories.
- Optional project dependency means deliberately invoking the installed project binary/API. The global CLI and complete standalone skill use their own matching runtime; no global-to-local delegation or unrestricted npx download is added.

## Routine implementation choices within this contract

The implementer may choose a documented user-local Stavel configuration/receipt/journal home, versioned strict schemas, explicit command spellings and bounded recovery retention without another questionnaire. These choices must remain reversible, source-owned and tested; adapters and shared operations must not maintain competing workflow/state formats.

Use prior manifest ownership, current bytes and proposed bytes for updates/removal. Preserve user additions/edits, refuse unsafe or uncertain ownership and report partial progress. A legacy standalone export without managed ownership is inspected as legacy/foreign; do not silently claim it. Any import/takeover requires its own explicit reviewed operation; an alternate selected destination remains possible.

Preflight all selected roots before the first write. Use the existing checked-effect/journal mechanisms where applicable, but do not claim atomicity across independent roots or hosts. Verify stale source/destination/receipt inputs, concurrent writers, interruption, safe recovery and Windows rename/open-file refusal. Hashes establish bytes, not semantic correctness or publisher identity.

## Scoped contract amendment

The accepted package non-goal concerning automatic agent installation is narrowed only for explicitly selected managed setup and init ensuring. This is not permission for discovery/help/status to repair silently, npm hooks to modify homes, application execution, real user-home replacement during tests or unselected automatic updates. Existing CF-05/07/08/09 preservation, complete-export and authorization properties remain required. The [package requirements](../../../contracts/framework/framework.requirements.md) records this source; the original hash-pinned draft planning inputs remain historical planning baselines rather than being rewritten to manufacture acceptance.

## Evidence and downstream gate

The execution baseline is the actual task branch/working tree with its preceding status and packet changes, not a claimed merge. Independent review must compare implementation and tests against this decision and the pinned design properties. Complete skill-01 only after the decision/contract checks are reviewed; skill-02 and later require actual local predecessor completion, not this file's presence alone.

Release version/stability, authenticated publishing, final support matrix and actual host invocation receipts remain release gates. Cloud/plugin/all-agent parity and general non-guard reconstruction remain outside this initial implementation.

## Historical context (archived)

- [skill-01](../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-01-baseline.execution-slice.md)
