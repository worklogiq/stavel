# Release artifact and publication preflight

<!-- mdcomposer:meta
title: "Release artifact and publication preflight"
kind: runbook
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

This procedure implements the preparation boundary of [rel-01](./rel-01.execution-slice.md). Its [verification record](./rel-01.verification.md) contains the actual provisional trial. It does not authorize publishing, version changes, tags or remote permission changes. The [distribution design](../../../../../../product/contracts/distribution/npm-release.design.md), [snapshot contract](../../../../../../product/contracts/distribution/dependency-snapshots.contract.md) and [release requirements](../../../../../../product/contracts/framework/first-npm-release.requirements.md) retain their authority; unresolved choices below stop the dependent release step.

## Required release inputs

Record one reviewed source commit and its accepted scope, package name/version, registry, channel/dist-tag, selected Node/OS and agent-host support matrix, dependency delivery choice, publishing method, and actual external-action authorization. Keep the source revision, tarball digest, standalone-export digest, host receipts and registry receipts distinct.

Current source declares @worklogiq/stavel 0.1.0, Node >=20.19.0 and public publish access. These declarations do not select a 1.0 promise, channel or package ownership. CI declares Windows/Linux with Node 20/22/24/26; a configured matrix is not a successful run for a candidate. Host discovery/invocation needs separate evidence from npm installation. Read the [first-release test plan](../../../../../../product/contracts/framework/first-npm-release.test-plan.md) for those gates.

Select the build-time mdcomposer arrangement explicitly. The present repository-contained snapshot is reproducible input, not proof of an upstream registry release. Retaining it for a release requires a selected amendment where the current snapshot contract says to replace it after upstream publication; choosing a released dependency requires actual registry/version/integrity evidence and a rebuilt/retested lock. Never edit the vendor archive in place. Review its recorded source revision and SHA-256 in tools/vendor/README.md against the bytes.

Select either an authenticated maintainer publication or a configured trusted publisher. The existing checks workflow has no publish job. Current npm documentation requires npm >=11.5.1 and Node >=22.14.0 for trusted publishing, with a matching supported CI identity; the local Node20/npm10 trial does not satisfy that publisher toolchain. OIDC permissions and configuration cannot be certified by npm whoami. Recheck the [official trusted-publisher requirements](https://docs.npmjs.com/trusted-publishers/) at selection time.

## Prepare and freeze the candidate

Use the selected task/release branch, not an unreviewed dirty checkout. Resolve the committed .stavel-config/stavel.config.json entrypoint; keep its baseline and owner-document acceptance intact. Obtain the selected clean commit's dependency inputs, then run npm ci, npm test and npm run check. Retain complete logs, actual counts/skips and CI run links for that exact commit. A failed check stops candidate acceptance; a local pass does not certify other platforms.

After the build/checks, create a fresh artifact directory outside the source/package tree. Record the commit, Node/npm/OS, package.json, package-lock.json, build-tool and built-runtime hashes there. Then use the commands below, substituting the absolute artifact directory:

```powershell
npm pack --ignore-scripts --dry-run --json
npm pack --ignore-scripts --json --pack-destination "<artifact-directory>"
Get-FileHash -Algorithm SHA256 "<artifact-directory>/<reported-filename>.tgz"
tar -tzf "<artifact-directory>/<reported-filename>.tgz"
```

Using ignore-scripts here deliberately avoids prepack rebuilding bytes after verification. It is valid only after the selected build and checks succeeded. Plain npm pack invokes this repository's prepack build and requires evidence for the resulting new bytes. npm's [pack command](https://docs.npmjs.com/cli/v10/commands/npm-pack/) describes the manifest and destination options.

Retain the actual tarball, npm JSON manifest including integrity/shasum, SHA-256, and a sorted extracted per-file path/size/SHA-256 inventory. Verify the archive listing and extracted files agree with npm's manifest. Reject traversal/symlink surprises before extraction into a fresh isolated directory. Review every path against package.json files and the intended public artifact; a broad allowed directory is not automatic approval for every future file within it.

Inspect at least:

- Bin stavel -> dist/stavel.cli.cjs; ESM/CJS main and rules exports, declarations, package.json and VERSION consistency.
- All built runtime files, bundled mdcomposer command, Git-hook runtime and third-party/legal notices. Verify LICENSE and bundled notices cover actual bundled dependencies; a string-presence check is an initial screen, not a complete legal review.
- Every config/assets.catalog.json source, skill metadata, templates, examples and declared public entrypoints. The npm artifact intentionally contains source-owned documentation; the standalone skill contains only catalog-derived reusable assets, matching runtime and notices. Export sources retain their source paths; adoption maps them to target paths.
- Absence of test sources/declarations, maps when not selected, caches, node_modules, .git, .stavel runtime, credentials/.npmrc, local operational data, tools/vendor archives and sibling-checkout runtime dependencies. Inspect unexpected content, not only filename patterns.
- Runtime dependency fields and emitted imports/requires. The current package has no runtime npm dependencies; build dependencies are bundled. A fresh offline install with development dependencies omitted must work without accessing the build snapshot or a sibling checkout.

Freeze the reviewed tarball by digest after this inspection. Any source, version, package metadata, build, allowlist, catalog or runtime drift requires a new candidate and repeated affected verification. Store release receipts outside the frozen package rather than silently repacking them into it.

## Exercise the frozen tarball

Use a fresh temporary global prefix and cache, never the user's active global prefix. Install the absolute tarball with npm install --global --prefix "<isolated-prefix>" --offline --ignore-scripts --omit=dev --no-audit --no-fund "<tarball>". Verify the generated command link on each selected OS and run --help plus inspect --target against two separate repositories. Compare file hashes before/after; neither repository should gain package.json, node_modules or skill files from read-only inspection.

In a third fixture, explicitly choose a local devDependency installation: npm install --prefix "<consumer>" --offline --ignore-scripts --save-dev --no-audit --no-fund "<tarball>". Verify the intentional dependency/lock entry and local executable, then load both ESM/CJS public exports and /rules without the source checkout. Run bundled docs --help. Do not use npx with an unpinned network fallback as installation evidence.

Using that installed command, run export-skill --output "<new-output>" --dry-run and confirm the destination remains absent. Perform the real export into that isolated destination; verify every catalog source, runtime, manifest hash, LICENSE and notices. Relocate the whole export to a path containing spaces, then run its bundled scripts/stavel.cli.cjs --help and inspect from another working directory. Validate portable links and actual adopter behavior through the owning package/onboarding checks. File presence alone does not establish those properties.

Exercise a preserving command refusal such as apply without a required plan against an absent fixture target; require nonzero exit and no target creation. Test actual initialization and selected host discovery/update in their owning slices before release. These smoke checks do not certify future commands, all agent hosts, runtime pin resolution, managed setup or public registry availability.

## Read-only registry and authentication preflight

This section is a future operator procedure. No authentication/access command was run for rel-01. Use the selected registry explicitly. Do not print .npmrc, token values, environment secrets or full configuration; retain only sanitized identity/permission outcomes and timestamps.

```powershell
npm ping --registry "https://registry.npmjs.org/"
npm whoami --registry "https://registry.npmjs.org/"
npm access list packages "@worklogiq" --json --registry "https://registry.npmjs.org/"
npm access list collaborators "@worklogiq/stavel" --json --registry "https://registry.npmjs.org/"
npm view "@worklogiq/stavel" versions dist-tags --json --registry "https://registry.npmjs.org/"
npm view "@worklogiq/stavel@<selected-version>" dist --json --registry "https://registry.npmjs.org/"
```

The [whoami command](https://docs.npmjs.com/cli/v10/commands/npm-whoami/) checks the registry identity; [access list](https://docs.npmjs.com/cli/v10/commands/npm-access/) exposes available package permissions. An identity, ping, public metadata response or publishConfig is not proof of authority to create this scoped package. A not-found response can mean absent package/version or insufficient visibility. Resolve that ambiguity through the authenticated account's organization/package settings and selected publication method. Existing-package write access does not itself prove first-package creation rights. Stop on missing authentication, unexpected identity, denied/unclear scope rights, conflicting version/tag or mismatched registry.

For trusted publishing, separately record the configured repository/workflow/environment/provider identity and selected Node/npm versions without secrets. Merely saving a trust configuration or passing local checks does not prove its publish permission. First-publication bootstrap, staged/direct publishing and account policy remain operator choices; do not invent successful access from a dry-run.

## Publication boundary and ambiguous outcomes

After the inputs and artifact pass, an operator may prepare npm publish "<approved-tarball>" --dry-run --ignore-scripts --access public --tag "<selected-channel>" --registry "<selected-registry>". This preparation was not executed here. Review the output against the frozen manifest/digest, selected account, version and channel. Dry-run does not upload and does not prove actual publication permissions. npm's [publish documentation](https://docs.npmjs.com/cli/v10/commands/npm-publish/) also distinguishes dry-run behavior from remote tag/owner operations; never apply dry-run assumptions to those commands.

Before the real publish action, require explicit authorization naming the reviewed artifact/version/channel, destination and selected method. Do not create/move Git or npm tags, edit access, login, publish, stage/approve publication, unpublish or deprecate as a side effect of this runbook. A CI method must bind verification to the bytes it actually publishes; a separate CI rebuild is a new artifact unless matching provenance/digests establish identity.

If the authorized publication process is interrupted, times out or returns an ambiguous network response, preserve its exit/output, artifact and time. Query the exact version's registry metadata, dist integrity/shasum and tags before retrying. If the version exists, download its tarball to an isolated directory and compare its digest/contents with the approved artifact. Matching bytes can establish publication despite lost output; different bytes, conflicting tags or inconclusive visibility stop the process for owner review. An absent read immediately after interruption is not permission to race another publisher or change version/channel.

Never retry by replacing an existing version's bytes. Any new version, tag move, deprecation, unpublish or access correction needs its own explicit authority. After confirmed publication, install that exact registry version into clean global/local fixtures and repeat the selected command, host and public quick-start checks. Keep registry evidence distinct from the provisional local-tarball smoke result.
