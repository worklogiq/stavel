# CI checkout and path-identity verification

<!-- mdcomposer:meta
title: "CI checkout and path-identity verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-11-28
-->

[PR #1](https://github.com/worklogiq/stavel/pull/1) exposed two assumptions in its first CI run. The source-root CLI test assumed that local hooks were already activated, although fresh clones correctly require local activation. Windows runners also use short path aliases such as RUNNER~1: raw comparisons rejected the actual owned runtime, absolute IDEA context looked outside its owner, and session identity changed when a previously absent target was created. Several fault injectors compared raw fixture paths with canonical operation paths and therefore missed their intended intervention.

The filesystem helper now canonicalizes the nearest existing ancestor without creating the target or permitting symlinks/junctions. Target identity remains stable across creation. Hook runtime and absolute IDEA context comparisons use canonical paths; missing/modified assets, containment and exact selected runtime identity remain enforced. Migration/guard/export injectors use canonical fixture roots. The CLI manual-adoption test builds an isolated valid setup, removes installer registration, and verifies a zero-question, byte-preserving repeat; it no longer depends on the developer checkout's private configuration. Its setup has an explicit bounded timeout and buffer.

Local npm test passed **394 cases: 393 passed, zero failed, one existing Windows permission skip** (.cache/pr-1-portability-tests.log), including a new stable-identity/filesystem regression. A real Windows case-alias trial validated the same owned runner without modifying Git refs (.cache/pr-path-alias-trial.json). A fresh-clone trial retained the correct incomplete/activation-missing result (.cache/pr-fresh-init-trial.json). Existing CI logs and the original failed run remain available in GitHub; the fix does not waive their failures or weaken expected refusals.

The next CI run passed all four Linux jobs and the Windows runtime cases; Windows exposed one remaining export fault-injection fixture that still compared a short path. Its fixture parent is now canonical, and all seven focused export cases passed locally. No export behavior or expected preservation assertion was weakened.

The owned source runner is upgraded through the existing checked runtime plan, and final repository/staged checks validate that update and the pinned historical packets. This record closes the local correction evidence. The PR's checks own the actual external Windows/Linux and Node-version matrix result; this document does not substitute local tests for remote CI or claim human approval.
