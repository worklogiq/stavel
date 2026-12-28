# Evidence diagnostics, document semantics and distribution qualification

<!-- mdcomposer:meta
title: "Evidence diagnostics, document semantics and distribution qualification"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-27
-->

[Execution plan](consolidated-foundation.execution-plan.md) and
[governing decision](consolidated-foundation.decision.md), TASK 90e9e26d94d4.
All three branches started from eng-01 completion journal
`60f3a6195f8ffa9cfd650b360c81d7c0fb992d052817e4a00e174fd09694e7c3`.
Allocation is recorded in the packet. The coordinator integrated shared CLI,
API, configuration, bootstrap, package, help and audience guidance. Separate
implementers and reviewers used isolated roots. No live provider or host changes.

## eng-02 proof diagnostics

F01 and F02 diagnostic responsibilities only. Read
[the evidence contract](../../cli/work-management/evidence-continuity.design.md).
Use `node dist/stavel.cli.cjs packet read --input FILE --diagnose` and
`check --input FILE` from the selected root. Reproduce using
src/lifecycle/packet-diagnostics.service.test.ts and
src/cli/workspace-diagnostics.cli.test.ts. The prior reader stopped at
the first proof mismatch, and the prior CLI rejected --diagnose.

1. Independent Windows and Ubuntu WSL Node 20.19.6 fixtures, versions 1
   and 2 under LF and CRLF, surfaced all seven discrepancies among 22 rows.
   Three of six proofs were representation candidates and four of seven
   designs differed. Nonzero exit, same raw bytes afterward. No readiness.
2. Missing Git history, bad fallback, changed section, escaping locator and
   cycle stayed visible with safe siblings. Tested 32 MiB plus one refusal,
   limit-three traversal, stale cursor and strict mutation refusal.
   Review found unsafe query disclosure through the locator and check path.
   Refuse unsafe labels before observation and use only safe report paths.
3. Opaque governing, question, policy and pack changes invalidate direct and
   transitive consumers. Review found impact aliasing for same-named packet
   and slice owners and for revision roles. Distinct scope and role keys
   passed retest. Caller-supplied revisions do not authenticate policy.
   Full applicable resolution and cross-slice scenarios remain outstanding.
4. Restoring original fixture bytes recovered strict reads without projection,
   mutation or storage conversion. CLI, API and check agreed. Independent
   review passed all four after corrections. Reuse of bounded readers and
   strict validators avoids a second proof store. Recovery and successor
   mutation remain eng-03 responsibilities.

## eng-05 document meaning

F14, F15 and F18. See [document integrity](../../cli/markdown/document-integrity.design.md).
Repeat the adjacent document-metadata and metadata-edit service tests in
src/markdown, `inspect --input DOCUMENT` and the repository check.

1. Independent comparison covered comment, missing header, mapped Status,
   alternate suffix, custom public root, five local versus six exchange fields
   and four unattributed claims. Refuse unproven acceptance before remapping.
   Line and block mappings agree, including separately protected active
   claims. Historical dates require explicit confirmation when locally
   required. Planned delivery in the deferred adapter story is independent
   of document state under the taxonomy policy.
2. Initial review reproduced a lossy invalid UTF-8 conversion and trimmed
   manual trailing whitespace during archival. Retest preserved BOM, CRLF,
   mixed endings, unknown fields, comments, historical placement and each
   terminal newline choice. Unsupported syntax or contradictory authority
   refused before writing. Invalid and unconfirmed dates refused. Confirmed
   leap day retained. No dependency replacement. The existing parser checks
   the before and after meaning of constrained edits.
3. Tracking applied on disposable bytes. Identical replay made no changes
   and checked rollback restored the original. Independent focused review
   passed preservation and recovery after correction.

## eng-22 portable identity

F35, A20 and A21. See [startup and identity](../../../contracts/distribution/operational-safeguards.design.md).
Use npm pack --offline --ignore-scripts, install the local archive into a
disposable prefix with npm install --offline --ignore-scripts --no-audit
--no-fund, export-skill into a fresh directory, then compare both entrypoints
and skills inspect --json. Exercise package.test.ts and the adjacent
distribution, managed-skills and entry CLI cases. No global install.

1. Previously --v refused. Compared --version, -v, --v, human and structured
   help, extra flags, paths containing spaces, a foreign project and six
   guidance changes. Compare raw launcher, runtime, catalog, input and
   entrypoint identities independently of the delivered manifest. No
   authentication claim follows from the local digest.
2. Windows PowerShell 5.1 in an isolated AllSigned child rejected the unsigned
   PowerShell shim. Explicit trusted Node and both complete entries succeeded.
   Persistent policy and project bytes were unchanged. WSL Node 18.20.8
   reported unsupported-runtime before modern parsing. The engine unit probes
   simulate 16.20.2 and the minimum boundary. They do not qualify those
   actual runtimes.
3. Original inspection omitted active evidence. Independent review demonstrated
   a substituted helper was rejected at invocation but could enter a refresh.
   Reuse the helper pin when assembling package and standalone exports.
   Recalculated standalone manifest, missing sibling, duplicate key, stale
   input, local edit, and same-version drift were independently exercised.
   Disk current, stale or unavailable load observations and cross-scope
   observations remain distinct. An edited verifier cannot authenticate itself.
4. Interrupted user refresh rolled back to the original manifest with local
   additions intact. Project refresh resumed to an empty retry and did not
   affect the user scope. Require reload observation again. No signing,
   publication, real activation, CI dispatch or downstream use.

## Owner decisions and integrated retest

On 2026-12-27 the maintainer confirmed the draft lines in commit-safety-hooks
and idea-capture are historical planning statements. The two complete archive
headers stand. Bind that interpretation by path, exact bytes and source
in .stavel-config/taxonomy.config.json. No original archive bytes changed.
Recheck `inspect --input` for each binding, the deferred adapter story and
modified controls. Independent review confirmed no other conflict across
153 archived documents. A changed digest, path or missing decision cannot
resolve the conflict. The maintainer also confirmed the story and TASK have
three independent dimensions. Observed document draft, delivery planned,
implementation not-started. Nine focused semantic and writer tests passed.

The maintainer approved official isolated runtime acquisition. Compare each
downloaded win-x64/node.exe with its same-version SHA-256 entry from
https://nodejs.org/dist/vVERSION/SHASUMS256.txt before running it. First
select a verified provisioned tool where available. No global install,
persistent policy or PATH change. Both installed and standalone entries
were checked outside the checkout's configuration authority.

| Windows Node | SHA-256 of official temporary binary | Expected |
| --- | --- | --- |
| 16.20.2 | `9f498591fd05b3aca332ce4ad966e77cd6e5c150751079ce8bad8ee499945b79` | Refuse |
| 20.18.3 | `528a9aa64888a2a3ba71c6aea89434dd5ab5cb3caa9f0f31345cf5facf685ab0` | Refuse |
| 20.19.0 | `6e3a39787e667d50487f7335c85636c2823a53e636d73c2c841d45da4e57906c` | Run |
| 26.15.1 | `b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e` | Run |

Used the verified Codex PowerShell 7.6.9 and its Node reporting 24.22.1,
Windows Node 20.19.6, cached 22.24.0 and 24.22.3, WSL Ubuntu 22.04 with
18.20.8, 20.19.6 and 24.11.0. AllSigned was tested in a stricter disposable
5.1 process on the preceding build before the metadata change. No host
protection or signed launcher claim. The first integrated suite exposed a
legacy status conversion conflict and a changed malformed-package response.
Preserve original Status prose during mapped conversion. Return the existing
package config refusal to stderr, keeping unsupported-engine JSON separate.
A later integration run failed a compound init test during concurrent guidance
edits. The cause was not established. All three focused init tests passed
in isolation. Freeze packaged sources during full verification.

| Reviewed identity | SHA-256 |
| --- | --- |
| Base | `4f5d9e344110716b78a5565e56688b44f22ebe2a5aeb058fcfb79dce9ad69be4` |
| Integrated working set before checkpoint | `2e928b48eb25dbaba550379c403ee083d5ee6ced3b1255a20acb0b297d908566` |
| Resolved configuration, compact JSON | `582f4721c49daf8d107c838a42fc008ef82cb3f17cb608b0d9ea7b854dded84b` |
| Launcher | `d0516ccaf8bce3de64281cbf532cf51102f9b2eff0f2cde9ec72a080ba536047` |
| Runtime | `71240f20ea34b6f7b0eb40ca221627fc5c80a5a91485ad5cc7de4434c1701334` |
| CommonJS API | `c117a3345e0a236187524ec9e3ab1255b58d7b69e079777d6e82e17bbc102c2e` |
| Offline package | `4c40dc9938aacf9313f2905520cb80d5632372811cb01eed78e360986ffcdf5c` |
| Portable export | `ee0be5ca969e35e9289e6879ca766653aaa2c8ca84f0416e3f782ac36c5770f0` |

Final Windows replay passed 72/72 probes (two entries, four downloaded
runtimes and nine invocations per pair). Result array SHA-256
`26037e62d18ecf363a4ccfd30ffdd5688bdce8f0e609b8b6a372a00318622d7e`.
Temporary runtimes and package qualification fixtures removed after replay.
The independent reviewers passed all eleven checks on the integrated build.
npm test passed 931 with one unrelated permission-dependent skip and no
failures. npm run check and scoped Markdown lint passed with no new debt
(40 previously accepted findings). No approvals transferred. Retain
general recovery, policy, release, activation and integrated review obligations.
