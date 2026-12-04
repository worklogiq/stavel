# Global installation and skill availability across AI agents

<!-- mdcomposer:meta
title: "Global installation and skill availability across AI agents"
kind: recon
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Request, ownership and scope

The owner wants Stavel installed globally through npm and used across repositories without becoming a project dependency unless explicitly selected. The subsequent request requires the skill to be available too, research and durable idea/recon notes, and consideration of Claude and other AI agents. These are product directions; the mechanisms below are recommendations awaiting DESIGN. This task does not authorize release, installation into real agent homes, or implementation.

The [captured idea](ideas/idea-global-npm-cli-and-discoverable-portable-skill-a-8ee9d28fd544.recon.md) preserves the two research instructions. Skill/guided-workflows is the accountable cross-capability owner; CLI initialization/export and shared distribution/configuration contracts participate. The capability status remains the only work-state owner. This recon extends and links the earlier [init installs the skill](../../cli/ideas/idea-install-the-selected-host-skill-during-init-c07a28878428.recon.md) and [refresh on upgrade](../../cli/ideas/idea-refresh-managed-skill-information-when-stavel-is-1aa44c230f06.recon.md) ideas rather than replacing their identities.

The prior user direction is retained verbatim:

<pre>the stavel cli shoudl be able to be installed "globally" via NPM, then ran in multiple repos, that way it isn't a dependency of a project UNLESS we want it to be a dependency of the actual project.</pre>

## Findings from this checkout and environment

- [package.json](../../../../../../package.json) declares the stavel executable and includes runtime/configuration/docs/skill inputs. It has no install hook or host skill manager. Earlier public-registry inspection on November 30 returned E404 for @worklogiq/stavel; public availability was not established.
- [Distribution resolution](../../../../../../src/distribution/distribution.service.ts) locates assets relative to the executing bundle. Selecting source-root changes asset selection; it does not switch from a global executable to a project's runtime.
- [Init](../../../../../../src/guided/guided.service.ts) handles repository setup and selected guard activation; healthy repeat init can return already-initialized without checking host skill installation.
- [Export](../../../../../../src/export/export.service.ts) creates a complete standalone skill, including its own CLI, Markdown tool, optional guard runtime, portable catalog assets, license and hashed/versioned manifest. A changed destination refuses rather than updating. This is useful preservation behavior, not a managed upgrade mechanism.
- The user's existing ~/.agents/skills/stavel is a complete user-level export with 87 manifest entries and a bundled CLI. Its SKILL.md matches its own manifest but lacks the IDEA and guard guidance now in source. Installed and source packages both declare 0.1.0. Thus version equality alone cannot establish freshness for development/rebuilt artifacts; content provenance matters. No repair was applied.

The installed SKILL.md SHA-256 was b3d41cde94a584f129b989e9a47d431c99132a3d928a1f93679a2a491ee7c078; current source SKILL.md was 27d243f0cf51096f029f093e401b949bdf8a5ea816ef4e35513babf97b9fdc37. These are bounded observations of this environment, not required hashes for a future release.

## npm installation is only one of the required outcomes

npm installs global command links beneath its configured prefix, while local package executables live in node_modules/.bin. Therefore global installation can serve many repositories; optional local installation can pin tooling for scripts/CI. The prefix's executable location must be on PATH. See [npm folders](https://docs.npmjs.com/cli/v11/configuring-npm/folders/).

Agent discovery is a separate outcome. An executable available on PATH does not register SKILL.md with a host. Likewise, copying skill instructions without their referenced assets/runtime would not install this complete Stavel skill. A machine's global npm environment also does not establish availability inside another container, remote worker or cloud agent.

An npm postinstall hook cannot be the sole installer: [ignore-scripts](https://docs.npmjs.com/cli/v11/using-npm/config/#ignore-scripts) can suppress it. npm also has no uninstall lifecycle scripts from v7 onward, so independent skill cleanup needs an explicit path ([npm scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/#a-note-on-a-lack-of-npm-uninstall-scripts)). A best-effort install hook would need a complete recovery path and must not write user skills during ordinary local/CI dependency installation without a selected policy.

## Official host discovery comparison

Sources were checked on November 30, 2026. Each location below is a skills directory; install the complete stavel subfolder beneath it. These are documented candidate integrations, not claims of end-to-end tested Stavel support.

| Agent/surface | User scope, shared across local repositories | Repository scope | Verification and material difference |
| --- | --- | --- | --- |
| Codex local CLI/IDE/desktop skill surface | ~/.agents/skills | .agents/skills, scanned from working directory to repository root | Changes are detected automatically; restart if unavailable. Same-named skills can both appear rather than merge. [Official skills guide](https://learn.chatgpt.com/docs/build-skills#where-to-save-skills) |
| Claude Code local | ~/.claude/skills | .claude/skills | Use /stavel; skill edits are watched, with /reload-skills fallback. Current documented same-name order is enterprise, then personal, then project. [Official Claude skills guide](https://code.claude.com/docs/en/skills) |
| GitHub Copilot CLI | ~/.copilot/skills or ~/.agents/skills | .github/skills, .agents/skills or .claude/skills | /skills reload and /skills get stavel inspect discovery; current CLI reference gives project skills priority. [Setup](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills), [reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) |
| Cursor local Agent | ~/.cursor/skills or ~/.agents/skills | .cursor/skills or .agents/skills | Check Customize / Skills. Exact live reload behavior needs version-specific verification. [Official skills help](https://cursor.com/help/customization/skills) |
| Gemini CLI | ~/.gemini/skills or ~/.agents/skills | .gemini/skills or .agents/skills | /skills list and /skills reload; workspace wins over user, and .agents wins over .gemini within a tier. [Official skills guide](https://geminicli.com/docs/cli/skills/) |

Claude also documents symlinked local skill folders, but personal skills do not automatically reach Cowork/cloud sessions; those require their documented account or repository delivery path. Host-specific extensions and script-path substitutions should stay in adapters.

Cursor's official indexed documentation says only its native ~/.cursor/skills participates in its optional personal Cloud Agent sync; ~/.agents/skills stays local. Direct page fetches redirected to an inaccessible documentation endpoint during this research, so Cursor is a documented candidate requiring revalidation before a support commitment.

Codex's current guide recommends plugins for reusable distribution beyond local authoring. Consider a plugin distribution adapter alongside npm rather than assuming npm alone covers every ChatGPT/Codex surface. Copilot's cloud/IDE surfaces also require their own verification; CLI paths are not a universal Copilot guarantee.

Inference: ~/.agents/skills is a useful shared destination for several local hosts, but it is not a universal installation contract. In particular, there is no safe universal rule that a repo copy overrides a user copy. Report all discovered identities and their host precedence; preserve enterprise policy and user-disabled skills.

## Recommended mechanism to design

Use one portable Agent Skills core with thin host adapters for destination, metadata, invocation/reload and optional plugin packaging. The [Agent Skills specification](https://agentskills.io/specification) defines a SKILL.md-based bundle with optional scripts/resources; it does not make every host's discovery or invocation identical. Keep Stavel workflow logic and exported assets sourced from the existing explicit catalog.

The recommended default is one global npm CLI plus a user-scoped managed skill for the chosen agents. Optional repository devDependency installation remains available for reproducible project tooling. Repository configuration, acceptance, templates and the pinned framework baseline remain repository-owned across global upgrades.

Proposed command families such as stavel skills install/ensure/inspect/update/remove are design sketches, not shipped commands. They should share the same preserving operation used by init and reviewed repair. An explicit installation command must work before adopting any repository so the agent can use Stavel to perform adoption. Init must also check the selected skill on first and repeat use, including when repository setup is already healthy.

Save personal host choices and installation receipts in user-local configuration; share only intentionally selected project policy. Detect candidate hosts but ask about genuinely unresolved selection rather than installing into every agent home found. Reuse earlier choices, support custom homes, and show destination effects in preview/dry-run.

The important guarantee boundary needs an explicit design choice: npm install alone cannot promise every host discovers the skill when lifecycle scripts are skipped. Recommend a documented setup/ensure step with init recovery, plus an optional saved-policy install hook for convenience. If a one-command npm-only experience is mandatory, keep skipped hooks as an explicit unsatisfied condition; do not report complete skill installation from successful npm installation alone.

## Export, refresh and runtime alternatives

| Approach | Benefit | Cost or constraint |
| --- | --- | --- |
| Managed full copied export | Preserves today's self-contained/offline skill contract; stable location independent of npm prefix changes | Requires explicit freshness checks and managed update/recovery |
| Link host discovery to a stable managed export | Can avoid duplicated copies; Codex and Claude document link discovery | Windows/link permissions, host differences, uninstall and broken targets require tests; do not assume a link into a version-manager npm tree stays valid |
| Thin skill that always invokes stavel on PATH | Smaller installed bundle; can use an updated global runtime | Changes the standalone contract, depends on PATH and may select a different version than its instructions; discovery metadata can still become stale |
| Host plugin/extension distribution | Native discovery, sharing and updates where supported | Host-specific packaging/release lifecycle; does not automatically supply Node/npm runtime in hosted environments |

Prefer the complete managed export as the initial implementation basis, with host adapters and manifest-driven reconciliation. Keep plugin/link alternatives explicit until evaluated. Do not silently replace the current standalone export with a PATH-dependent shim.

Track npm CLI version/path, skill version/path/hash, selected runtime and repository baseline separately. Refresh framework-owned files only when old manifest ownership and current bytes establish safe replacement; preserve user additions/edits, report conflicts, stage replacements and support recovery. Treat changed SKILL.md metadata as an update concern too, since an undiscoverable description cannot rely on being invoked to repair itself.

Define project runtime selection separately from host skill-name precedence. An explicitly selected local package or pin must resolve to that actual installation or report missing/incompatible input; a global runtime must not silently ignore it. Avoid unrestricted npx fallback that could fetch a version ([npm exec](https://docs.npmjs.com/cli/v11/commands/npm-exec/)). A skill's bundled runtime must not accidentally drift from the selected instruction/assets version.

Uninstall should explicitly remove only proven owned installations or links and retain custom files and repository records. Removing the npm package alone need not remove a standalone skill; document the supported retained-skill behavior and runtime requirements.

## Related discussion and sensible delivery order

The [workflow ideas overview](workflow-ideas.recon.md) links all earlier requests: TASK, optional external issue tracking and editable templates, public onboarding/CONTRIBUTING, the Mermaid workflow, source-backed status, external issue metadata, lifecycle review guards and first-class owner-local idea directories.

The earlier discussion recommended grouping these rather than requiring ten manual ceremonies. Start with distribution/skill availability, add local TASK/status, improve public onboarding alongside delivered behavior, then add tracker integrations and evidence-aware lifecycle diagnostics. This is a sequencing recommendation, not approval to execute any feature. The two explicit tracker choices remain disabled by default and ask on first applicable use unless answered.

## Acceptance and unresolved decisions for DESIGN

The subsequent authorized release-documentation task drafted [release requirements](../../../contracts/framework/first-npm-release.requirements.md), [distribution design](../../../contracts/distribution/npm-release.design.md) and [managed installation/update design](../../cli/skill-export/managed-skill-installation.design.md). These retain the unresolved choices below; they do not deliver the installer or select publication.

- Demonstrate an isolated global packed installation used from two repositories without creating either project's package.json or node_modules; then test actual aligned init and no-op repeat init in adopting fixtures.
- For each selected host/version/OS, verify the complete skill is discoverable and can read its assets/run its runtime from another repository, including paths with spaces. Test host reload and explicit invocation; do not use file presence as behavioral proof.
- Test multi-host installs without unintended duplicate copies, user/project name collisions, explicit local package/pin selection, and required-policy refusal.
- Exercise skipped install hooks, offline export, Node version-manager/prefix changes, missing Node, absent/custom agent homes, headless questions and cloud/container installation separately.
- Verify unchanged repeats, modified/deleted owned files, custom additions, stale previews, interrupted refresh/recovery and explicit cleanup. Confirm global upgrades leave project configuration/baselines/templates unchanged.
- Choose the first supported hosts (Claude and Codex are explicit research priorities), installation scopes/defaults, setup guarantee, refresh timing and duplicate-name strategy. Specify plugin/cloud support separately.
- Version releases and record content provenance so same-version development rebuilds do not conceal stale skills. Select supported compatibility ranges and downgrade handling.

## Bounded evidence and limitations

An isolated Windows experiment with Node 20.19.6 and npm 10.8.2 packed the existing build and installed it globally using an explicit temporary npm prefix with offline and ignore-scripts. The generated stavel.cmd successfully inspected two temporary Git repositories using their explicit targets; reported roots matched and neither received package.json or node_modules. The user's active npm prefix and installed host skills were unchanged. This verifies packed global command mechanics, not public registry availability, automatic init integration, or agent discovery.

The first evidence harness attempt hit Windows PowerShell's JSON parser restriction on empty property names, then native inline-argument quoting. Moving JSON parsing to a small Node script corrected the harness; these failures were not Stavel command failures.

Local experiment receipts are .stavel/runtime/global-install-trial/results.json and .stavel/runtime/global-install-trial.ps1. Full-suite output is .stavel/runtime/skill-availability-npm-test.log. These are ignored local evidence, not portable release artifacts. Official-source research establishes documented behavior; no fresh interactive Claude/Codex/Copilot/Cursor/Gemini discovery trial or cloud installation was performed.

Final verification on November 30:

- npm test completed with 394 tests: 393 passed, zero failed and one skipped. The full log is the local evidence file above.
- npm run check returned zero diagnostics; git diff --check passed for tracked changes.
- An actual CLI work list found the new registered IDEA. Focused verification checked its two-part original instruction, unchanged retry bytes, all ten previous original-text payloads and planned states, and preservation of the six original committed work items.
- Independent read-only integration review checked all eleven capture fingerprints, original-text bodies, work pointers, local links, host-precedence distinctions and experiment receipts.

The research is complete; installer/adapter design and implementation remain unselected. Select the supported host/scope and setup/update guarantee in DESIGN next. These checks validate the research/capture update and existing behavior, not the proposed installer. No real host installation, publication, commit or push occurred.

