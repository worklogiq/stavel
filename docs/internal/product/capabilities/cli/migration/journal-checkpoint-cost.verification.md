# Full-bundle initialization journal cost

<!-- mdcomposer:meta
title: "Full-bundle initialization journal cost"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Finding and authority

The owner's continuing instruction is to finish implementation and prepare Stavel for npm publication. Exact source commit 8e0fb42539125629d72f6d926d1b7d3476a92cf4 produced a provisional artifact whose package and native Codex checks passed, but its [hosted matrix](https://github.com/worklogiq/stavel/actions/runs/46992594401) failed the Windows Node22 planning-service initialization case. This is an actual release-acceptance failure; prior local passes and the provisional archive do not override it.

The failing case was `init dry-run creates no files; actual init seeds an editable template and ask policy`. Its preview succeeded; the actual apply assertion at src/planning.service.test.ts:64 received null child status instead of zero. Total case duration was 188,272.3075 ms with an unchanged 180,000 ms per-child bound. The original assertion did not retain child error code or signal: timeout is a strong timing inference, not a recovered ETIMEDOUT observation. The independent 45-second Git-guard initialization case passed in 23.293 seconds. No guard timeout, child limit, buffer limit or expected behavior was relaxed.

The original hosted run subsequently finished with six successful cells and two failed Windows cells. Node20 additionally failed the manual-adoption case with null status (206,040.3348 ms total; missing child error diagnostics) and the real aligned-hook initialization case. For the latter the actual retained event explicitly reports ETIMEDOUT, SIGTERM and 45,024.2361 ms against 45,000 ms; its subsequent real commit/push assertions were not reached. This is separate from the Node22 guard pass and is not hidden behind successful cells. The duplicate event in assertion text and console diagnostics is one trial, not two.

The Node20 manual-adoption failure maps precisely to the healthy-repeat assertion at src/stavel.cli.test.ts:135, using ideaCli's existing 30-second child bound. It is not the preceding 60-second first-apply assertion. The case's total time includes the direct full-skill fixture installation before timed child launch. Its original null status has no retained error code/signal, so its underlying failure is unqualified. Removing redundant write work does not by itself establish the cause of this read-only repeat failure.

## Bounded original-source measurement

A single fresh Windows Node22.23.5 full-bundle fixture exercised the same preview/apply route with the original bounds and runtime SHA-256 e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221. Transparent write/rename observers called the original functions unchanged and wrote telemetry outside the selected roots. Equality/byte-count overhead was measured separately. These local controls did not reproduce the hosted timeout.

| Phase | Elapsed | Actual status/error | Journal writes/bytes |
| --- | --- | --- | --- |
| Dry-run | 4.363 s | 0 / null | 0 / 0 |
| Apply | 36.446 s | 0 / null | 452 / 8,031,846,944 |

Apply performed 452 journal renames. Of its writes, 193 contained exactly the same bytes as the preceding write to that journal: 3,394,456,197 bytes, or 42.26% of the total. Observed write time was 8.103 seconds; telemetry comparison/byte counting added 3.468 seconds. Preview stdout was 17,822,902 bytes and apply stdout was 63,235 bytes, both below the unchanged 32 MiB limit. Both final journals were complete: repository 822,790 bytes and selected skill 33,848,280 bytes.

Raw evidence is retained at .stavel/runtime/hosted22-init-diagnosis/before/summary.json, apply.trace.jsonl, executed-helper.mjs and executed-observer.cjs. The earlier two-host package trial independently produced a 67,682,049-byte complete skill journal and took 111.203 seconds for combined first initialization. These observations establish redundant full-journal work, not the precise hosted machine's resource schedule or a guaranteed latency improvement.

## Selected bounded correction and acceptance

Persist the initial snapshot, every changed directory snapshot before a payload write, every completed-file checkpoint and final/recovery state changes. If directory creation changed no journal field, the pre-payload full journal would be identical to the previously persisted checkpoint; avoid that duplicate serialization/write. Preserve journal destination containment and parent no-link validation at every payload boundary. Journal schema, plan/snapshot hashes, writer locks, original bytes and explicit recovery remain unchanged.

The independent source review at .stavel/runtime/journal-checkpoint-optimization-review.json identified required crash, new-directory and junction/refusal verification. An actual child must be interrupted after payload rename but before its post-file checkpoint and prove preserving resume/rollback. New nested parents must be recorded before a failed payload effect. Preserve original diagnostics and enrich future child-failure messages with actual error/signal/output size instead of silently increasing limits.

The implementation retains cheap path/parent checks even when skipping a rewrite, requires an existing journal to be a regular file, and restores a missing checkpoint before the next payload effect. Six new focused cases cover interrupted payload effects, a real child exit after rename with parent resume/rollback, new-parent persistence, missing checkpoint restoration, journal-directory substitution and parent-junction refusal. The independent source/test review found no blocking issue. It does not claim to repair unrelated pre-existing payload-directory recreation behavior.

## Measured corrected-source comparison

One coordinated rebuild passed. The same Node22 route, original time/buffer bounds and transparent observer then ran once against the corrected source. Both children returned zero with no signal/error; both journals finished complete. The previous raw receipts remain unchanged; new evidence is at .stavel/runtime/hosted22-init-diagnosis/after/summary.json and its raw trace.

| Apply measurement | Original | Corrected |
| --- | --- | --- |
| Elapsed | 36.446 s | 25.853 s |
| Journal writes/renames | 452 / 452 | 259 / 259 |
| Journal bytes | 8,031,846,944 | 4,637,603,003 |
| Byte-identical consecutive writes | 193 | 0 |
| Observed filesystem write time | 8.103 s | 4.582 s |
| Observer comparison/byte-count overhead | 3.468 s | 1.763 s |

This single pair observed approximately 42.26% fewer journal bytes and 29.1% lower total apply time. It is not a statistical benchmark or a guaranteed hosted improvement; differing observer overhead is shown rather than concealed. Corrected dry-run took 4.436 seconds, produced 17,823,694 stdout bytes and wrote no journals. Apply stdout stayed 63,235 bytes. Journal schema and required checkpoints remain unchanged.

Independent raw-event aggregation matched all counts, renames, byte totals and zero write errors. The corrected bundled CLI hashes to b2c470898e267492f1bfb04b8e6311b9ac36a0ae8368c54e3f9d06c3e6027066. Runtime bytes and fixture identities changed, so complete journal images are not claimed identical: the actual total-byte reduction differs slightly from the old duplicate-byte total. The review receipt is .stavel/runtime/journal-checkpoint-before-after-independent-review.json, SHA-256 ab8b5c478c0388a1c87572558b3ee37562c4605b9cf0d9cd20fefece4a9ff93e.

## Focused Windows acceptance

The coordinated Windows Node22 build and repository check passed. All 31 migration/planning tests passed with zero failures or skips in 39.918 seconds, including the real child exits and each new refusal/recovery case. The selected manual-adoption and actual Git-guard cases then both passed in 62.111 seconds, including every original protected commit/push and allowed-operation assertion.

Actual child diagnostics report status zero, error null and signal null throughout: story preview 4.427 seconds, story apply 25.728 seconds against 180 seconds, manual first apply 10.218 seconds against 60, healthy manual repeat 7.778 seconds against 30, and real guarded initialization 12.280 seconds against 45. Child limits, output limits, file selection and semantic assertions remain unchanged. The original failed hosted receipts are preserved; these focused local results do not certify future CI.

Production source SHA-256 is 0594a90f30b5d40f3ec36220c81dac01240261b92237d767c49957afb63b8392; migration-test SHA-256 is bc1e935e499ef287415c13f2748b6789f358f81af079bd4cc6aed12ce7af2076. Before/after/focused logs remain under .stavel/runtime/hosted22-init-diagnosis. The original hosted independent review is retained at .stavel/runtime/hosted-release-ci-46992594401/independent-review.md, SHA-256 32c2a7687a98a666b7a0d82fbe7f32f831d28777436e27e6bfa8a02809328277.

Complete corrected-source validation and corrected exact-revision hosted CI remain pending in this active record. Do not call the release accepted or attribute the original hosted failure solely to journal I/O until the resulting source is actually verified. Previous candidate/host receipts remain immutable and identify their original bytes.

## Subsequent integrated result

The corrected 470-file source was committed as bae59302cf961609d0acfcee523c8549e8e878e6 after full non-root Linux Node24 verification: 490 tests, 488 passed, zero failed and two explicit older-Git/platform skips, plus all five CI-equivalent steps and unchanged source hashes. The [new exact-revision hosted run](https://github.com/worklogiq/stavel/actions/runs/46997536931) then passed all eight Windows/Linux Node20/22/24/26 cells: each 490 tests, 489 passed, zero failed and one platform skip. All five steps, actual process-exit recovery tests and unchanged timed assertions passed on every cell.

The formerly failing Windows20 healthy repeat passed in 15.624 seconds against 30 and real guarded init in 21.335 against 45; Windows22 story apply passed in 137.561 against 180. This qualifies the corrected source endpoint without recovering the exact original machine schedule or guaranteeing future latency. The [candidate handoff](../../skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md) binds the new tarball, package/host checks, retained independent reviews and still-open release gates. Later reporting changes are separate from that frozen source/artifact and were not repacked into it.
