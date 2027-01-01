# Finding and reading engineering guidance by subject

<!-- mdcomposer:meta
title: "Finding and reading engineering guidance by subject"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

The CLI philosophy owner proposes a read-only addition to
[concept resolution](concept-resolution.design.md). The skill owner would expose the same distinction
in its retrieval instructions. The 31 December first-party execution request authorizes qualification
and this handoff only. Preserve the [existing selection contract](../../../../../public/framework-cli.contract.md)
and all current bindings. No private pack is needed.

## Reproduction on 0.5.0

Use the [eight paired challenges](../../../../dev/first-party-guidance.test-plan.md) on the first-party
branch based on `8829d54`. Windows Node 20.19.6 ran the installed Codex skill CLI with SHA-256
`dbafa3aeba63919c06f6c3c890fdadf6104ddf60767ab6bcd0b08da9d848dc95`. The unchanged
`.stavel-config/philosophies.config.json` digest was
`943e54847654bc5bb68b5e20c76cb769457e0deb0ebf104c59cdde1e4d35f191`.
Repeat with STAGE set to design and review. Use an actual inputsDigest from that precise selection.

~~~text
stavel philosophies list --stage STAGE --json
stavel philosophies resolve --stage STAGE --json
stavel philosophies resolve --stage STAGE --scope src/cli --json
stavel philosophies resolve --stage STAGE --concept architecture --json
stavel philosophies resolve --stage STAGE --text architecture --at DIGEST --json
~~~

| Question | Observed answer |
| --- | --- |
| What concepts exist? | List returned 23 definitions. Catalog membership says nothing about an installed or verified answer |
| Which sources are configured? | List returned the repository governing binding and eight subject bindings. No omissions. Installed library files and bound local sources differ |
| Which are enabled here? | In the installed npm API, `resolvePhilosophies({root, scope, stage:'design', list:true, enabled:true})` returned CLI and testing plus the governing binding at repository scope. At src/cli only the governing binding remained. CLI list refused `--enabled` as unknown. Compare obligations with bindings and verified subjects in the existing JSON instead |
| Which apply automatically? | Both stages observed the root package bin, required CLI and testing, and verified both. All sixteen narrower reads returned effective governing guidance, no surface and no subjects. All eighteen philosophy gates reported satisfied in warn mode |
| Does asking by name add a subject? | Filtering the repository result by architecture or accessibility left CLI and testing obligations intact and displayed zero subjects in each stage |
| Can the reader obtain authoritative text? | CLI and testing text matched the entire local files. Architecture and accessibility text both refused as inapplicable. A DESIGN digest reused for REVIEW refused as stale |
| Did an agent use it? | These probes test selection and bytes only. The agent must explain a concrete constraint and change or reject a mechanism on its merits. Assess independent trials separately |

## Controlled attribution

Copy the 1,265 tracked regular files to an independent temporary directory outside the checkout.
Use the same launcher and `--target` on the copy. Change only the copy's
`philosophies.concepts` for each experiment. Repeat every row for both stages. The table reports
matching outcomes across stages. Restore the original topic between control groups.

First set only `surfaces` to `{"src/cli":["cli"]}`. The two subjects verified, both texts matched
their bound files and all seven other paths remained empty in each stage. This isolates the missing
scope evidence from a resolver failure. The root bin lies outside the narrower observation.
For the other seven paths replace that map with the corresponding surface names below.

| Challenge and scope | Configured surface and result | Cause and smallest useful route |
| --- | --- | --- |
| CLI · src/cli | cli selected CLI and testing | Missing scoped evidence. The accurate local mapping works without expanding siblings |
| Architecture and ownership · src/artifact | capability selected ownership alone | Both bound. Architecture has no direct built-in surface. Read the architecture binding for design work or use the scoped extension below |
| Agent interaction · src/guided | collaboration was unavailable | Missing evidence and binding. Verify the local AI collaboration source and route through workflow requirements |
| Documentation and tooling · docs/internal | documentation and tooling verified both | Missing signals. Select tooling for actual tooling work. Do not permanently label every document as tooling |
| Security · src/git-guard | security verified | Missing signal. Guard changes merit the subject. Also check local disclosure rules for diagnostics |
| Recovery · src/migration | The verification and persistence signals yielded verified guidance for verification and testing. data.persistence was unavailable | Missing signals and persistence binding. Consult local data and persistence guidance for journal recovery |
| Distribution · src/distribution | distribution was unavailable | Missing evidence and binding. Consult delivery and infrastructure plus the distribution contract |
| Terminal accessibility · src/help | cli selected CLI and testing only | Accessibility lacks a binding and its built-in trigger is browser UI. Excluding browser work is correct. Excluding terminal accessibility is unsafe |

With the latter map, separately add local subject bindings at the corresponding paths for
`collaboration`, `distribution`, `data.persistence` and `accessibility`. Use relation bind and the
existing ai-collaboration, delivery-and-infrastructure, data-and-persistence and
interfaces-and-accessibility philosophy files respectively. The first three now verified and their
retrieved text matched the files. Accessibility remained absent and text still refused in both stages.
A binding supplies a possible answer. It does not trigger the question.

### Existing extension control

In a separate copy of the original policy, configure only these two scoped surfaces. Define two
version 1 extensions with owner repository-maintainer, the indicated `when.surface` and `requires`.
Give each extension a repository-scoped local subject binding to the listed source. Add the local
accessibility binding above at repository scope. Keep the existing architecture and ownership bindings.

| Scope and surface | Extension and question | Requires | Extension source under docs/internal/philosophies |
| --- | --- | --- | --- |
| src/artifact · role-boundary | custom.stavel.boundary · Which role provider owns this boundary? | architecture, ownership | capability-ownership.philosophy.md |
| src/help · terminal | custom.stavel.console · Which text constraints apply to this terminal? | cli, accessibility | cli-tools.philosophy.md |

In both stages the first returned the extension, architecture and ownership. The second returned
the extension, accessibility, CLI and testing. All verified. Architecture and accessibility text
matched their authoritative files. No backend or frontend obligation appeared. The unselected
src/guided control stayed empty. No live binding, activation evidence or enforcement change was made.
This is a real option for recurring scoped concepts. Maintaining new catalog questions merely to
read an existing subject once adds unnecessary work.

## Proposed developer experience

The current implementation satisfies deterministic selection and display filtering. It falls short
for a user asking a specific engineering question without altering applicability. The installed
skill directs agents to resolve philosophies and inspect governing intent. It does not explain how
to distinguish an empty scoped scan from a deliberate exclusion or obtain an untriggered subject.
For now compare scope and repository results, inspect the applicable local binding and read its
exact source and decision directly when necessary. Record that manual route separately. A private
or stale source remains unverified. Do not manufacture an intent grant or substitute an unrelated
pack.

- `src/philosophies/engineering-intent.service.ts` owns scoped observations and configured signals.
  Explain the bounds of an empty scan and point to the repository result without inheriting sibling
  obligations. Show actual configured, declared, observed or proposed origins and explicit omissions.
- `src/philosophies/concept-policy.service.ts` owns the catalog. Add a terminal surface only with
  direct CLI and accessibility coverage and a compatibility test for existing CLI-only profiles.
  Keep a backend and a browser optional. Do not infer architectural change from every source file.
- `src/philosophies/concept-resolution.service.ts` computes closure before display filtering.
  Preserve that ordering, `--concept` and the verified-applicable text check. Offer a distinct
  explicit read of a bound concept, labeled advisory unless already required. Use the same source
  verification and governing chain. Keep advisory results separate from obligations, alignment,
  coverage and gates. Report an absent binding, omission, ambiguity or stale revision precisely.
  Never treat portable availability alone as local authority.
- `src/cli/philosophies.cli.ts` and the public API should expose consistent available, configured
  and applicable views. Show a short next action when a filter matches nothing. Bind a requested
  passage to its subject, stage, scope, current sources and cursor. Carry governing constraints and
  unresolved obligations through every view. Update help, the CLI contract and exported skill
  instructions together. A query writes no policy and grants no approval.

## Acceptance and release decision

Repeat the matrix on the source, installed npm CLI and portable skill. Compare the unchanged outputs
of old commands, including an unconfigured repository, then verify the new view and explicit reads.
Require architecture text on the bound original repository without a fabricated backend. For an
unbound terminal subject require an actionable gap, then verified text after a real scoped binding.
Refuse stale, omitted, conflicting, inaccessible and out-of-scope answers. Verify no private path
disclosure, sibling expansion, weakened gate, network access or writes. Repeat with a newly observed
surface and a changed source between list and text. Have fresh agents complete the paired challenges
without an answer key. A correct decision and a discriminating review are separate acceptance tests.

Prioritize explicit retrieval, scope explanations and skill instructions together before promising
automatic engineering guidance across repositories. Existing manual reading and targeted surface
configuration support bounded use today. Do not block unrelated configuration repairs or require
every adopter to introduce extensions.
