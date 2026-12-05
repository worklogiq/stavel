# Unscoped Stavel npm package

<!-- mdcomposer:meta
title: Unscoped Stavel npm package
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-04
acceptance: user:2026-12-04:publish-unscoped-stavel
-->

The owner explicitly requests publication under `stavel` and a migration path from `@worklogiq/stavel`. This supersedes the npm package identity selected by the restart and earlier release-input decisions. Product name, CLI executable, skill name, version 0.2.0, public npm registry, latest channel, current repository, baseline version 1 and build dependency snapshot remain selected.

The actual instruction is: "can we go ahead and publish under \"stavel\" and then like redirect that other package, or remove it?" The earlier instruction authorizes commit, push, PR creation, merge and publication; the owner has completed npm login. Source: user:2026-12-04:publish-unscoped-stavel.

The authenticated registry lookup returned E404 for `stavel`; this is evidence of no visible published package, not a reservation or guaranteed first-publication permission. Actual publication must establish name acceptance. Never claim the name is secured from website search or the lookup alone.

Publish and verify `stavel@0.2.0` before changing the old package. Select deprecation of all `@worklogiq/stavel` versions with the exact message: "This package has moved to stavel. Install stavel instead: npm install --global stavel@0.2.0. See https://github.com/worklogiq/stavel for migration instructions." npm deprecation displays a warning while preserving existing downloads; it is not an automatic redirect. Do not unpublish, replace old version bytes, transfer ownership or create a forwarding runtime/dependency.

Update package/lock identity, bundled development owner lookup, package integration tests and current public install/import examples. The native CLI and skill entrypoints remain unchanged. Document removal of the old global package before installing the new one to avoid their shared executable-name conflict. Existing adopted configuration, owned skill contents, templates and baseline pins must remain protected.

The prior scoped 0.2.0 candidates and their proofs remain preserved, unpublished history. They are not approved bytes for this changed package identity. Build a clean exact-commit unscoped candidate, run the full suite/check and hosted matrix, inspect actual pack/export payloads and repeat installed runtime and registry checks. Record its new digest separately. Publication and deprecation outcomes remain open until actually observed.

This record is a local release decision, not a portable adopter default. The [npm deprecation documentation](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/) supports the chosen migration mechanism; the [unpublish policy](https://docs.npmjs.com/policies/unpublish/) describes removal's permanent effects.
