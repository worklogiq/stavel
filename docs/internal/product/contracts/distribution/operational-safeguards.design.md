# Operational safeguards for Stavel

<!-- mdcomposer:meta
title: "Operational safeguards for Stavel"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

The [engineering foundation](../framework/engineering-foundation.design.md) needs reliable
tool invocation, identifiable guidance and enforceable repository policy. These proposals
have independent acceptance boundaries. They authorize no changes to host settings, CI,
installed tools or releases. Other adopters can choose their own controls.

| Responsibility | Existing owner and boundary |
| --- | --- |
| Windows startup and version discovery | [CLI](../../capabilities/cli/cli.design.md), [version task](../../../tasks/task-add-stavel-version-command-9082f84fa3a8.recon.md) and [tooling philosophy](../../../philosophies/tooling.philosophy.md). Respect project runtime selection. |
| Artifact qualification and publication | [npm distribution](npm-release.design.md), [dependency snapshots](dependency-snapshots.contract.md) and [published 0.4.0](../../../../public/release-0-4-0.overview.md). Publication requires separate authority. |
| Portable export and local refresh | [Managed skills](../../capabilities/cli/skill-export/managed-skill-installation.design.md) and [installation guide](../../../../public/skill-installation.guide.md). An active host needs separate evidence. |
| Repository administration | Maintainers own GitHub rules, app access and emergency recovery. [Local controls](../../capabilities/cli/initialization/git-guard-controls.decision.md) and [guided review](../../capabilities/skill/guided-workflows/work-context.design.md) cannot enforce the remote boundary. |

## Windows startup and discovery

[Issue #15](https://github.com/worklogiq/stavel/issues/15) describes two failures in order.
Under [AllSigned](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies),
PowerShell can select npm's unsigned stavel.ps1 and refuse it before JavaScript runs.
Reinstalling the same package provides no signing guarantee. Explicit stavel.cmd reached
Node 16.20.2, where loading node:readline/promises failed before the argument handler.
The [CLI entry](../../../../../src/cli/stavel.cli.ts) imports that module at top level.
The [package](../../../../../package.json) requires Node 20.19.0 or later.

On a separate RemoteSigned Windows host the bare command selected a NotSigned script.
Using stavel.cmd with Node 20.19.6, --version and -v returned 0.4.0 and --v refused
with exit 1. This confirms [#7](https://github.com/worklogiq/stavel/issues/7) on a supported
runtime. The AllSigned and Node 16 failures are issue evidence, outside this local trial.

### Proposed invocation contract

Give users and agents the same route in first-install guidance, help and the exported skill.
First inspect command precedence, effective policy, selected shim, signature and runtime.
Resolve tools to trusted absolute paths before running anything in a foreign checkout.
If a launcher is prohibited, respect that decision. Do not change policy or sign the
generated shim locally. Where native command wrappers are permitted, explicitly select
npm.cmd and stavel.cmd. An illustrative PowerShell session follows. Installation is a
separately selected network and filesystem action.

```powershell
Get-Command stavel, stavel.cmd, npm.cmd, node.exe -All
Get-ExecutionPolicy -List
Get-AuthenticodeSignature -LiteralPath (Get-Command stavel.ps1).Source
node.exe --version
npm.cmd install --global @worklogiq/stavel@0.4.0
stavel.cmd --version
```

The example identifies the observed published version. Verify the approved candidate
separately. A shim may prefer an adjacent node.exe. For a legacy project select an
independently maintained tool runtime and package prefix outside the project. Provision
that prefix using the approved Node distribution's npm CLI and an exact package version.
Invoke this pair directly, without changing PATH, switching a global version manager,
adding a project dependency or modifying lockfiles. Here the variables name verified
absolute paths. The skill entry is scripts/stavel.cli.cjs in the selected complete bundle.

```powershell
& $toolNode $toolNpmCli install --global --prefix $toolPrefix @worklogiq/stavel@0.4.0
$entry = Join-Path $toolPrefix 'node_modules/@worklogiq/stavel/dist/stavel.cli.cjs'
& $toolNode $entry --version
& $toolNode $skillEntry help
```

Use argument arrays for agent launches. Verify the actual executable and selected distribution,
including project versus user host selection. Use the tool runtime for Stavel children and
the project's own runtime for its build and tests. Offline use reuses provisioned artifacts.
If no permitted launcher or supported runtime exists, stop and identify the missing prerequisite.

Keep the engine floor. Put a minimal CommonJS entry compatible with the reported old parser
at both existing executable paths. Read the actual Node version and compare numeric components
against the package's declared minimum before loading the application bundle, even for help
and version. Load the modern program as a separate sibling only after success so parsing it
cannot precede the check. Include that sibling in packaging, export and integrity checks.
On Node 16.20.2 return exit 1, no version on stdout and an actionable diagnostic such as
“Stavel needs Node >=20.19.0. Detected 16.20.2. Select a supported tool runtime and run
its node.exe with the installed CLI entry.” For requested JSON, emit one structured failure
with code unsupported-runtime, actual and required versions. Missing executable and blocked
PowerShell launches need host-side guidance because the bootstrap cannot run.

On supported runtimes accept exactly the standalone aliases --v, -v and --version. Return
one identical installed distribution version line and exit 0 without resolving a repository,
prompting, writing or using the network. Document all three in help and the public CLI contract.
Preserve invalid argument refusals. No version subcommand is requested.

Offer a separately maintained Authenticode-signed launcher only if required by deployment
policy. A publisher must control final bytes, protect signing keys, timestamp, distribute a
trusted chain, verify revocation and renew or revoke and replace compromised builds. Refuse
untrusted or altered launchers. Signing an npm tarball cannot sign a subsequently generated
PowerShell script. Package provenance identifies the build source, release integrity checks
the exact artifact, and Git signatures concern commits. None confers authority to publish.

**Acceptance.** Use the packed artifact, then independently verify any published artifact
before claiming installed support. Exercise Windows PowerShell 5.1 with AllSigned and a
supported runtime, PowerShell 7, agent launches, paths with spaces and a project pinned
to Node 16. Compare policy, project runtime and project tree before and after. Test both
entries on 16.20.2, just below the minimum and at the minimum, plus supported CI lanes.
Verify every alias outside a repository, human and structured help, invalid flags,
missing runtime, prohibited shim and any signed-launcher tampering. Repeat from a relocated
bundle. A source-only test cannot qualify installation.

## Immutable distribution and active guidance (F35)

At the design baseline, three inspected 0.4.0 installations matched all 372 declared file
hashes. Against an in-memory [checkout export](../../../../../src/export/assembly.service.ts)
at the same version, each differed on six of 104 framework Markdown files plus SKILL.md.
Differences included PLAN, STRICT and REVIEW. This is evidence of distinct content,
without evidence of tampering or which guidance a live host loaded.

### Proposed identity and refresh

1. At qualification record immutable source commit, clean build inputs, catalog and profile
   versions and digests, build toolchain, exact packed artifact integrity and expected export
   fingerprint. Tie the record to authenticated release evidence outside the mutable bundle.
   Give a changed public artifact a new release identity. A checkout build can identify
   itself by revision and byte digest without claiming it is a published release.
2. Reuse the current export manifest and fingerprint over the deterministic path-to-SHA-256
   map. Specify serialization version, sorted canonical relative paths, UTF-8 and exact bytes,
   including the manifest in the outer fingerprint only. Reject duplicate or escaping paths
   and unsupported formats. Keep the existing strict manifest reader compatible. Never embed
   a tarball's digest inside itself. Preserve existing byte rules when comparing legacy pins.
3. Compare approved source export, unpacked package export, installed manifest and actual
   files independently. Account for catalog mapping, rebased links and generated bytes.
   Report missing, additional, modified, locally owned and differently sourced entries.
   Include launcher, runtime, prompts, defaults and entrypoint. An intact old installation
   can be stale against the selected distribution. Without a trusted reference report
   unknown provenance. Do not infer authenticity from a local hash list.
4. Extend skills inspect --json to distinguish executing CLI, selected source, target host
   and scope, installed fingerprint, reference fingerprint, integrity, freshness and active
   session identity. A version match with different text reports different-content. A
   required guidance mismatch blocks claims of conformance to that revision, including
   agent progression that depends on it. Independent inspection stays available offline.
5. Keep package upgrade separate. Preview stavel update or skills update from the explicitly
   selected distribution. Review destinations and exact changes. Preserve local additions,
   refuse ownership conflicts and changed inputs, serialize writers and recover interrupted
   changes through the managed skill journal. Verify bytes and a second empty preview.
   No implicit repository migration, skill refresh or policy change.
6. Require a fresh host session or supported reload. Compare a host-reported loaded
   entrypoint and guidance fingerprint bound to the current session with the expected
   selection. Exercise a representative changed instruction against a disposable fixture.
   A probe alone cannot prove loaded bytes. Without trustworthy host evidence return
   active=unknown even when disk integrity passes. A stale session needs restart and
   reinspection. Never fabricate reload confirmation.

**Acceptance.** Two bundles reporting 0.4.0 differ in one review prompt. Each passes local
integrity. The approved reference identifies exactly one as current. A conflicting local
edit stops refresh before writes. After explicit resolution, test interruption, recovery,
scope isolation and an unchanged retry. Verify distinct stale, current and unavailable host
reports across user and project installations. Repeat without network or registry access.

## Trust in delegated operations

Use [qualified tool bindings](../../capabilities/cli/work-management/external-tools.design.md#host-controls).
A selected executable, server or script never establishes privilege or active protection.
Outside candidate control verify the exact binding, runtime, allowed destination, principal,
operation scope, disclosure and isolation. Revoke grants on substitution. Keep private
ledgers and evidence independent of the checkout and agent write access. Quarantine an
uncertain writer across reinstall or handover until its reservations are reconciled.
No fallback credential, implicit tool installation or delegated bypass of branch rules.

Distinguish [effective profile enforcement](../configuration/engineering-context.design.md#preset-activation-and-evidence)
from host administration. Verify actual PR controls and issuer separately where required.
Permission to read a run does not allow reruns, approval, merge or deployment. Local
configuration cannot prove remote enforcement. Host outages keep required verdicts
unverified without disabling unrelated CLI operations.

## Repository administration proposal

The [maintainer decision](../framework/engineering-foundation.design.md#accepted-design-decisions)
selects the solo or team rule according to verified eligibility. Reassess on reviewer
changes. Check identities and actual PR coverage before requiring any check. The
detailed controls below remain subject to separate operational review and activation.

On 2026-12-25 read-only queries for worklogiq/stavel returned protected=false on main at
a2a1348, no listed rulesets including parents and no effective branch rules. The
[workflow](../../../../../.github/workflows/framework-checks.cicd.yml) runs on pull requests,
main pushes and manual dispatch with contents read. [Run 51581313637](https://github.com/worklogiq/stavel/actions/runs/51581313637)
was a push. Its eight jobs and the commit check runs succeeded under GitHub Actions
(app ID 15368). These are observed names, without a verified PR requirement.

| Ubuntu context | Windows context |
| --- | --- |
| check (ubuntu-latest, 20) | check (windows-latest, 20) |
| check (ubuntu-latest, 22) | check (windows-latest, 22) |
| check (ubuntu-latest, 24) | check (windows-latest, 24) |
| check (ubuntu-latest, 26) | check (windows-latest, 26) |

### Proposed branch ruleset

Apply only to refs/heads/main after separate administrative approval. Start with an inactive
proposal and verify actual platform support against [GitHub rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
Do not change repository visibility.

| Control | Recommendation |
| --- | --- |
| Access | Keep public read, fork and PR contribution. Grant triage for issue handling, write only to designated integrators, rule editing only to designated administrators. Review team inheritance, collaborators, deploy keys, bots, apps and organization defaults. Limit app installations to needed repositories and permissions. |
| Integration | Require a PR and resolved review threads. Block deletion and non-fast-forward pushes. No direct updates or routine bypass, including for administrators, automation and release accounts. Do not add a separate blanket update restriction that prevents ordinary qualified PR merges. |
| Checks | Require an up-to-date candidate and all eight exact contexts from the verified app after PR preflight. Also require an independently issued policy verdict as described below. Keep names unique. Before a rename, overlap old and new producers and verify new requirements before retiring old ones. |
| Solo maintainer | Zero required approving reviews, PR and all checks still mandatory. Keep most-recent-push and code-owner approval requirements off when they would demand self-approval. Report the absence of independent human approval. |
| Reviewer team | Once eligible coverage is verified, require at least one independent approval, dismiss stale approvals, require approval of the latest reviewable push by another eligible person and code-owner review of sensitive paths. Keep alternate reviewers available. |
| Recovery | No standing bypass entries. A separately authorized administrator can restore a recorded known-good ruleset under incident control. Limit any unavoidable emergency exception by actor, purpose, duration and PR scope, record use, remove it immediately and independently verify restoration. |

### Policy integrity and fork safety

Local CLI checks and hooks give feedback. A writer controlling the checkout can alter the
inputs or runtime. A same-name Actions job, even tied to the Actions app, also cannot prove
that a PR preserved workflow semantics. Require a distinct trusted issuer for a proposed
stavel-policy check, such as a narrowly scoped GitHub App with read access to required
source and run metadata plus permission to report checks. Verify source binding on the
actual host before enforcement. No credentials issued to a candidate build may submit it.

The issuer reads the protected base revision, approved policy, locks, required mechanisms
and trusted evaluator identity independently of candidate content. Bind the result to
repository, base, head and tested merge candidate. Re-evaluate when any changes. Compare
policy and workflow deltas, including scripts, dependencies, test selectors, exclusions,
ratchets, hooks, permissions and evidence. Check actual run identities, triggers, matrix
coverage and success. Fail missing, skipped, neutral, substituted or stale required work
even where the platform would accept a non-failing conclusion. Run candidate workloads in
isolated unprivileged environments. Never evaluate candidate code with issuer credentials.

For example, a feature PR changes a mandatory check to off and reports a green build.
Evaluate the change under the protected baseline, flag the weakened requirement and refuse
the policy verdict. Restore the check or separately review a policy-only proposal under
the old authority with exact delta, owner decision, justification, compatibility evidence
and recovery. The new policy applies only after authorized integration. A permitted task
exception must be independently evidenced, scoped and current. A disabled exception path
cannot be reopened by the same task. Loss of the evaluator blocks a positive verdict.

Follow [Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use).
Use ephemeral unprivileged fork runners, read-only tokens, no release credentials, no
persisted checkout credentials and no trusted cache promotion from PRs. Pin third-party
actions by reviewed immutable revision. Avoid privileged workflow triggers executing
candidate code or trusting candidate artifacts. Require separate review of workflow edits.
Keep publication, tag protection, deployment environments and their identities outside
the PR workflow. A merge or successful job never authorizes release.

### Preflight, verification and rollback

Use read-only GitHub API GETs under repos/worklogiq/stavel for branches/main,
rulesets?includes_parents=true, rules/branches/main, actions/runs/51581313637/jobs and
commits/{sha}/check-runs. Follow all pages, record timestamp, actor visibility, exact
contexts, producer and event. Inspect classic branch protection, organization inheritance,
bypass lists and actual write or merge grants with appropriate access. Treat denied or
incomplete results as unknown. The observations above do not attest to the access roster.

Before activation, save the prior configuration, confirm a recovery administrator and
eligible reviewers, check recent PR emissions for every path including documentation,
and exercise the policy issuer against a harmless control and a weakening attempt in a
separately authorized test environment. Missing prerequisites leave protection unverified.
Verify that the required Check Run attaches to the revision the host actually uses for
the merge decision. Advance the base without changing the head and ensure the old head
verdict cannot satisfy the new candidate. Test the synthetic merge revision and refresh
or invalidate the head check according to the host's actual selection rules.
Avoid path filters that strand required checks. Qualify merge-group events before enabling
a merge queue. Confirm the permitted merge methods and strict update behavior.

After authorized setup, re-read effective rules and inspect an ordinary authorized test PR
for blocked merge before checks, unresolved conversations, changed head and independent
approval where required. Verify expected denials using a disposable equivalent for direct,
forced and deletion attempts. Never probe destructive writes on main. Confirm a qualified
path is mergeable without performing an unauthorized merge. On lockout or regression,
freeze integration, preserve diagnostics, restore the last reviewed settings under separate
authority and verify again. If prior settings offered no protection, obtain an explicit
risk decision and maintain a merge freeze until safeguards are restored. No such changes
or hosted tests are part of this design.
