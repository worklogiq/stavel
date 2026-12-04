# Managed skill installation and refresh

<!-- mdcomposer:meta
title: "Managed skill installation and refresh"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Authority, responsibility and baseline

This draft supports the [first npm release requirements](../../../contracts/framework/first-npm-release.requirements.md), [release test plan](../../../contracts/framework/first-npm-release.test-plan.md), [npm distribution design](../../../contracts/distribution/npm-release.design.md) and [global installation recon](../../skill/guided-workflows/global-installation-and-skill-availability.recon.md). The user requested a global npm CLI usable across repositories, a discoverable skill, optional project dependency installation and documentation of release requirements. These product directions do not accept the mechanisms, host support matrix or command spellings proposed here. No installer is delivered by this document.

CLI/skill-export owns managed export installation, inspection, refresh and removal. [Initialization](../initialization/initialization.design.md) consumes the same operation; skill/guided-workflows owns the cross-capability release initiative. [Portable export](skill-export.design.md) retains the standalone bundle contract. Repository policy, templates and pinned baselines remain owned by the adopting repository. Installation records describe installed bytes and selected destinations; they are neither work trackers nor acceptance records.

Observed baseline: [package.json](../../../../../../package.json) declares the npm executable and ships the built runtime, documentation, configuration and skill inputs. [Export](../../../../../../src/export/export.service.ts) assembles the complete standalone skill and a hashed manifest, reuses identical files and refuses differing destinations before writing. [Distribution resolution](../../../../../../src/distribution/distribution.service.ts) finds assets relative to the executing runtime; it does not dispatch a global command to a project-local runtime. [Guided init](../../../../../../src/guided/guided.service.ts) can return already-initialized without assessing a host skill. These observations establish extension points, not implemented managed installation.

## Proposed first-release experience

Recommend a global npm CLI plus complete user-scoped skill exports for explicitly selected local hosts. The skill must be installable before adopting a repository, because it is itself an entrypoint for adoption. Ordinary global use must not add package.json, node_modules or a dependency to the current repository. Optional project dependency installation remains a deliberate separate choice.

The proposed command family is **not shipped**:

| Proposed interface | Responsibility |
| --- | --- |
| stavel skills install / ensure | Select or reuse host choices; plan a complete installation or reconcile a selected installation. Works outside an adopted repository. |
| stavel skills inspect | Report selected destinations, content provenance, conflicts, runtime and discovery evidence without mutation. |
| stavel skills update | Preview replacement from the currently selected complete package; never implicitly download a different release. |
| stavel skills recover / remove | Resume or roll back an interrupted owned operation, or preview removal of proven owned files. |
| init integration | Assess selected host installations as well as repository readiness; reuse the same planning/application service. |

Final syntax may consolidate install, ensure and update. Reusable services own validation, ownership comparison and effects; CLI adapters own prompts/output/exits. Structured automation receives missing-input outcomes instead of waiting. Inspection and help remain read-only. Preview and dry-run create no destination folders, receipts, locks or journals.

Proposed smallest release mechanism: materialize full copied exports directly beneath each selected host's supported skill directory. Avoid links into npm's installation prefix and PATH-dependent thin skills initially. Copies preserve offline/relocation behavior and survive npm prefix changes; their cost is explicit refresh and possible duplication. Share export assembly with the existing catalog-based operation rather than implement a second asset list. This does not silently change export-skill's existing differing-output refusal into overwrite permission.

## Host adapters and discovery

Claude Code local and Codex local are recommended first candidates, subject to owner selection and real discovery verification. They are not accepted support commitments. Each adapter declares host/surface, supported versions and platforms, destinations, optional metadata, reload/invocation guidance and limitations. A complete export includes SKILL.md, referenced assets, bundled CLI/Markdown/selected guard runtime, notices, license and provenance; copying SKILL.md alone cannot satisfy installation.

| Candidate adapter | Documented discovery location | First-release design concern |
| --- | --- | --- |
| Codex local | User ~/.agents/skills; repository .agents/skills | Same-named skills need explicit identification; do not assume a repository copy suppresses a user copy. [Official skills guide](https://learn.chatgpt.com/docs/build-skills#where-to-save-skills) |
| Claude Code local | User ~/.claude/skills; repository .claude/skills | Documented enterprise/personal/project precedence must be preserved; a project copy is not a universal override. [Official Claude guide](https://code.claude.com/docs/en/skills) |

These sources were revisited on November 30, 2026; they establish documented candidate paths, not tested Stavel discovery. The recon owns the broader host comparison. Detecting a host directory is a suggestion, not consent to install into every detected home. Reuse stored selections; ask only unresolved host/scope/custom-home choices. Resolve destinations against the selected user's actual home and host configuration, not the current repository or an assumed npm prefix. Reject unsafe links, ambiguous casing/destinations and containment escapes using the existing filesystem safety boundary.

Store personal choices and receipts outside repositories in an explicitly documented user-local Stavel configuration home. Project-scoped installation is separately selected, reviewable repository content. Do not commit personal paths or machine receipts into a project. Headless installation must identify its host and scope through explicit input or a valid saved selection.

Inspection reports all relevant same-named installations it can observe, including foreign/plugin/enterprise copies, their source paths and applicable host precedence. It must not rename, delete, disable or overwrite them to manufacture discovery. If the host exposes no reliable winner query, report resolution as unknown and give the host's inspection/reload step. Installation, host discovery and a successful agent invocation are separate evidence states. A successful file copy must not claim the host loaded or executed the skill.

## Init and npm lifecycle behavior

Init should evaluate repository readiness and selected skill readiness independently. A healthy repository with a missing/stale selected skill offers only that installation delta; it does not restart the adoption questionnaire. A missing repository configuration does not block the independent pre-adoption skill installer. New repository generation still follows the existing complete alignment and checked-preview contract.

For a combined init, show host and repository effects separately in one reviewable summary. Host application may need a different filesystem root and receipt/journal from the repository plan. Do not pretend the current repository transaction can atomically commit both roots. Preflight both selected domains, record their individual outcomes and report partial completion honestly. Recovery must not reapply completed repository adoption just to finish a skill refresh. A declined/unresolved host choice must not be recorded as installed; any CLI-only choice needs an explicit product contract rather than an inferred opt-out.

npm's global executable location must be on PATH; local binaries are exposed through node_modules/.bin and npm scripts ([npm folders](https://docs.npmjs.com/cli/v11/configuring-npm/folders/)). A successful npm package install does not prove agent discovery. Install scripts may be suppressed by ignore-scripts or script policy ([npm configuration](https://docs.npmjs.com/cli/v11/using-npm/config/#ignore-scripts)).

Recommendation: document an explicit setup/ensure step as the reliable installation boundary, integrate it into init, and treat any npm postinstall integration as optional convenience using an already saved installation policy. Do not ask interactive questions from background install hooks, mutate user skills during unselected local/CI dependency installation or download/install hosts. When scripts are skipped, first CLI use should diagnose the outstanding selected skill setup with the exact recovery command; read-only commands should not repair it implicitly. Whether first use applies safe updates automatically requires the choice below.

npm has no uninstall lifecycle scripts from v7 onward ([npm scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/#a-note-on-a-lack-of-npm-uninstall-scripts)). Provide explicit managed removal before or independently of npm package removal. A complete retained export can continue using its bundled runtime while Node remains available; document that removing the npm package does not establish that separately installed skills were removed.

## Provenance, refresh and preservation

The installed receipt should identify product, receipt schema, host adapter/version, scope and canonical destination; source package version plus available build/source identity; export-manifest digest and per-file hashes; selected runtime identity; and the operation that established the installation. Integrity hashes prove byte relationships, not publisher identity or semantic correctness. Preserve release/package provenance separately. Same-version development rebuilds must be distinguishable by content, as the recon's stale installed 0.1.0 export demonstrates.

Compare the previous managed manifest, actual destination bytes and proposed export before writing:

| Destination observation | Proposed outcome |
| --- | --- |
| Complete identical owned export | No-op, preserving timestamps and receipts. |
| Owned file still matches its prior recorded hash | Eligible for replacement or removal when the new catalog changes. |
| Modified or unexpectedly missing owned file | Conflict/repair finding; preserve state until a concrete resolution is selected. |
| User addition outside the old manifest | Preserve; never infer ownership from its folder alone. A collision with a new asset is a conflict. |
| Foreign directory, invalid/missing receipt or unrecognized manifest | No destructive takeover; offer inspection and a separately reviewed import/alternate destination. |
| Older target release or incompatible receipt/runtime | Explicit downgrade/compatibility decision; no silent rollback. |

During planning, assemble the proposed export bytes/hashes in memory, verify manifest contents and executable dependencies, and bind the plan to source, destination, receipt and host-choice hashes. Only application stages the complete export in private temporary storage. Recheck bound inputs immediately before activation and protect concurrent writers. Retain the prior owned snapshot until the activation and receipt transition are durably recorded. An interrupted rename/receipt update is not success: inspection must expose the journal and supported resume/rollback choice. On Windows, open files and directory replacement can prevent activation; retain recovery evidence rather than delete the destination to force progress. Do not promise atomic multi-directory or multi-host activation.

Update policy applies to SKILL.md/frontmatter and host metadata as well as scripts/assets. Changes to discovery metadata cannot rely solely on the stale skill being invoked. Init/explicit ensure must find the mismatch independently. Refresh must never migrate repository baselines, edit local templates/AGENTS or change work lifecycle state. Global package update and repository baseline upgrade remain distinct.

Removal uses the same ownership checks and stale-input protection. Delete only unchanged proven owned files; retain custom/modified files and report residual content. Never recursively delete an entire skill home or follow an installation link into an unrelated tree. Receipt retention/removal and rollback retention policy need a concrete contract.

## Optional project dependencies and runtime selection

Default global use remains dependency-free for each repository. Teams may explicitly add a project devDependency for scripts/CI and reproducibility; npm scripts or an explicit local binary path select it today. Do not claim the global executable already delegates to that local runtime. --source-root currently selects distribution assets and must not be documented as a runtime-version switch.

Proposed minimum first-release behavior is explicit runtime invocation with clear provenance: installed skill uses its matching bundled runtime; global CLI uses its own package; project scripts use their selected local package. Report incompatibility with repository requirements instead of silently mixing a local runtime with global instructions/assets. Automatic global-to-local delegation can be a later extension unless the release requirements select it now.

If automatic delegation is selected, design an explicit precedence contract and compatibility handshake. An explicit project runtime/pin must resolve locally or return missing/incompatible input; it must not silently fall back to global or download through npx. Avoid recursion and distinguish shell PATH resolution from host skill-name precedence. A project-scoped skill bundle may be needed when a different instruction/runtime pair is intentionally selected; its actual host precedence still governs discoverability. Repository policy overrides remain effective regardless of the CLI installation scope.

## Plugin, remote and cloud boundary

Local npm and filesystem installation cover only the tested local host surfaces. They do not establish availability inside a remote worker, container, Cowork/cloud session or every ChatGPT/Codex client. A plugin adapter may reuse the portable skill/catalog but needs its own packaging, permissions, installation, version/update and actual execution contract. Do not edit plugin caches, publish plugins, call account APIs or install cloud skills through this local installer. The first release should state unsupported/unverified surfaces explicitly rather than treating a shared skills directory as universal distribution.

## Proposed acceptance and release evidence

Implementation must provide colocated service tests and real CLI/package/host checks under the [service verification plan](../service-verification.test-plan.md). Required evidence includes:

- A packed global install used from two unadopted repositories without creating package manifests/dependencies; Node/npm/PATH and paths-with-spaces cases are recorded.
- Explicit skill installation before adoption; new init and healthy repeat init ensure the selected host without redundant repository writes or questions. Preview/dry-run and missing input produce no destination/cache mutations.
- For every supported host/version/OS, actual discovery, reload if needed, invocation and reading/running the complete bundle from a different repository. File presence alone is insufficient.
- Safe same-content repeat, cross-version and same-version-content refresh, changed/deleted owned files, custom additions, foreign directories, name collisions, stale previews and concurrent writers.
- Injected activation/receipt failures with verified resume/rollback and preservation; multi-host partial completion and explicit cleanup preserve unrelated files.
- Skipped npm hooks, local/CI installs, missing Node, npm prefix changes and npm uninstall leave truthful diagnostics and a usable recovery/retention path.
- Explicit project dependency/runtime selection and missing/incompatible selection; global refresh preserves repository baselines, templates, accepted instructions and work records.

No such new acceptance tests were run for this documentation draft. Prior recon experiments are bounded evidence for current package mechanics and must not be relabeled as managed-installer or host-support proof.

## Decisions still required

1. Select initial hosts, local surfaces, Node/OS/version matrix and user/project scopes. Recommendation: Claude Code and Codex local user scope first, subject to real verification.
2. Select the setup guarantee: explicit post-npm ensure with init recovery, or an npm-only promise that must still report skipped-script installations as incomplete. Decide whether convenience postinstall ships.
3. Select refresh timing and standing authorization: explicit ensure/init preview versus automatically applying unchanged owned-file updates under a saved policy. Decide offline/downgrade handling.
4. Select user configuration/receipt/journal homes, import of existing exports, rollback retention and supported custom-home behavior.
5. Select same-name collision guidance and whether project runtime delegation is required for the first release. No universal repository-over-user precedence is assumed.
6. Select which plugin/cloud integrations, if any, enter a separate supported scope. Until selected and verified, they remain outside the local release promise.

Next: resolve these product choices against the release requirements, then select the design and create bounded execution slices. This draft authorizes no implementation, real host replacement or publication.
