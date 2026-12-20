# Building and verifying this checkout

<!-- mdcomposer:meta
title: "Building and verifying this checkout"
kind: "overview"
state: "draft"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-19"
-->

Use Node 20.19 or newer and run commands from the repository root. Run `npm ci` for a fresh installation. The [build](build.tool.mjs) emits the distribution. The [test runner](test.tool.mjs) discovers TypeScript tests and executes compiled suites, including the root package tests.

1. Run `npm run build` and `node dist/stavel.cli.cjs help` to check command discovery.
2. Run `npm test` and `npm run check`. If a new test is absent, check its suffix and the runner's ignored directories before trusting the result.
3. Run `npm run pack:check` to inspect distribution inputs. A missing notice or catalog asset requires fixing the input before rebuilding.

Add only checkout-specific tasks here. Public operations belong in [src](../src/README.md) and follow the [local profile](../docs/internal/dev/project-profile.overview.md). A new test belongs with its behavior owner.
