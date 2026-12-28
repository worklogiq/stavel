# Published mdcomposer adoption

<!-- mdcomposer:meta
title: "Published mdcomposer adoption"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

## Scope, decision and sequence

The maintainer's 2026-12-28 EXECUTE instruction authorized the existing
[adoption TASK](../../../tasks/task-adopt-the-qualified-published-mdcomposer-depende-b87f88e38246.recon.md)
and [issue 13 scope](../../capabilities/cli/published-mdcomposer-adoption.story.md).
Apply the [dependency contract](dependency-snapshots.contract.md) in one change.
Verify public identity and bytes first. Switch just the development input, preserve
the bundled runtime and licenses, restrict the helper to local operations, then
qualify a clean checkout and both distribution forms. Keep upstream ownership,
philosophy selection, trust, Git source verification and adoption independent.

## Acquisition

Unauthenticated HTTPS GET of the [npm version](https://registry.npmjs.org/@worklogiq%2fmdcomposer/0.2.0)
and its [public tarball](https://registry.npmjs.org/@worklogiq/mdcomposer/-/mdcomposer-0.2.0.tgz)
succeeded. Verify downloaded bytes independently before extracting. The manifest
and registry agree on @worklogiq/mdcomposer 0.2.0, MIT, Node >=20.19.0 and
worklogiq/mdcomposer. The archive contained 52 regular files, including LICENSE,
transitive notices, CLI, CommonJS and ESM libraries and declarations, guides
and skill. No runtime package dependencies. The upstream changelog still describes
a candidate. The actual public response and bytes establish availability.

| Check | Matched value |
| --- | --- |
| Bytes | 399141 |
| SHA-256 | `af69b76624a1f94901587ab16dd3a906d0dbd0b3e5e97152371a1dd36cf5fb6a` |
| Registry, downloaded and locked integrity | `sha512-uJPeFsrV/gCX++QvEggXHuNF57SfPBm+0utZFFgzcumbGqtx5DkiDG7jJIhij36Udt66/ZJvJlkKDpOyJGTbMQ==` |
| CLI SHA-256 | `4928dc02683563a8ef8e17b9c42005de077a5c081f522a68a0fc9c73a1f35209` |

The maintainer supplied qualified revision
`46602ba7b5319d22758241ebbcd297d85d0850ce` and the matching archive identity.
Registry metadata omitted gitHead. No independent source rebuild is claimed.

Use `npm install --package-lock-only --save-dev --save-exact --ignore-scripts --no-audit --no-fund @worklogiq/mdcomposer@0.2.0`.
Compared the manifest and lock with the pre-change working copies. Only the
development pin and its resolved version, URL and integrity changed. All three
[historical digests](../../../../../tools/vendor/README.md) matched. No active file
or sibling override remains. Retain the archives for their original locks and
[recovery](dependency-snapshots.contract.md#recovery).

## Isolated qualification

Windows, Node 20.19.6 and npm 10.8.2. Copy the working sources and catalogs
outside the repository without node_modules, dist, tools, overrides or sibling
projects. Run `npm ci --registry=https://registry.npmjs.org --cache EMPTY_DIRECTORY --no-audit --no-fund --prefer-online`.
The clean install and subsequent offline build passed. Compared all 14 old
CommonJS exports with their current types. Four additions cover bundles and
acquisition. Stavel's docs command allows only local Markdown operations.
Upstream acquire can contact GitHub even during preview. Bundle creation,
verification, transformation, upstream skill export and acquisition remain
outside this wrapper.

The package, docs transport and philosophy composition tests passed 18/18 in
the isolated build. Reproduce through `npm test`. They cover format 1, stale
source and mapped destination refusal, targetMap, exact UTF-16 import offsets
and byte hashes, BOM, CRLF, authored links, encoded targets and anchors, audience
and metadata errors, saved-plan collisions, malformed arguments, helper
substitution, bounded transport and cancellation. The package and exported
skill contain the upstream CLI bytes, MIT license and transitive notices.

Pack with scripts disabled and install the archive offline into a separate
consumer. Only Stavel installed. A strict NodeNext consumer compiled against
the public package and rules entry points. CommonJS and ESM checkPolicy ran.
Export the installed skill and move its directory. With fetch and socket
connections blocked, run docs lint and docs plan --json on 20 local documents
each containing a heading and 120000 characters. Checkout, installed and moved
skill produced the same 2407772-byte plan against that fixture. A 1024-byte
ceiling refused output. No acquisition attempt or document write occurred.
These scoped observations preceded final integration review.

## Combined build

Repeated the offline Markdown comparison on the combined correction and
dependency build. The source, installed and relocated runtime SHA-256 was
`f7d5ea82bd6c5270595e4571dc38eee7dbad33d4532d2cc43e26a1c5c96b065a`.
All three contained the exact licensed helper and notices. Each passed lint,
rejected the acquisition and bundle operations, enforced the lowered ceiling
and produced identical plan bytes on the same fixture. Plan SHA-256 was
`6c829f46c1540c04db26f29a32ba8117178c8f981c2bdab3f03d7a6a4c6cedc4`
including its machine-specific root. The offline installed combined archive
also passed strict public declaration compilation and both module entry points.
This evidence covers local adoption only. No upstream or downstream mutation.

## Final independent review

An independent reviewer downloaded the public registry artifact and compared
all 52 files against the installed package. The digest, byte count, three
retained archives and license checks matched. Following the TASK status
rendering correction, source, installed and relocated runtime SHA-256
was `3fa58c6ab3f55efa56285fd98da979bf8489c7507c6cc791595b5427330e669c`.
The reviewer reproduced identical format-1 output against BOM, CRLF and an
encoded local link. All 18 negative invocations refused and inputs remained
unchanged. The helper digest and full notices still matched. All three
adoption criteria passed independent review for this local scope.
