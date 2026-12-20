# Starting a philosophy pack repository

<!-- mdcomposer:meta
title: "Starting a philosophy pack repository"
kind: recon
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-19
-->

The [December 9 idea](../../../../ideas/idea-initialize-a-repository-for-philosophy-pack-auth-3e4d643d4bb2.recon.md) asks how a team could start authoring a reusable philosophy pack in a GitHub repository. This is a discovery proposal. The work record preserves the original request identity with a public summary. The scenarios below are proposed evaluation criteria.

## What works today

A producer who already has a manifest can run `stavel philosophies inspect --source-root PATH --json` offline. The [CLI contract](../../../../../public/framework-cli.contract.md#local-philosophy-packs) describes how inspection checks the declared content and support files. A consumer selects subjects and targets, reviews adoption and later updates its lock. Those consumer selections belong to the consuming repository.

The missing step comes before inspection. A team with an empty repository needs to know which files to create, how to assign a durable identity to its first subject and how to keep referenced content portable. The existing [pack requirements](philosophy-packs.requirements.md) remain the authority for what the reader accepts.

## Candidate author journey

1. In a local checkout, choose the pack's identity and first subject. Explain which fields identify the pack and which fields can change when a document moves.
2. Preview the proposed manifest, source document, support references and contributor instructions. Identify collisions in a populated repository before writing. Preserve local prose, unrelated files and existing repository policy.
3. Create the reviewed files, inspect the result offline and follow a relative link from the first subject. Repeat setup and verify that it preserves an author's edits.
4. From another disposable consumer, inspect the same source, preview one selection, adopt it and review an update after editing the subject. Check that local additions survive and that the producer did not acquire a consumer lock as a side effect of authoring.

## Questions before design

- Should this be an initialization profile or a separate producer operation? Compare the minimum files and permissions required in both an empty project and a repository already using Stavel.
- How should existing manifests, duplicate identifiers, unsupported versions, missing support files and an interrupted write be reported and recovered? Require a repair path that leaves the original material available.
- Which examples and optional checks should a team receive? Qualify the local workflow without a network connection. Treat remote creation, credentials, CI installation, tagging and publication as separate choices requiring explicit authority.

Review these questions with the [pack design owner](philosophy-packs.design.md) before promoting the idea. No producer command or release policy has been accepted.
