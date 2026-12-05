# Retain the Worklogiq npm scope

<!-- mdcomposer:meta
title: Retain the Worklogiq npm scope
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-05
acceptance: user:2026-12-05:restore-scoped-stavel
-->

The owner selects `@worklogiq/stavel` and asks to revert the changes supporting the unscoped npm name. This supersedes the [unscoped-name decision](unscoped-package-name.decision.md). The [rejected publication and its qualification](release-0-2-0-unscoped-candidate.verification.md) remain unchanged historical evidence.

Restore the scoped package/lock identity, distribution owner lookup, package imports and installation paths in tests, public install examples and local profile. Remove the proposed package migration, deprecation and name-resolution instructions from current guidance. Product, CLI and skill names remain Stavel/stavel; version 0.2.0, baseline version 1, repository and build dependency snapshot remain selected.

No scoped-package deprecation, deletion, forwarding package or npm Support request is needed. The rejected unscoped archive is not a publishable artifact for the restored identity. Keep release work active for qualification and publication of the exact scoped candidate under the existing release authorization; this restoration does not claim either occurred. Preserve completed qualification records and the original npm rejection rather than rewriting their checksums or outcomes.

## Restoration verification

On 2026-12-05, the full local npm test run on Windows Node 20.19.6 passed: 542 tests, 541 passes, zero failures and one platform permission skip. npm run check passed formatting, repository checks and the existing 40 explicit lint allowances. Package metadata, lock identity, distribution lookup and package/distribution tests match their pre-rename versions at 4ad612d. Existing package tests exercised actual scoped installation and imports. No registry writes were performed by this restoration; a read-only registry query confirmed latest remained 0.1.0.
