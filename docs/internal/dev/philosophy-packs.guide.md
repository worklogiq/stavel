# Repository-hosted philosophy packs

<!-- mdcomposer:meta
title: "Repository-hosted philosophy packs"
kind: guide
state: draft
audience: public
owner: repository-maintainer
updated: "2026-12-24"
-->

Use a complete Stavel runtime whose `stavel philosophies --help` exposes the operations below. A source implementation or matching package version alone does not prove an installed CLI or skill has them. The [CLI contract](../../public/framework-cli.contract.md) and actual command help own arguments/effects; this guide owns the agent/operator workflow. Selected engineering guidance remains in its actual philosophy owner, not this guide or the generic [extraction matrix](philosophy-extraction.overview.md).

For Git acquisition, place philosophy-pack.json at the repository root. Selecting a [pack in a subdirectory](https://github.com/worklogiq/stavel/issues/20) remains future work. Acquisition retrieves a declared closure for local use. Keep restricted source, caches and composed policy out of public distributions.

## Inspect existing authority

Read the actual root instructions, [resolved configuration](configuration.contract.md), philosophy index, existing canonical policy and relevant enforcement. Reuse accepted source/selection decisions. A composed local philosophy is the canonical reading surface: inherited full content plus authored local additions and explicit exceptions. The source closure is a pinned composition input outside that hierarchy.

```sh
stavel philosophies inspect --source-root /path/to/pack --json
stavel philosophies status --target /path/to/project --json
```

Inspect validates a local manifest and declared Markdown closure without adoption. Status reads `.stavel-config/philosophies.lock.json`, its selected cache and managed envelopes offline. `not-adopted` means no accepted local pack; `intact` means those pinned bytes/pointers match; `modified` means source/target verification failed; `invalid` means the lock cannot be read or validated. Authored-only changes outside the managed envelope are allowed. These states do not describe upstream freshness or semantic policy acceptance. Damaged/invalid status exits 1; otherwise status exits 0.

## Explicit repository acquisition

Acquisition uses existing Git authentication and an explicit cache outside the consumer. Ordinary local inspection and status remain offline and read-only:

```sh
stavel philosophies inspect --acquire --repository example/engineering --ref v1.0.0 --cache-root /external/cache/philosophies
```

This flag contacts Git and writes the selected cache, including during a consumer preview. It conflicts with `--dry-run`; acquire first, then inspect or plan against the returned `acquired.packRoot` and immutable `acquired.source`. Credential-free `--remote` can select another HTTPS host, Git SSH remote or existing local Git repository. Credentials remain in the existing Git authentication mechanism. Ref/transport errors are sanitized; URLs with credentials, query strings or fragments refuse.

The service fetches one shallow ref with blob filtering, then materializes only the validated manifest and bounded declared Markdown closure from immutable Git blobs. A server without filtering may transport additional Git objects; the materialized-content bound does not claim to bound that complete object stream. Source scripts, checkout hooks and dependency installation are not invoked. Symlink/submodule inputs and cache junctions refuse. The external cache is a source input, not accepted consumer policy. Saved plans and later inspection work offline.

Direct adoption can omit a request file: supply `--source-root`, `--repository`, `--ref`, `--revision`, `--instruction`, and `--select ID=TARGET` with an authored `--template FILE`. Multiple pairs and profile IDs use comma-separated `--select` / `--profiles`; unusual path spellings and review receipts retain the structured request route. Explicit acquisition flags can replace local source/revision. Profile-only adoption needs `--profiles` and no document template. Update can reuse existing canonical targets.

## Select a sibling pack or refresh a subject

Inspect a nested manifest with `--source-root CHECKOUT --pack-dir RELATIVE_DIRECTORY`.
Keep the directory and provider in the structured request's source together
with the repository, ref and immutable revision. An identical revision at a
different directory does not establish the same origin.

Preview `philosophies update --target PATH --input FILE --only SUBJECT`
before applying. Review affected links, governing guidance, local supplements
and retained profile choices. Incompatible dependencies require a broader
review. Keep the lock, cached sources and managed documents together when
recovering. A mixed lock requires a reader that understands per-subject pins.

Use `philosophies status --target PATH --upstream --input FILE` with just
`packRoot` and `source` to compare an explicit local checkout. Missing or
unverified upstream evidence leaves freshness unknown even for intact local
bytes. A comparison never grants enforcement or activation authority.

## Prepare adoption or an explicit update

Supply an input JSON file with these actual command fields:

| Field | Meaning |
| --- | --- |
| `packRoot` | Explicit local Git repository root containing the pack. Relative paths resolve from CLI working directory; an absolute runtime path avoids ambiguity. |
| `source` | `{repository, ref, revision}` with an owner/repository identity and a full immutable Git commit. The local ref and exact manifest/selected bytes must match that commit. The repository label is not a remote permission check. |
| `selections` | Stable document IDs and canonical root-relative Markdown targets. First adoption supplies the complete authored Markdown `template` string for each target. |
| `alignment` | `{confirmed: true, instruction: ...}` naming actual task/owner authorization, not fabricated acceptance. |
| `semanticReviews` | Optional exact `{id, target, sha256, source}` records after applicable concrete semantic review. |
| `profiles` | Optional selected canonical configuration profile IDs. Omission on document update preserves accepted profile pins. |
| `profilesOnly` | Update-only boolean retaining every written document pin, cache and authored/managed target byte while explicitly updating selected profiles. |

Keep runtime checkout paths out of standing repository policy. Retain actual copyright/ownership notices and complete applicable engineering content. New templates supply the repository's required metadata and exactly one standalone insertion marker:

```md
<!-- stavel:philosophy-source -->

## Local additions

## Scoped exceptions
```

The marker is replaced by the supported include mechanism. The tool does not invent local metadata, policy text or acceptance. Put local elaborations outside the managed envelope, which runs from the associated source directive through the generated region's end. An exception records the inherited obligation/document identity, scope, rationale and actual acceptance source. For an existing policy, deliberately reconcile the first-adoption template; do not automatically copy the complete old policy into local additions as a permanent competing authority.

```sh
stavel philosophies adopt --target /path/to/project --input /path/to/request.json --preview
stavel philosophies update --target /path/to/project --input /path/to/update-request.json --preview
```

Default behavior is the same no-target-write preview. Preparation uses bounded temporary staging and verifies immutable Git objects; it performs no network acquisition or source code execution. A source checkout matching only a branch name or repository label is insufficient. An explicit downgrade adds `--allow-downgrade`; do not put `allowDowngrade`, `root` or `mode` in the input file. Existing baseline pins and unrelated work remain protected. Selection addition/removal/retargeting and source-repository changes currently require a separate preservation migration; do not simulate them by editing the lock.

Document updates omit `profiles` to retain existing enforcement pins. To update only configuration profiles, select `profilesOnly: true` in the request or `--profiles-only` with direct CLI selections. Document IDs/targets must match accepted selections; their source/version/cache and complete current bytes remain unchanged. Profile version immutability and downgrade controls apply independently. Profile changes still require their exact review proposals when applicable; preserving documents does not accept new enforcement automatically.

## Resolve semantic review and retain a checked plan

First adoption of an existing unmanaged target, and updates affecting authored exceptions, can return `state: review-required` with exit 2 and no apply-ready plan. Read the full proposed content against old policy, accepted local requirements, selected source and actual enforcement. An empty/ambiguous exception structure is not a natural-language compatibility guarantee.

For each actual accepted review, copy the proposal's `id`, `target` and `reviewSha256` into input `semanticReviews` as `id`, `target` and `sha256`, adding the real review/acceptance `source`. Never invent that source or automatically acknowledge a review request. The digest binds before/after bytes, source closure, selection, target, template and configuration inputs. Changed inputs need a fresh proposal. A scoped task/design acceptance may already supply authority under the repository's policy; do not add an unrelated permission ceremony.

Before AI-authored semantic extraction/reconciliation, identify its actual sources and nondeterministic judgment under [change provenance](change-provenance.guide.md). Exact historical restoration, deterministic composition and applying fixed reviewed bytes remain distinct claims. Structural checks and source counts do not prove semantic fidelity.

Only a successful raw `MigrationPlan` is apply-ready. Retain it by redirecting stdout to a file outside the target; a review-required response is not a plan:

```sh
stavel philosophies adopt --target /path/to/project --input /path/to/request.json > /path/outside-target/adoption.plan.json
stavel apply --plan /path/outside-target/adoption.plan.json --dry-run
stavel apply --plan /path/outside-target/adoption.plan.json
```

Repeat with `update` for an explicit source movement. Alternatively, `adopt|update --apply` prepares and applies through the same checked engine; `--apply --dry-run` preflights without maintained writes. `--preview` conflicts with `--apply`, and command-level `--dry-run` requires `--apply`. There is no `--output` option.

## Verify and recover without losing authorship

A saved plan embeds exact verified source/document/lock bytes and applies offline without the original checkout. It still refuses stale consumer/config/cache/target inputs. Unexpected managed body or pointer edits must be investigated, not overwritten or blessed by hand-editing hashes. The supported lock/cache are required offline inputs and must remain private when the source is private.

Application uses the existing migration writer lock, snapshots and journals. OS failures can leave partial writes; use the reported actual journal and preserve intervening work:

```sh
stavel philosophies resume --target /path/to/project --journal .stavel/journals/ACTUAL_PLAN_ID.json
stavel philosophies rollback --target /path/to/project --journal .stavel/journals/ACTUAL_PLAN_ID.json
stavel philosophies status --target /path/to/project --json
```

Recovery commands explicitly mutate and have no dry-run option. Feature recovery requires a journal containing a philosophy lock transition; use the actual owning recovery command for other journals. Rollback of an interrupted/applied operation is distinct from choosing an older upstream version. Verify local status, links and relevant repository checks afterward, preserving the actual review/evidence source and remaining limitations.

## Configuration and initialization

The optional `philosophies` profile/topic stores desired pack source/ref and explicit canonical selections, as defined by the [configuration contract](configuration.contract.md). It contains no personal checkout path or immutable accepted lock/cache state. Selecting policy does not acquire or accept it. The same resolver/serializer preserves existing baseline pins and selected custom topic paths.

`stavel init --with /path/to/request.json` composes that explicit aligned local adoption request into the repository child before the existing repository/skill all-child preflight. Use the same request fields above; request files are bounded at 1 MiB and reject root/mode/downgrade injection. The repository effect embeds checked cache/document/lock bytes under projected metadata/configuration, while retaining actual consumer before-hashes. Generic philosophy seeds are omitted for this selected reference; existing accepted policies are retained for explicit semantic reconciliation. Reserved instruction/framework targets and repository/skill effect collisions refuse before either child writes.

Init keeps the existing repository-then-skills result and owning recovery journals. It creates no independent post-init adopter or cross-root atomicity promise. Existing unmanaged target conflicts return the same concrete review proposals with exit 2. A saved complete init envelope retains all effects and can preflight/apply offline; ordinary init without `--with` honors existing pack ownership rather than restoring generic bytes over managed policy. Pack updates remain explicit `philosophies update` operations.

Shared improvements remain explicit upstream proposals with separate authorized delivery. Normal `stavel update` and `stavel skills update` refresh managed skills; they do not move philosophy pins. Direct Git acquisition is explicit; release-archive acquisition remains outside this interface. Selection addition/removal uses the checked preservation migration described by command help; retargeting and source-repository changes still require separate preservation work.
