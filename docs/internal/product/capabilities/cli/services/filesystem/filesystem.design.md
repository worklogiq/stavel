# Filesystem containment and preservation

<!-- mdcomposer:meta
title: "Filesystem containment and preservation"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-26
-->

## Shared responsibility

Own target-root normalization, contained relative paths, symlink/junction refusal, collision detection, hashes/canonical serialization, guarded file reads/walks and exclusive creation. These are shared operations consumed by several features; they are not a standalone CLI command.

Implementation: [src/filesystem.service.ts](../../../../../../../src/filesystem/filesystem.service.ts). This document records the local boundary and verification obligations, not a claim that a filename proves architecture.

## Behavioral verification

Test relative/absolute/traversal/drive/NUL inputs, canonical aliases, symlink and parent-file cases, case-insensitive collisions, duplicate destinations, deterministic serialization and existing-file refusal with real temporary paths. Existing framework tests cover a subset through public operations; dedicated helper contracts remain incomplete.

[Service verification matrix](../../service-verification.test-plan.md) owns the explicit coverage gaps. Reuse fixtures where useful; test outcomes rather than private implementation shape.

## Consumers and change contract

[CLI architecture](../../cli.design.md) maps consumers and source ownership. Preserve accepted effects/errors and public-library consumers during changes. Material boundary changes update this owner and affected feature docs; shared definitions are not copied into every feature.

## Repository scan repair

The 2026-12-03 VIBE task authorizes an AI-assisted repair based on the first-install report. These source transformations are nondeterministic agent judgments; fixed CLI serialization does not establish semantic correctness.

Asset enumeration retains walkFiles, now using an iterative queue without recursive result spreading. Repository evidence uses repositoryFiles: within a Git working tree it obtains tracked and untracked, nonignored names through read-only git ls-files with NUL delimiters. Tracked deletions are skipped; tracked files covered by ignore patterns remain candidates. Existing generated/dependency and hidden-directory exclusions remain in force. Every returned candidate retains contained-path and symlink/junction checks. A Git inventory error refuses rather than falling back to scanning a potentially enormous ignored tree. Non-Git inputs use the bounded-by-directory iterative walker and its explicit exclusions; this fallback does not interpret .gitignore.

Inventory subprocesses have explicit timeout/buffer bounds and never run repository scripts or contact a service. Read errors identify the file. A file disappearing after inventory refuses with its name instead of reaching a null digest operation. The colocated filesystem and decisions suites exercise a synthetic 150,000-file directory, real Git ignore/tracked-deletion behavior and a deterministic disappearing-input boundary. These fixtures do not measure the adopter's 160 GB repository.
