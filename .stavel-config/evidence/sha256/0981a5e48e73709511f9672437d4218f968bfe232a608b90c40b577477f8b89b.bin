# Markdown transport qualification and recovery checkpoint

<!-- mdcomposer:meta
title: "Markdown transport qualification and recovery checkpoint"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

## Selection receipt

The [P0 qualification](successor-selection.verification.md) preceded real
selection. Its AI mapping warning, sources and dispositions apply. Independent
review covered the exact bound diff and 180 inputs. Checked dry run and apply
agreed on 51 changes (29 packet files, 21 retained objects, then the TASK).
History entries 14 through 16 record authority, binding and selection.
Replay proposed zero writes. One active successor started with 26 planned
slices and 93 pending checks. All 23 predecessor slices remain planned in the
original packet. Do not repeat selection on resume.

| Identity | SHA-256 |
| --- | --- |
| Bound preview | `65a4b94b8c8aecbd9ed33b041a18ea655024c17d96aadede1aae635c74a0dd8d` |
| Local transaction journal ID | `0ccbb35d480a598390a1bc50ae2297f18f5a3ed49c82cd12cb9671a6054ce036` |
| Successor manifest | `e5a2d82911efb95ed83be56550e0a41a57dfed4ef6b7c269e22969fcb1897bb3` |
| Working set before this checkpoint and lifecycle updates | `ee9dfa61746b0207400b838d91e5c31b0d4d9ee72ebbdf9404609516f86a30c5` |
| CLI | `b42fa3403a8c6066099034454751cc259780c8a49c029c14f915b27d94e3187e` |
| Markdown helper | `f9beb54042edf55e5d87db784dcfaa8843f5ccb496114dde1d6d6c30e6cfc71b` |
| Local offline package | `97208fd2ae17dee0947daf89bb7b6cee0ea8858dc3666386d5b297433ba2d975` |

## eng-01 under the [approved plan](consolidated-foundation.execution-plan.md)

F03 remains open. Independent verification used Windows and Ubuntu 22.04
under WSL with Node 20.19.6, the same built pair and an extracted local
package. Hashes compare direct and wrapped bytes within each platform.

1. **Passed for this candidate.** Real structured previews from both source
   and extracted package matched direct output and status with empty stderr.
   Split UTF-8, noisy diagnostics and invalid invocation (status 2) also
   preserved channel behavior. For the repository preview run
   `node dist/stavel.cli.cjs docs index --root . --input docs/internal --dry-run --json`
   and compare raw stdout against `node dist/mdcomposer.cli.cjs index` with
   identical options. Both returned 1 with 3,699,540 bytes before this record.
   The same 110 historical diagnostics remain (107 public to internal links
   and three template targets). Subsequent document edits change byte hashes.
2. **Failed.** Missing or replaced sibling, inventory exclusion including
   repeated and equals-form roots and serialized apply, unavailable temporary
   storage, configured limit and overflow beyond 64 MiB, malformed output,
   helper deadline, interrupt and disconnected reader were exercised.
   The Windows open unread pipe defeats the deadline. Cleanup after forced
   termination is unproven. Wrapper peak RSS sampled during parity runs was
   68,404 KiB on Windows and 92,516 KiB on Linux.
3. **Passed in isolation.** Restored the previous matching pair and then
   verified the candidate pair again on both platforms. Broad generation
   remains suspended. No installed environment changed.

| Fixture | Bytes | SHA-256 |
| --- | ---: | --- |
| Windows success | 3591029 | `256ebb38a5b2243b5f81691038dc277fba1f8127747325f62d3b3ec6ba639254` |
| Windows validation | 3591255 | `23f8a1c9ed3d4e37c9414a00edbbb0dc209f903df9125d4ad5094a6b4a201af3` |
| Linux success | 3590981 | `ac9ac2db4b72f0aae163fc1da90305d33d4c5e7974a1509bdeb359c932834432` |
| Linux validation | 3591207 | `380dc12e05608aaaef6bbbaad2128b3e341fadde550d72579da15015ad659735` |
| Windows repository | 3699540 | `acfe288ef0d627f7faac44a0897fae6082ffe66967d18cf59c463b8e775dae7a` |
| Linux repository | 3699540 | `46e675013ca012c404f3cc2e8b6fda773b0e72c9da2922cd0b6673bb9a864bf1` |

## Exhausted recovery

Run `npm test` and inspect the two open unread consumer tests in
`src/cli/docs-transport.cli.test.ts`. Pause one pipe and drain the other.
Expect exit 1 after the 2 s deadline without help from the 12 s watchdog.
The first correction (CLI `f4bb56d07179966ffd90cd5fe72877ae6c93642985ea83d82e9ff83a2c834ecc`)
destroyed the stream on abort but stalled on both platforms. The second
added executable exit after cancelled output and cleanup. Linux passed 7/7.
Windows passed 5/7 and required the watchdog for JSON stdout and human stderr.
A separate Windows structured run with a 500 ms limit remained stuck at
4,317 ms and exited at 4,332 ms after the reader resumed.

Two independent probes isolated the cause without Stavel. Schedule a 500 ms
timer in a Node child and issue sequential 64 KiB writes from write callbacks.
Resume the paused parent pipe at 1,800 ms. Windows stdout write four and
stderr write three blocked until resume. Timers fired at 1,812 and 1,810 ms.
A same-thread timer cannot enforce cancellation during such writes.

Coordination rules 6 and 7 require maintainer escalation. No independent
slice is ready. Preserve the current packet and blocker. On renewed bounded
authority, isolate cancellable output from the deadline owner on Windows.
Prefer the smallest mechanism that proves prompt exit, child and spool cleanup,
backpressure and byte integrity. Requalify all three checks independently on
both platforms and repeat integration before releasing dependents. Keep
remaining audit and cross-slice scenarios, integrated REVIEW and CLOSE pending.

## Authorized recovery on 2026-12-27

The maintainer authorized two further correction and verification cycles
and approved isolating blocking Windows writes from deadline enforcement.
TASK history entry 18 records the resumed scope. The first additional cycle
uses a separate Node relay per used Windows output descriptor. Each channel
waits for its write callback. The parent retains the timer, spool ownership
and helper cancellation, then waits for relay closure. Non-Windows and
callback output need no extra processes. No shell or additional installation.

| Input or candidate | SHA-256 |
| --- | --- |
| Resumed working set | `a03c964c4654c4c2cf631f5dc25c21a4b7d08a93bb79fb6f9d7cd0c58e8e8d91` |
| Integrated working set before evidence | `fddf70e8d88279c175998c6d77acd761b59eae4516cb3edaec0a31d0bf0d8043` |
| Governing philosophy | `287ebc8a79159a1e1f3109bcb3ddc6c059a1d04bed82d986afd0b230d01f645f` |
| Config explain, compact JSON | `c42416df15c467e99a5683d1ac352991d8d0c59046bcac3f2e91ae9030492ba0` |
| src/cli/docs-transport.cli.ts | `d06e4d095c083209a04a4f81a5fd26710b8855389608ad0593d365097934c54b` |
| Adjacent tests | `fd3df8d2b90049e567cc4479a5f9a0adb775b1e2c570fd0db243a4f24c747115` |
| CLI with unchanged helper | `254a105bc3037239cce33ab52165af61304a9a509ba6b28576695dd56c49d3ff` |
| Independent offline npm pack without scripts | `002ac31ca3260ff4127301b7b88fbaf3a61d75546a3e59571aa4280ce5c7a6c9` |

Independent verifier on Windows and Ubuntu 22.04 WSL, Node 20.19.6,
compared source and relocated package execution with the direct helper.
Repeat the procedure above with the updated transport tests and the same
pair. Synthetic faults replace only the fixture distribution helper and pin.

1. **Parity passed.** Status 0 and 1 previews matched bytewise with empty
   stderr on both systems. Windows returned 3,591,046 and 3,591,272 bytes,
   Linux 3,590,981 and 3,591,207. Split UTF-8 and concurrent diagnostic
   truncation preserved channel order. Wrapper peak process RSS for these
   samples was 69,188 and 92,708 KiB respectively, excluding child processes.
   Windows repository dry run matched all 3,705,944 bytes, status 1 and the
   same 110 baseline findings. Two targeted previews matched without errors.
2. **Failures and cleanup passed.** Repeated the helper substitution,
   inventory, bad storage, quota, timeout, malformed data, SIGINT and
   disconnected consumer probes. With a 500 ms limit and no reader resume,
   JSON stdout and human stderr returned 1 after 708 and 705 ms on Windows,
   629 and 1,132 ms on Linux, including startup and bounded reporting.
   No second JSON or remaining spool. The Windows observer recorded all eight
   helper and relay exits across both stalls and at most one pending write
   per relay. The regression tests now check every observed descendant PID.
3. **Recovery passed.** Restored the previous matched pair in isolation
   and requalified the current pair on each platform. No activation or
   publishing. Broad generation stays on hold for the document findings.

Independent semantic review passed all three checks. The extra Windows
startup cost is justified by the demonstrated blocking write and independently
cancellable channels. Simpler same-thread controls had failed. No new runtime
dependency or permanent supervisor. Help and operator contract still agree.

The first full run exposed a test-only Windows preload quoting failure in
both PID probes (895 passed, two failed, one skipped). Normalizing separators
inside quoted NODE_OPTIONS preserved PID assertions and production bytes.
Both platforms then passed all seven focused cases. Windows npm test passed
897 with zero failures and one unrelated permission-dependent skip.
npm run check reported zero diagnostics with 40 unchanged debt findings.
Scoped Markdown lint and git diff --check passed. This resolves the eng-01
transport obligation for F03. Retain the earlier failed observations.
