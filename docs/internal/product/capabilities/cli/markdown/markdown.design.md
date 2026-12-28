# Markdown tools and link integration

<!-- mdcomposer:meta
title: "Markdown tools and link integration"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

## Scope and current evidence

Use `stavel docs --help` for the supported offline commands. The adapter checks
the bundled mdcomposer helper, restricts arguments to local Markdown operations
and forwards their output and exit status. The [registry dependency](../../../contracts/distribution/dependency-snapshots.contract.md)
adds standalone upstream commands including network acquisition. They remain
outside this interface. Stavel owns its own skill export and philosophy sources.

Delegate Markdown parsing and composition to mdcomposer. Stavel wraps heading
and link inspection and path-aware rebasing for its plans and checks.

The [transport contract](document-integrity.design.md#the-process-boundary)
is implemented by src/cli/docs-transport.cli.ts and the helper digest in
scripts/build.tool.mjs. Validate both the checkout and the relocated bundle.
The [operator contract](../../../../../public/framework-cli.contract.md#documentation-transport)
describes output, refusal and limits. A build pin checks pairing. It does not
authenticate the distributor or validate Markdown semantics.

On Windows, writes to an inherited pipe can block the thread that owns
cancellation. Start a Node relay lazily for each used process output channel.
Its stdin supplies backpressure. The parent owns the helper, deadline and
private spool, waits for relay exit and terminates each relay on abort.
A stalled recipient must not delay cancellation or strand a descendant.

## Decisions, constraints and rationale

Do not fork generic Markdown mechanics into Stavel. Preserve fenced examples, reference/image links and composition imports when rebasing; unsafe local destinations produce diagnostics or refusal. Spawning the packaged tool is distinct from running arbitrary target scripts.

## Verification and gaps

Existing tests cover links with spaces, titles and fragments, reference and image rebasing, imports and fenced examples.
The docs transport tests cover launch, bounded output, malformed arguments,
destination conflicts and exclusions. Package tests cover exact import offsets,
mapped links, stale sources, helper identity and [offline qualification](../../../contracts/distribution/published-mdcomposer.verification.md).

## Planned delivery and owners

The separate mdcomposer repository remains the generic implementation owner. Stavel owns its policy integration and packaging contract.

[source boundary](../../../../../../src/markdown/markdown.service.ts) | [CLI architecture](../cli.design.md) | [public CLI contract](../../../../../public/framework-cli.contract.md) | [initiative requirements](../../skill/guided-workflows/guided-workflows.requirements.md)
