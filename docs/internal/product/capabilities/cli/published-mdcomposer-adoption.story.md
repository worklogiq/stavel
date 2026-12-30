# Adopt the qualified published mdcomposer dependency

<!-- mdcomposer:meta
title: "Adopt the qualified published mdcomposer dependency"
kind: story
state: draft
audience: internal
owner: "cli"
updated: 2026-12-28
externalIssues: [{"provider":"github","id":"13","url":"https://github.com/worklogiq/stavel/issues/13","relationship":"tracks"}]
-->

## Outcome and scope

Replace temporary development dependency inputs with a verified published package when the approved registry version becomes available.

## Existing context and governing requirements

The capture used a temporary development input. Replacing it required independent verification of the actual public artifact.

[Governing repository design or policy](../../contracts/distribution/dependency-snapshots.contract.md). [Native Stavel work task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246](../../../tasks/task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246.recon.md).

## Acceptance

- [ ] Audit vendored tarballs, file/sibling inputs, frozen locks, build docs and provenance; choose the qualified registry version.
- [ ] Verify fresh install, composition behavior, executable and portable skill parity; preserve the bundled runtime closure.
- [ ] Retire obsolete archives only when replacement, retention needs and recovery are verified.

## Dependency disposition

At capture, publication blocked adoption during the configuration cutover.
On 2026-12-28 the maintainer authorized replacement. The [qualification record](../../contracts/distribution/published-mdcomposer.verification.md)
ties the public registry artifact to the qualified bytes. The checkout now selects
the exact development dependency `@worklogiq/mdcomposer@0.2.0`. Historical
archives stay available for replay. The native TASK owns review and disposition.

## Non-goals and lifecycle

No package publication, dependency changes, obsolete artifact removal or interruption of the active cutover during capture.

Local adoption leaves publishing, configuration activation and downstream changes outside scope.

## Related backlog owners

- [Upstream mdcomposer publication and registry verification](https://github.com/worklogiq/mdcomposer/issues/2).
