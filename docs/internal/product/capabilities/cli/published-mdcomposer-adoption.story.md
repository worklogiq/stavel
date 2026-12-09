# Adopt the qualified published mdcomposer dependency

<!-- mdcomposer:meta
title: "Adopt the qualified published mdcomposer dependency"
kind: story
state: draft
audience: internal
owner: "cli"
updated: 2026-12-09
externalIssues: [{"provider":"github","id":"13","url":"https://github.com/worklogiq/stavel/issues/13","relationship":"tracks"}]
-->

## Outcome and scope

Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.

## Existing context and governing requirements

The package currently uses a vetted temporary development input. The actual published artifact must qualify before changing dependency acquisition.

[Governing repository design or policy](../../contracts/distribution/dependency-snapshots.contract.md). [Native Stavel work task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246](../../../tasks/task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246.recon.md).

## Acceptance

- [ ] Audit vendored tarballs, file/sibling inputs, frozen locks, build docs and provenance; choose the qualified registry version.
- [ ] Verify fresh install, composition behavior, executable and portable skill parity; preserve the bundled runtime closure.
- [ ] Retire obsolete archives only when replacement, retention needs and recovery are verified.

## Dependencies and next action

Blocked on actual qualified mdcomposer npm publication and coordinated with the active configuration cutover.

Next action is to review the cited authority and inventory actual inputs before selecting a design or implementation.

## Non-goals and lifecycle

No package publication, dependency changes, obsolete artifact removal or interruption of the active cutover during capture.

This task is planned and unstarted. Open architecture choices remain subject to review.

## Related backlog owners

- [Upstream mdcomposer publication and registry verification](https://github.com/worklogiq/mdcomposer/issues/2).
