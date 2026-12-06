# Initial release candidate inputs

<!-- mdcomposer:meta
title: "Initial release candidate inputs"
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-02
acceptance: "user:2026-12-02:prepare-ready-to-publish; scoped candidate preparation"
-->

## Authority and selection

The owner instructed us to finish open implementation and get Stavel ready to publish, following the recommendation to retain version 0.1.0 and the existing bundled mdcomposer build snapshot. This records those preparation inputs. It authorizes no registry write, account change, source push, stable 1.0 promise or replacement of a real user skill. The final publication instruction must identify the reviewed artifact, version, channel and authenticated method.

- Package: @worklogiq/stavel 0.1.0, matching package.json and VERSION. The proposed public dist-tag is latest; final publication must confirm it.
- Dependency delivery: retain the repository-contained @worklogiq/mdcomposer 0.1.0 build snapshot at source revision d5bd0b7b73a4ed14793cda379eb28228082787ab. Its archive SHA-256 is 6ea7d0aabaa953036b720cd350a0b4190152755f7d0ca4a6d793c321f8376415; lockfile integrity is checked separately. Consumers receive bundled executables and notices; the archive remains an excluded source build input. Upstream mdcomposer publication is not a prerequisite.
- Adoption: preserve default baseline version 1 and its committed hash. Package/skill refresh never silently upgrades repository baselines.
- Hosts: preserve selected Codex/Claude Code adapters, user scope by default, explicit optional project scope, explicit refresh and no npm install hook. Discovery, invocation and same-name selection still require actual host evidence.
- Compatibility: preserve Node >=20.19.0 and the declared Windows/Linux checks on Node 20/22/24/26. Record actual patch versions and skips. Local runs are not remote CI evidence, and untested cells remain explicit.
- Publication preparation: use the operator runbook (archived; see historical context). Manual authenticated publication is a viable initial route; automated publishing is not a prerequisite. Authentication, scope rights, final source revision and candidate acceptance remain unestablished by this selection.

## Scoped dependency amendment

This supersedes the draft [snapshot contract](dependency-snapshots.contract.md)'s implication that publishing Stavel necessarily removes the snapshot. Retain it until an actual upstream replacement is explicitly selected and qualified. Refresh rules, source ownership, archive immutability, notices, reproducibility and lockfile verification remain unchanged. No dependency archive or runtime dependency field changes.

## Verification and limits

Existing snapshot/runtime trials support this delivery mechanism, not final candidate acceptance. Current audit found incomplete-runtime fallback and optional build-notice defects; both require correction and fresh verification. Public managed-setup documentation is also being reconciled. Freeze the resulting source and exact package after these changes.

This is an agent-authored scoped interpretation of the continuing preparation instruction, preserving the concrete recommended existing inputs. No host/CI gate, unsupported compatibility claim or publication authority is manufactured.

## Historical context (archived)

- [operator runbook](../../../_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.runbook.md)
