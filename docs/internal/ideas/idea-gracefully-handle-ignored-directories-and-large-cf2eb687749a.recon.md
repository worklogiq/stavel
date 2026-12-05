# Gracefully handle ignored directories and large repository scans

<!-- mdcomposer:meta
title: "Gracefully handle ignored directories and large repository scans: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-03
-->



## Related field feedback

The [Windows/Claude Code first-install report](idea-first-install-feedback-stavel-0-1-0-on-windows-w-f0fc62e75fff.recon.md) supplies the fuller environment, scan errors, timing comparison and workaround for this report. Use this existing work identity for scan investigation; the feedback record also tracks separate adoption/help findings. These are reporter observations, not a reproduced root cause.

## Affected command follow-up

The owner's later first-adopter clarification also names doctor and init as unusable on the real large working folder because of the same reported stack-overflow issue. Source: user:2026-12-02:claude-feedback-closure-and-invocation:host-confirmation. Investigate scan entrypoints across inspect, questions, doctor and init; the additional commands are reported impact, not independently reproduced root causes. Claude skill invocation, resource reads and bundled-runtime use were confirmed separately and do not close these CLI defects.

## Original idea

<pre>IDEA: we need to gracefully handle ignore directories, on our first adopter, 295k files was too much for the call stack</pre>

## Source

user:2026-12-02:idea-first-adopter-295k-files-call-stack

Captured: 2026-12-03T02:33:48.461Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-gracefully-handle-ignored-directories-and-large-cf2eb687749a",
  "title": "Gracefully handle ignored directories and large repository scans",
  "originalText": "IDEA: we need to gracefully handle ignore directories, on our first adopter, 295k files was too much for the call stack",
  "source": "user:2026-12-02:idea-first-adopter-295k-files-call-stack",
  "capturedAt": "2026-12-03T02:33:48.461Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "first-adopter-295k-files-ignore-directories-2026-12-02"
}
-->


## December 3 VIBE implementation

Source: user:2026-12-03:vibe-open-work-items. Earlier proposals above remain historical capture context; capability work owns current lifecycle.

Implemented Git-aware tracked/nonignored inventory, iterative asset walking, located disappearing-file errors and optional inspection progress. Known Git roots fail closed when inventory is unavailable. A synthetic 150,000-name fixture reproduces and verifies the old stack mechanism. The original 160GB adopter folder remains unmeasured.

The [integration verification](../product/capabilities/skill/guided-workflows/open-work-vibe.verification.md) owns actual final results and limitations. AI-assisted semantic choices are nondeterministic; deterministic application does not prove semantics.
