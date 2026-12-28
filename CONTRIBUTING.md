# Contributing to Stavel

<!-- mdcomposer:meta
title: "Contributing to Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-26
-->

Read [AGENTS.md in the source repository](https://github.com/worklogiq/stavel/blob/main/AGENTS.md) before changing this repository. It routes the framework rules, local profile and current work owners.

[Stavel 0.4.0](docs/public/release-0-4-0.overview.md) is published on npm. For changes since that release, build and test the checkout. A matching version label alone cannot establish that a local build matches the registry artifact.

For Stavel changes, compare the experience of a new user and an existing adopter. Record any action, compatibility limit and recovery check with the change. A short reason in the existing review suffices for no adopter impact. The proposed release declaration workflow remains in DESIGN. The distribution contracts index in the checkout tracks its review.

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


## Local source tooling

This repository selects Prettier through [.prettierrc.json](https://github.com/worklogiq/stavel/blob/main/.prettierrc.json); it is a local development choice rather than an adopter requirement. Run npm run format to format source/tooling and npm run format:check to verify it. Historical documentation/pins are excluded.

Edit [the canonical tooling topic](https://github.com/worklogiq/stavel/blob/main/.stavel-config/tooling.config.json) for source suffixes, per-tool enablement, file/pattern limits, exclusions and ratchet debt. npm run lint runs selected checks; npm run check includes formatting and the same source ratchet while retaining framework health checks. The [public lint guide](docs/public/linting.guide.md) describes portable optional behavior, and the [local profile](https://github.com/worklogiq/stavel/blob/main/docs/internal/dev/project-profile.overview.md) records this repo choice.

After reducing an over-limit file, preview npm run lint:tighten -- --instruction "Actual reviewed source"; add --apply only for the reviewed update, then run npm run format. Normal lint/check never grows or rewrites debt.

Keep production implementations and tests in the existing src/<owner>/ directory. Put stable domain and operation input/output contracts in its canonical *.types.ts file; import shared contracts rather than copying matching shapes. The source root holds the package index, its API tests and the shared framework.types.ts boundary. See the [local source ownership policy](https://github.com/worklogiq/stavel/blob/main/docs/internal/dev/project-profile.overview.md#local-source-ownership-and-type-contracts) and [structure evidence](https://github.com/worklogiq/stavel/blob/main/docs/internal/product/capabilities/cli/checking/structure-followup.verification.md).
