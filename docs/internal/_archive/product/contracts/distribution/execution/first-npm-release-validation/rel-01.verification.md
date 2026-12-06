# Release preflight preparation verification

<!-- mdcomposer:meta
title: "Release preflight preparation verification"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and result

The owner authorized EXECUTE with subagents; the integration owner assigned [rel-01](./rel-01.execution-slice.md) for documentation and isolated provisional-artifact trials. The [runbook](./rel-01.runbook.md) supplies the concrete candidate, install, access, refusal and ambiguous-publication procedures. Preparation verification passed for the bounded existing-build artifact below. This is not acceptance of a final release candidate, a support matrix, authentication/access, host discovery or registry publication. Parent review and integrated repository checks remain separate.

No build, source implementation, version change, Git/npm tag operation, credential inspection, authenticated npm access command, publication or real agent-home installation was performed. npm pack used ignore-scripts to preserve the existing build while other agents edited source. The working tree was dirty and continued changing; the tested archive predates these new rel-01 documents and cannot represent the final integrated tree.

## Source and artifact identity

Runtime: Windows 10.0.26300, Node v20.19.6, npm 10.8.2. Source branch was docs/workflow-ideas-research with HEAD b6abbd68b93565609c7e950bd0dfa4b549e6725d plus uncommitted inputs. The package version stayed 0.1.0.

| Input/artifact | SHA-256 |
| --- | --- |
| package.json | d228b372ff6074496db5478df44274b57f74757ac2cb32cd0bd6c2037b8ed40a |
| package-lock.json | 5b332edc0eb11f4d7ef9af8937399919c5f967b1e6514234010447f584b51022 |
| scripts/build.tool.mjs | 53d60b0a80579c42b4d30aaea0dc5c3260d25cdc14facb4932ef30c93c3ab6c8 |
| dist/stavel.cli.cjs | 86d318f230b88847fd2b506e1bf0e608e642c8b5b2054f84b125c5fd3ae078ee |
| worklogiq-stavel-0.1.0.tgz | 168bccc6cb6d5b6aa09cc89732a9aae50bffb8ddf0f143bce0946258fa6bca95 |
| [Extracted file inventory](./rel-01.artifact-inventory.json) | 58b58b640da94e736bbd954ae0f619459f503f0879284b78618f825d71ab7b21 |
| dist/THIRD-PARTY-NOTICES.txt | 125a77cb636762d7da4136ed8552aebd464cf146bf079e53725a06a448e449e5 |
| Export assets/manifest.json | f9c11ce0d6ba613f5ffa148c740a318395fb736b9285f2e2aaf4590ed7029f79 |

The tarball contains 387 files: 9,732,147 compressed bytes and 57,311,922 unpacked bytes. npm reported SHA-1 ace09e3492603c20cbc55ed692450f244a861426 and integrity sha512-s/TGWnlRlTmU2cnCywgaeVhgfR+OAHCydulp1Wb5b6yuRkOahqt0w1i9jPC+o9BzWXItT1nq1KjhUghSKUiNgw==. The durable inventory records every actual path, size and SHA-256; it is evidence for this provisional archive, not an allowlist for future content.

The retained local directory is C:/Users/steve/AppData/Local/Temp/stavel-rel01-kvwPXk. It contains the tarball, npm-pack.json, extracted package, archive-inventory.json, commands.json, separate stdout/stderr receipts, global/local fixtures, exported/relocated skills and summary.json. Local pointers/helpers are .stavel/runtime/rel01-artifact-summary.json, rel01-artifact-trial-location.json and rel01-artifact-trial.mjs. These ignored scratch artifacts are not required by consumers.

## Actual inventory and installation checks

The extracted paths matched npm's file manifest exactly. Every path belonged to the declared dist/config/docs/examples/skills or explicit package/root-file groups. No test source/declaration, .map, .git, .stavel, .generated, node_modules, .npmrc, source/tool directory or .tgz vendor archive entered the package. This checks selected path classes; final-candidate content review must still assess newly added files and unintended local information.

The tarball included all seven executable/library runtime files, both public declaration entrypoints, skill metadata, root LICENSE/VERSION and third-party notices. LICENSE contained MIT; bundled notices contained MIT, TypeScript and Apache license text. A bounded scan of the seven emitted JS/CJS files found no matching absolute developer-home path or tools/vendor mdcomposer path. The installed package declared no runtime npm dependencies. Its development dependency still names the build snapshot, but the successful offline omitted-development global installation did not require that archive at runtime.

All 101 portable catalog source assets were present in the package and exported under their source paths. The standalone export contained 114 files, its bundled Stavel/mdcomposer/Git-hook runtimes and notices, and the measured manifest above. Local capability ownership records and the filled project profile were absent from that portable export. The npm source-documentation inventory and portable export are intentionally different sets.

The successful harness completed 19 subprocess checks, with one required nonzero refusal:

- Installed the exact tarball globally into a new temporary prefix/cache with offline, ignore-scripts and omit=dev. The generated Windows stavel.cmd returned help successfully.
- Used that installed CLI to inspect two independent temporary Git repositories. Reported roots matched; before/after hashes of every repository file were identical. Neither gained package.json or node_modules.
- Explicitly installed the tarball as a devDependency in a third consumer, producing a file:../worklogiq-stavel-0.1.0.tgz dependency. This is intentional local tarball pinning evidence, not registry-version pin compatibility evidence.
- Ran the installed local command's help and bundled docs help, and loaded both CJS/ESM main and rules exports with checkPolicy available.
- Applied without a plan against an absent fixture target: exit 1, Refused: --plan is required, target remained absent.
- Exported with dry-run: exit 0 and destination remained absent. Then exported the full skill, checked every catalog source, relocated it to a path containing spaces, and ran its bundled help/inspection from another working directory successfully.

Two earlier scratch-harness assumptions were corrected before the successful trial: Node/Windows cmd argument quoting, and mistakenly checking export assets at adopter target paths instead of the contract's retained source paths. The corresponding receipts remain in separate temporary directories. Neither was a product failure or a relaxed product assertion.

## Open release inputs retained

| Input | Actual source/evidence | Still required before dependent release step |
| --- | --- | --- |
| Version/stability/channel | package.json and VERSION say 0.1.0; first-release requirements leave selection open | Owner selects version, compatibility promise and channel; no inferred 1.0/latest selection |
| Platform and host support | engines says Node >=20.19.0; CI declares Windows/Linux x Node20/22/24/26; this trial is Windows/Node20 only | Accepted support matrix and passing candidate CI/host invocation receipts |
| Dependency delivery | Snapshot contract and tools/vendor/README.md; observed snapshot SHA-256 6ea7d0aabaa953036b720cd350a0b4190152755f7d0ca4a6d793c321f8376415 matches the documented mdcomposer d5bd0b7b73a4ed14793cda379eb28228082787ab input | Select reviewed snapshot arrangement or actual released dependency; reconcile the current replacement/deferred-publication contract before release |
| Scope/access/identity | publishConfig.access=public is declared; no authenticated account/organization query was run | Actual identity, scope/package permissions, registry/version availability and account policy evidence |
| Publishing method | Existing workflow tests/checks/packs/exports and has contents:read only | Select authenticated operator or configured supported trusted publisher, including toolchain/provenance and first-publication bootstrap |
| Final candidate | Existing build plus dirty source, exact provisional tarball above | Reviewed integrated source, complete checks, frozen new artifact and supported installation/host acceptance |

The runbook was checked against official npm [pack](https://docs.npmjs.com/cli/v10/commands/npm-pack/), [publish](https://docs.npmjs.com/cli/v10/commands/npm-publish/), [whoami](https://docs.npmjs.com/cli/v10/commands/npm-whoami/), [access](https://docs.npmjs.com/cli/v10/commands/npm-access/) and [trusted-publisher](https://docs.npmjs.com/trusted-publishers/) documentation on December 1, 2026. Authentication and OIDC requirements remain version-sensitive and need revalidation for the chosen publication method. Documentation research is not account-access proof.

## Slice checks and integration handoff

| Slice check | Preparation evidence |
| --- | --- |
| 1: actual artifact/runtime/catalog/notices | Exact manifest/inventory/digests and offline installation/export above; provisional existing build only |
| 2: isolated global/local smoke | Actual Windows command link, two unchanged repositories, optional local dependency, API loads, refusal/dry-run and relocated runtime |
| 3: unresolved inputs sourced | Open-input table retains version, support, dependency and access/method choices without inventing selections |
| 4: preflight/refusal/ambiguity procedure | Runbook separates local preparation, read-only account checks, authority boundary and interrupted-publication inspection; no remote action executed |

Parent owns final review, npm test/npm run check, packet transitions and release coordination. The runbook and inventory do not amend pinned designs or mark external release gates complete. The independent onb-03 timing investigation remains PARTIAL; this package smoke does not resolve it.

## Independent preparation review

The integration owner reviewed the runbook, exact inventory and actual smoke receipts on 2026-12-01, independently rehashed the retained tarball to the SHA-256 above, and confirmed npm run check passes after these records were added. The preparation endpoint is complete: its unresolved selections and unexecuted authentication/publication operations are explicit. This review accepts rel-01's procedure and provisional trial only; rel-02 through rel-04 remain dependent work.
