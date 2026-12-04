# Claude first-adopter skill evidence and closure review

<!-- mdcomposer:meta
title: Claude first-adopter skill evidence and closure review
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Source and result

Source: user:2026-12-02:first-install-report-windows-claude-code; the owner subsequently requested closure and archival where that feedback satisfies the execution requirements, and explicit host invocation guidance (user:2026-12-02:claude-feedback-closure-and-invocation).

The [original first-install report](../../../../../../../ideas/idea-first-install-feedback-stavel-0-1-0-on-windows-w-f0fc62e75fff.recon.md) is positive field evidence for Claude Code's VS Code extension on Windows 11 (10.0.26300), Node 24.16.0 and npm 11.13.0 with the published @worklogiq/stavel 0.1.0 package. It reports that user-scope `skills install --agent claude-code --scope user` wrote 115 files, preview behaved as expected, inspect reported ready, and Claude Code listed the skill immediately without restarting. Credit this installation/discovery success; Claude discovery is no longer wholly unobserved.

The original report also describes successful questions/plan/apply on a committed-files-only copy and records the large-folder scan failure and adoption issues separately. Initially it did not explicitly identify invocation/resource/runtime or same-name observations, so those facts were not inferred from discovery.

The owner then explicitly confirmed that Claude invoked the installed skill, read its bundled references and ran its bundled CLI: "yes it was able to do all fo that". The owner reported that doctor and init were not workable on the real repository because of the earlier stack overflow, and that Claude appeared to use the documentation to work around the problem. The latter explanation is the owner's interpretation, while the skill/resource/runtime confirmation is explicit testimony. In a separate clarification the owner confirmed that only the Stavel skill built and published by this project was installed; there was no competing project/plugin/other same-name Stavel copy in that Claude session. Source: user:2026-12-02:claude-feedback-closure-and-invocation:host-confirmation.

This supplies the missing actual Claude user-scope invocation/resource/runtime and single-copy identity evidence. It is owner-supplied field testimony, not a fresh instrumented host trial by this review. The precise Claude extension version and raw host transcript were not supplied. Global CLI success and listing alone would not have established these facts.

## Requirement-by-requirement closure assessment

| Owner/check | Evidence credited | Remaining requirement |
| --- | --- | --- |
| managed-skill-delivery / skill-03 check-2 | Owner-confirmed published Claude user-scope installation, discovery, invocation, reference and runtime use from the adopting Python repository; supplement with the exact-candidate native Codex project/reference/runtime proof and packed paths-with-spaces cases in the [candidate handoff](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md) | Passed for the observed host profiles. Successful skill loading does not mean every command succeeds on every target; the large-folder failure remains a product defect. |
| managed-skill-delivery / skill-03 check-3 | Owner confirms only the published Stavel copy in Claude; existing Codex native transcripts distinguish the explicitly selected project copy from the preserved same-name user copy | Passed as bounded identity/selection reporting: Claude's single-copy case and Codex's explicit project selection are observed. Automatic precedence with conflicting Claude/plugin/enterprise copies and unmeasured Codex user installations remains unknown and must be reported as such. No conflicting copy was removed to manufacture a winner. |
| managed-skill-delivery / skill-05 | The exact published artifact's packed/global/local/update/recovery evidence plus the newly confirmed Claude host evidence and existing Codex proof | Reconcile every final check and current verification result, then close/archive this packet if all are passed. |
| release-init-integration / INIT-01 and INIT-04 | Standalone skill setup and invocation worked; upstream managed delivery can now close | INIT-01 can consume real upstream closure. INIT-04 still needs its own combined-init acceptance: the real adopter explicitly reports init failure on the large target. |
| release-onboarding / onb-04 and onb-05 | Real user could find/install/discover the skill | Upstream closure and final guide/host acceptance. GitHub-specific diagram rendering is an independent remaining observation. |
| first-npm-release-validation / rel-02 through rel-04 | The separate publication record already establishes publication and bounded registry-install checks | Reconcile the remaining canonical dependency/host/guide checks with actual evidence; publication and positive discovery alone do not close them. |

All four active execution packets were read through the packaged packet reader before the clarifications; each was then incomplete. The subsequent owner confirmation resolves the Claude host evidence gap and permits managed-skill closure after its final evidence review. It does not erase the real combined-init failure or independently qualify GitHub-specific diagram rendering. Completed source slices remain complete; outstanding requirements in other packets are not cancelled or silently treated as passed.

The semantic review compares the actual required checks with the existing native Codex, packed package, installation/update/recovery and source-preservation records plus the two owner clarifications. The supported evidence is deliberately bounded to observed profiles: Claude Code VS Code extension/user scope on the reported Windows environment, and the exact native Codex project trial using the recorded working Node 24 route. Installation byte checks for other selected scopes do not become actual model-invocation certification. The Windows Node 20 path-resolution failure and untested automatic duplicate-name precedence remain explicit compatibility limits. No required check is removed; a reported unknown winner is retained where the design permits truthful unknowns.

## Invocation guidance change

Claude's native skill command is `/stavel`, derived from the existing installed `stavel/SKILL.md`. [Official Claude skill documentation](https://code.claude.com/docs/en/skills) describes slash invocation and native skill naming. No duplicate `.claude/commands/stavel.md` or command alias is required. The portable skill entrypoint, public skill/workflow guidance, README and readable CLI help now expose this command.

Per the owner's stated Codex usage, document `$stavel` and a selected `@stavel` skill mention for clients offering that interface. The Codex default prompt retains `$stavel`. Host inputs remain distinct from shell `stavel <command>` calls. Documentation does not prove a host invocation or update an installed skill automatically; export/update still follows the supported managed path.

## Next action

Close the managed packet using the combined evidence and actual final verification; let INIT-01 consume that real closure. Keep combined-init, final onboarding and release gates open where their own checks remain incomplete. Use supported packet close/archive operations in dependency order. The first-adopter scan and alignment defects retain their existing idea owners and are not erased by successful skill discovery.
