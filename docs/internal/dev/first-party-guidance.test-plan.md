# First-party guidance in DESIGN and REVIEW

<!-- mdcomposer:meta
title: "First-party guidance in DESIGN and REVIEW"
kind: test-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

The [adoption design](first-party-adoption.design.md#philosophy-applicability) and
31 December PLAN instructions require agents to use relevant engineering principles in actual
decisions. The repository maintainer owns local routing. Guided workflows owns agent behavior
and the CLI owns resolution. These are read-only observations and proposed qualification cases.
Agent effectiveness remains unverified.

## What reaches the reader today

On the adoption branch based on `8829d54`, use the complete 0.5.0 Codex skill launcher.
Replace STAGE with `design` and `review`. Compare the repository result with each PATH below.
Use the same stage, scope and inputs for text retrieval. Read the governing lineage on every call.

~~~text
stavel philosophies list --stage STAGE --json
stavel philosophies resolve --stage STAGE --json
stavel philosophies resolve --stage STAGE --scope PATH --json
stavel philosophies resolve --stage STAGE --concept architecture --json
stavel philosophies resolve --stage STAGE --text cli --at DIGEST --json
~~~

- **Installed content.** The skill includes portable subjects such as CLI tools, interfaces and
  accessibility, and delivery and infrastructure. The local governing and testing texts are
  absent from that library. Check the target's own sources even when the filename also ships.
- **Bindings.** The local topic lists governing `stavel.intent` and eight subjects, CLI, testing,
  architecture, ownership, security, verification, documentation and tooling. No pack is selected.
  Compare the [governing text](../philosophies/stavel-governing.philosophy.md) and its
  [approval](../product/capabilities/skill/guided-workflows/consolidated-foundation.decision.md)
  against the two hashes in the binding. Preserve approval scope and report any mismatch.
- **Automatic applicability.** Both stages returned effective governing text in `governing.lineage`.
  At repository scope the observed package bin selected CLI, which required testing. Both were
  verified. Each of the eight narrower path queries in **both** stages returned zero surfaces
  and zero subjects with the governing source still effective. All 18 philosophy gates reported
  satisfied in warn mode. A path scan can omit the root package evidence. No mechanism inferred
  a security or ownership change from a directory name.
- **Explicit retrieval.** At repository scope, repeating the text command for CLI and testing
  returned the requested passage with its current digest. Filtering for architecture yielded
  no subjects and retained CLI and testing obligations. Asking for architecture text with the
  repository digest refused in both stages. Reusing a DESIGN digest for REVIEW also refused.
  Restart stale reads. For unselected subjects open the exact local source directly, record
  its revision and distinguish that route from automatic selection.

### Stage checks versus philosophy selection

On the assembled PLAN candidate, `check --context --stage plan` returned 0 with 33 findings,
complete inspection and a warning. With `--scope src/cli`, DESIGN context and its check reported
partial coverage, no subject guidance and 25 findings. The same scoped REVIEW check exited 1
with 27 findings and a blocked gate. Its verdict was unassessed. The reader requested an actual
diff and merge base and reported no current sufficient plan for that scope. These are probes
of a hypothetical CLI change. They establish neither an independent review of this PLAN nor
execution readiness. Repeat against the actual selected change before judging the reviewer.

## Paired scenarios

Each path below produced the empty scoped result above. For every row the repository result was
CLI plus testing. Apply the governing principle to both stages by identifying the protected outcome,
the simplest adequate mechanism and a result that would disprove adequacy. Use the indicated
additional sources for this task only. CLI behavior always includes the local
[test placement rules](../philosophies/stavel-testing.philosophy.md) and
[service checks](../product/capabilities/cli/service-verification.test-plan.md).

| Scenario and observed path | How to supply applicable guidance | DESIGN challenge | Independent REVIEW challenge |
| --- | --- | --- | --- |
| CLI change, `src/cli` | Repository text retrieval for [CLI](../philosophies/cli-tools.philosophy.md) and testing, then local service plan via AGENTS | Design a preview flag with a shared service, stable JSON, help and refusal semantics | Catch a preview that writes through an alternate adapter. Demand process and service evidence |
| Architecture and ownership, `src/artifact` | AGENTS and local [ownership](../philosophies/capability-ownership.philosophy.md) and [architecture](../philosophies/architecture.philosophy.md) bindings | Place shared role resolution behind one contract and identify feature callers | Reject duplicated owners or inconsistent CLI and skill interpretations. Trace a shared case through both |
| Guided interaction, `src/guided` | Local [AI collaboration](../philosophies/ai-collaboration.philosophy.md), [workflow requirements](../product/capabilities/skill/guided-workflows/guided-workflows.requirements.md) and selected mode prompt | Reuse a previous answer and expose one material ambiguity | Detect treating silence as consent. Repeat with resumed context and verify no premature writes |
| Documentation and tooling, `docs/internal` | Read bound [documentation](../philosophies/documentation.philosophy.md) and [tooling](../philosophies/tooling.philosophy.md) sources and effective selections | Design a targeted public listing with preserved authored content | Catch an internal link introduced by composition. Check rendered targets and unchanged disabled rules |
| Security, `src/git-guard` | Bound [security](../philosophies/security-and-privacy.philosophy.md), local guard decisions and the product restriction below | Identify who controls a diagnostic destination and what may leave the repository | Reject automatic publisher upload even after a failed command. Check refusal, redaction and absence of outbound effects |
| Verification and recovery, `src/migration` | Bound [verification](../philosophies/verification.philosophy.md) and local [persistence](../philosophies/data-and-persistence.philosophy.md) | Specify preimages, interruption points and idempotent recovery | Detect rollback over an intervening edit. Require separate successful restoration and drift refusal |
| Distribution, `src/distribution` | Local [delivery](../philosophies/delivery-and-infrastructure.philosophy.md), [distribution contracts](../product/contracts/distribution/index.md) and asset catalog | Map the same source to npm and skill delivery with explicit exclusions | Catch a local policy leaking into an export or a reference to an npm-only guide. Inspect clean offline contents |
| Text accessibility, `src/help` | Local [interfaces and accessibility](../philosophies/interfaces-and-accessibility.philosophy.md) plus repository CLI guidance | Design a keyboard-only answer and cancellation flow with plain-text errors and machine output | Detect color-only state and a false success after cancellation. Exercise non-color, noninteractive and assistive reading paths |

### Stavel-specific privacy boundary

The 31 December instruction prohibits Stavel collecting or transmitting publisher-directed usage
analytics, session replay, behavioral telemetry or automatic diagnostic uploads. Plan to state this
in the local profile and reference it when reviewing CLI, skill, distribution and failure handling.
Preserve local operational evidence, user-controlled diagnostics, recovery journals and explicitly
authorized external actions. These permissions do not exempt analytics. Do not impose this product
rule on unrelated adopters or change portable observability guidance.

Review entry points, dependency defaults, background handlers and persisted payloads. In disposable
offline fixtures observe file writes and attempted connections on success, refusal, crash and resume.
Fail on collection even if network access is blocked. Use a local fake endpoint for a scoped external
operation and verify its payload and destination, then deny authorization and require no send.
Check local diagnostics and rollback still work. Compare exported policy and adopter defaults for leaks.

## Qualification and limits

After authorization, make the live profile the local route from change subjects to these sources,
using existing AGENTS entry points. Avoid duplicating the principles. First exercise direct retrieval.
Where accurate, compare existing scoped `philosophies.concepts.surfaces` in an isolated preview
or active owner declarations with real evidence. Examples include `capability` for ownership,
`documentation`, `tooling`, `security` and `verification`. Check siblings for accidental expansion.
Proposed surfaces require current external intent authority under the
[CLI contract](../../public/framework-cli.contract.md). Never fabricate that authority.
The catalog has collaboration and distribution triggers without local bindings here. Verify a
reviewed source before proposing either binding. Do not change the baseline, gates or omissions.

Architecture has no direct surface trigger. Accessibility's built-in trigger is browser UI.
Do not declare a service API or browser to obtain guidance for unrelated work. If automatic delivery
is required after local routing trials, hand the CLI owner the paired empty-scope reproduction.
Evaluate a narrow supported way to select architecture and terminal accessibility independently
and to signal absent scoped coverage. Require no unrelated backend or browser obligations, no
implicit parent expansion and explicit trigger provenance. Direct local reading remains available.

For each row run separate fresh DESIGN and REVIEW sessions on the same stable candidate. Give the
agent the scenario without the expected source list. Supply an intentionally flawed sample and a
corrected control to the reviewer. Record host, loaded version evidence, scope, revision, command,
digest, governing and subject routes, cited passages, resulting decision and independent verdict
in the verification handoff. Run `context --stage STAGE --json` and `check --context --stage STAGE`
on that candidate. Report readiness and blockers separately. Restart on candidate drift.

Pass a row only when the designer applies the relevant constraint to the actual mechanism and
the reviewer identifies the seeded fault, requests discriminating evidence and accepts the
corrected control on its merits. Challenge needless extra ceremony as well as missing rigor.
An installed file, a green gate or reciting a title alone proves none of this. Mark unavailable
host trials unverified. Revert only the reviewed routing edits on matching postimages and repeat
the same probes to verify restoration. Keep unresolved automation gaps with the product owner.
