# From a command to its implementation

<!-- mdcomposer:meta
title: "From a command to its implementation"
kind: "overview"
state: "draft"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-19"
-->

Start with [index.ts](index.ts) for supported library exports and the [CLI contract](../docs/public/framework-cli.contract.md) for command syntax. The cli directory handles argument parsing and presentation. Follow each operation to the corresponding domain such as configuration, planning, migration or work. Put reusable decisions in the owning service so programmatic and command callers agree.

For a new behavior, update its contract and the [capability design](../docs/internal/product/capabilities/cli/cli.design.md), add an adjacent test and exercise the built public entry. Keep repository automation in [scripts](../scripts/README.md) and distribution assertions in package.test.ts. Preserve preview, refusal and recovery behavior. Generated JavaScript and declarations live in dist.
