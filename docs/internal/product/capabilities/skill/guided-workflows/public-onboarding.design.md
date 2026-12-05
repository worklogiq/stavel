# Public onboarding for the first npm release

<!-- mdcomposer:meta
title: "Public onboarding for the first npm release"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Scope and authority

This draft designs the minimum public onboarding needed by the [first-release requirements](../../../contracts/framework/first-npm-release.requirements.md). It develops the original [sparse README and public documentation idea](ideas/idea-sparse-quick-start-readme-and-contributor-entryp-45df03870e37.recon.md) and [recommended workflow diagram idea](ideas/idea-readme-mermaid-diagram-for-the-recommended-workf-a7ff10a31a44.recon.md). The [installation research](global-installation-and-skill-availability.recon.md) owns the host comparison and observed distribution gaps. This document does not implement those mechanisms or establish publication, host support, or release readiness. The owner's subsequent instruction, "Do 10 as well", explicitly selected delivery of the README Mermaid diagram in this documentation pass.

The owner also explicitly selected the [readable status command idea](../../cli/ideas/idea-concise-source-backed-status-for-in-flight-work-105d5c53c7c2.recon.md). Read-only stavel status and its --json form are required first-release scope under NPM-11, implemented in the CLI owner with actual checks recorded in [preparation verification](../../../contracts/framework/first-npm-release-preparation.verification.md). This replaces the earlier recommendation to defer that command and document only work list. It does not select TASK or other deferred integrations.

Skill/guided-workflows owns the onboarding experience; CLI feature owners and distribution/configuration contracts own executable behavior. Capability work records remain the lifecycle authority. Public guidance must describe the actual selected release, with proposals visibly separate from usable commands. A documentation-only draft does not amend accepted contracts or authorize publication.

## Current evidence

- The [README](../../../../../../README.md) mixes purpose, checkout build/test instructions, user commands, skill export, configuration, internal contracts and historical context. It demonstrates init, doctor, work, idea, hooks and export interfaces; this selected delivery adds status. It states npm publication remains future work.
- The [public index](../../../../../public/index.md) exposes only the [CLI contract](../../../../../public/framework-cli.contract.md) and [skill installation guide](../../../../../public/skill-installation.guide.md). Root CONTRIBUTING.md is absent at this design pass.
- [package.json](../../../../../../package.json) declares the stavel executable, Node >=20.19.0 and a package file allowlist. Declaration of an executable or public publish configuration does not establish public-registry availability. The installation research records a bounded packed global-install trial, not a published install or interactive host-discovery trial.
- Public-audience owners already include the [configuration contract](../../../../dev/configuration.contract.md), [Git guard guide](../../../../dev/git-guards.guide.md), [story guide](../../../../dev/story-workflow.guide.md), [adoption guide](../../../../dev/framework-adoption.guide.md), [migration guide](../../../../dev/repository-migration.guide.md), and [contribution profiles guide](../../../../dev/contribution-profiles.guide.md). Their location under docs/internal does not make their declared public content private.
- The [mode index](../../../../process/prompts/index.md) and [lifecycle](../../../../process/development-lifecycle.policy.md) use REVIEW for verification and closure. TASK is proposed; CLOSE describes an outcome rather than a delivered named mode.

## Reader routes and minimum deliverables

The first release needs a navigable set of Markdown guides in the existing repository. A website, comprehensive tutorials, generated reference site and search system can follow actual user demand. Keep each behavior's canonical definition in its current owner; guides explain and link it rather than maintaining another schema or policy.

| Surface | Minimum content and destination |
| --- | --- |
| README.md | One short purpose paragraph; supported runtime; the verified installation route; basic commands; skill setup route; links to public guides and CONTRIBUTING.md. The recommended workflow Mermaid diagram is explicitly selected scope. |
| CONTRIBUTING.md | Checkout prerequisites and npm ci/build/test/check commands; link AGENTS.md for repository instructions; point to relevant architecture, testing and extension owners; explain task branches and the actual contribution/review route. Keep maintainer release operations in their owning runbook. |
| docs/public/index.md | User navigation grouped by getting started, daily use, configuration and troubleshooting, with an obvious contributor link. Every new guide is reachable from this index and README. |
| Installation and update guides | Verified global CLI setup, optional local development dependency, skill discovery/setup and preserving refresh; distinguish current supported paths from future adapters. Reuse skill-installation.guide.md as the skill owner instead of creating a competing installation definition. |
| Configuration guide | Common choices and effective configuration discovery, then direct links to the canonical configuration contract, questions and relevant topic guides. |
| Troubleshooting guide | Symptom, bounded diagnosis, preserving recovery and verification for the main first-use failures. Link existing recovery owners and avoid speculative repair commands. |
| Workflow guide | Short practical examples for delivered agent modes and CLI operations, linking the existing mode/lifecycle owners. Explain capture versus implementation and the required readable stavel status command, its --json output and the supported work list interface. Publish verified behavior from the selected implementation. |

Proposed additional typed filenames are installation.guide.md, updates.guide.md, configuration.guide.md, troubleshooting.guide.md and workflows.guide.md under docs/public. These are planned destinations, not existing deliverables. README.md and CONTRIBUTING.md retain host-conventional names; implementation must explicitly account for CONTRIBUTING.md in applicable filename checks rather than disguising it as a typed guide.

## README and quick-start contract

Lead with what Stavel helps a developer do and how to begin. Do not require a user to read package architecture or contributor build steps before trying the supported distribution. Before public availability is verified, retain the truthful checkout/packed route and label any registry installation example as release preparation. After a separately authorized publication and registry verification, make the verified npm route primary.

Keep global installation and optional project dependency installation separate. Global use must not imply creating a project's package.json or node_modules. Local installation is an explicit reproducibility choice, with invocation instructions tested against that installation. Document the selected Node support from package/runtime evidence, and give PATH diagnosis in troubleshooting rather than expanding README into an environment manual.

Show only a few commands, selected from actual release help: stavel init, stavel doctor, stavel help, stavel status and stavel idea. The status command is selected implementation work at this design pass; do not claim it verified until its actual checks are recorded. Make it the primary concise progress example once verified, with stavel status --json and the still-supported stavel work list in the detailed workflow guide. Link detailed options, preview/dry-run behavior, structured inputs and refusal/exit semantics to the CLI contract. Any example requiring adopted configuration or a capability must explain that prerequisite. Do not present agent DESIGN/PLAN/EXECUTE as CLI feature-execution subcommands.

Provide a visible skill setup link immediately beside CLI installation. Successful npm installation and a discoverable complete agent skill are separate outcomes. Current export-skill is available; proposed skills install/ensure/update/remove families must not appear as usable commands until implemented and verified. Derive future instructions from the chosen installer design and actual command help, not sketches in research.

## Skill and update guidance

The skill installation guide must identify the complete bundle, its Node/runtime requirement, chosen host and installation scope, discovery verification and reload guidance. Copying SKILL.md alone is insufficient for today's standalone export. Host locations in research are candidate integrations; documentation may claim support only for the host/version/OS combinations actually selected and exercised for the release.

Explain duplicate-name behavior per host. The researched Claude Code precedence is enterprise, personal, project; Copilot CLI prioritizes project over personal; Gemini CLI prioritizes workspace over user. Codex may expose same-named skills without merging. Do not promise a universal repository override. Local personal skills also do not automatically reach remote or cloud sessions. Link versioned or dated host guidance and revalidate it before making support claims.

The update guide must distinguish CLI package version, installed skill content/runtime, repository configuration and pinned framework baseline. A package upgrade does not silently replace accepted repository pins, templates or choices. Document the delivered path for refresh, conflict reporting and recovery, including modified managed files, custom additions and interrupted operations. Until managed refresh exists, explain current export preservation/refusal and the selected manual procedure; do not imply that rerunning export safely reconciles differing content.

Uninstall guidance must state which components are actually removed or retained. Include skipped npm lifecycle scripts, custom npm prefixes/version managers and offline behavior only to the extent exercised by the selected mechanism. Avoid making postinstall the sole promised skill-installation path.

## Configuration and troubleshooting coverage

The configuration guide should show how to locate the committed .stavel-config entrypoint or supported root config, inspect effective choices with config explain, and find ownership/naming, stories/templates, work registry and guard choices. Explain that conflicting configuration homes refuse, arrays and objects have defined composition, and baseline upgrades require the supported explicit alignment/migration path. Link the canonical contract for exact schemas and precedence rather than copying a configuration reference table that can drift.

Minimum troubleshooting entries cover unavailable stavel/Node or PATH, skill not discovered or stale, unsupported/ambiguous host scope, missing adopted setup, conflicting configuration homes, preserved destination edits, incomplete init/guard activation and a genuine protected-branch refusal. Each entry gives only supported read-only diagnosis first, a bounded recovery route with its actual prerequisites, and a way to verify the result. Use doctor, hooks inspect and documented migration/guard recovery where applicable; these do not imply arbitrary semantic repairs. Never suggest bypassing guards to finish setup or delivery.

## Selected readable status onboarding

NPM-11 requires a concise read-only progress entrypoint over the existing registry and capability-owned work records. Explain what stavel status summarizes, how it identifies the repository and owning records, and how to follow a work item's phase, blockers and next action into its planning/execution documents. Link the [work-management owner](../../cli/work-management/work-management.design.md) and the actual public CLI contract rather than defining another status schema here.

Document stavel status --json as the structured route over the same source-backed report; retain stavel work list for existing callers and detailed source records. Neither interface creates a second status register, changes lifecycle state or proves completion independently of its evidence. Status inspection must not mutate the repository or automatically initialize missing setup. Describe missing/invalid sources through the command's actual implemented diagnostics and exit behavior, without inventing unsupported flags or repairs.

Implementation verification must exercise readable and JSON output, active/empty/closed work, blockers and next actions, repository detection and explicit targets, invalid references and zero writes. Then test the documented status examples against the packed candidate. The [preparation verification](../../../contracts/framework/first-npm-release-preparation.verification.md) records actual local command checks separately from final candidate acceptance. README now includes the selected diagram and a readable-status invocation; the broader onboarding rewrite remains future work.

## Selected workflow diagram

GitHub supports Mermaid fenced blocks in Markdown ([official diagram documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)). The README diagram preserves the user's alternative IDEA/TASK/EXPLORE entrypoints while distinguishing the proposed TASK workflow with a dashed edge:

```mermaid
flowchart LR
    Idea[IDEA] --> Design[DESIGN]
    Task["TASK (proposed)"] -.-> Design
    Explore[EXPLORE] --> Design
    Design --> Plan[PLAN]
    Plan --> Execute[EXECUTE]
    Execute --> Review["REVIEW / CLOSE"]
```

Introduce it as a recommended route for substantial work, not a mandatory document chain for every typo or small task. The adjacent explanation marks TASK as proposed and explains that REVIEW verifies results and closes the work; CLOSE is an outcome label, not a new named mode. Link current public mode/lifecycle guidance for EXPERIMENT, VIBE and proportional paths. Diagram delivery does not implement TASK or imply that the wider README/public documentation redesign is complete.

## Reconciliation before implementation and release

Update accepted public prose in the same eventual implementation slice as the behavior it describes, retaining meaningful history and acceptance references. Specifically reconcile the CLI contract's deferred-publication statement, its broad side-effect description and installer boundaries if the selected skill mechanism changes them. Check the standalone skill contract before adopting a PATH-dependent shim. Publication authorization remains separate from choosing the release design.

Review the product overview's stale planned doctor/work-management and guided-workflow statements against delivered commands and capability evidence. The configuration contract also still calls bare interactive init future work despite later CLI-contract evidence; reconcile current behavior in its canonical owner before a new public guide links that claim. Do not copy either stale statement or silently treat source behavior as acceptance of every proposed contract change.

The public index must respect audience/link rules. Reuse public-audience engineering owners meaningfully, while avoiding links from public guides into local private profiles, work records or this internal draft. Contributor links may use explicit host entrypoints such as AGENTS.md. If canonical public material moves for navigation, preserve authority and repair inbound links instead of leaving duplicate current definitions. Check packaged Markdown link targets as well as repository links; the current package allowlist must be reviewed if README gains a CONTRIBUTING.md link that also needs to work in the npm artifact.

## Verification and next action

Before calling the documentation delivered, test every installation/command example against the actual packed release candidate in an isolated environment, verify selected host discovery and reload, and exercise the recovery/refusal cases claimed by troubleshooting. Verify local and packaged links, public audiences, filename exceptions and GitHub Mermaid rendering. Run the repository's required checks during implementation. Structural checks and file presence alone do not prove onboarding or agent behavior.

This documentation slice creates the draft design and adds the selected workflow diagram to README. The selected CLI slice supplies status with its own source evidence; this design does not establish release readiness. Next: reconcile the remaining scope with the first-release requirements and selected installer design, use the recorded status verification, then plan the minimum public documentation slice alongside those verified features. Broader website delivery remains future work.
