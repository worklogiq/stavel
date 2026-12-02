# Contributing to Stavel

<!-- mdcomposer:meta
title: "Contributing to Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-02
-->

Read [AGENTS.md in the source repository](https://github.com/worklogiq/stavel/blob/main/AGENTS.md) before changing this repository. It routes the framework rules, local profile and current work owners.

Use Node satisfying [package.json](package.json) (currently >=20.19.0), with npm:

~~~sh
npm ci
npm run build
npm test
npm run check
~~~

npm test runs at most four test files simultaneously to bound Git/Node and filesystem contention. Every discovered test file and explicit concurrency case still runs with its existing assertions and timeouts.

Use a task branch and keep changes scoped to the relevant capability or contract. Inspect current work with:

~~~sh
node dist/stavel.cli.cjs status
~~~

Place focused tests beside their source owner, API integration tests beside src/index.ts and package checks beside package.json. Preserve supported behavior, refusal/recovery paths and existing evidence; see the [testing guide](docs/internal/dev/test-placement.guide.md) for the configurable framework choices.

The source AGENTS entrypoint routes local architecture and testing obligations. Use the [extension process](docs/internal/process/framework-extension.policy.md) for convention changes. The [contribution profiles guide](docs/internal/dev/contribution-profiles.guide.md) covers reusable profiles and rule packs. [Public guides](docs/public/index.md) cover user-facing behavior. Changes to catalogued portable docs change complete skill output: rebuild and verify the resulting package/export, without rewriting historical evidence or a consumer's baseline pin.

Follow the selected [commit convention](docs/internal/dev/commit-conventions.guide.md). Commit, push, merge, release and guard exceptions require actual authorization; local guards remain effective. PR descriptions should explain the user-visible result, relevant checks and material limitations. Do not publish a package or bypass a guard to complete a contribution.
