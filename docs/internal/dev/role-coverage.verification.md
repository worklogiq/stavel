# First-party document coverage trial

<!-- mdcomposer:meta
title: "First-party document coverage trial"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Method and boundary

Use the [21-claim plan](first-party-roles.execution-plan.md) and the published 0.5.0 distribution.
On Windows with Node 20.19.6, copy the 1,265 tracked paths from the adoption checkout based on
`8829d54` plus the three new owner documents below into a separate empty Git root.
Copy working bytes including concurrent documentation edits. This fixture represents the role
sources and configuration, not an exact release inventory. Inspect reported 1,205 visible files.

In the disposable taxonomy topic only, add one inline declaration per existing CLI, skill and
guided-workflows owner. Copy each id and parent, specify schemaVersion 1, maturity proposal
and the roles below as repository-relative ref objects. For skill product add owner `product`.
Do not set activation, surfaces, reviewer configuration or a second feature. No trial maturity
is asserted for the live owners. Run `stavel inspect --target PATH` and
`stavel context --stage design --json --target PATH` using the installed npm launcher.
Cross-check the installed API `resolveArtifactObligations` with that root, the installed
package as sourceRoot and surfaces set to the observed CLI. The API gave the same findings as
the CLI for every row. No live declarations or grants were written.

Inspection found no locator gaps in the three proposal owners. DESIGN context returned a warning
with complete inspection and 33 findings. **Every row** still required current substantive and
negative-case review. Quality remained unverifiable. The location column gives the CLI result.
The state column gives source metadata, with active and draft both producing unresolved acceptance
findings. All non-full section ratios also produced uncovered-section findings. Ratios count exact
non-placeholder section matches from the API, not semantic adequacy. Independent local review
is separate from protected substantiation. These trial locators remain unbound in the live repository.

## Independent locator controls

The integration owner repeated the published CLI inspection on a separate working copy.
Before declarations, each owner showed four unbound core roles and no observations for the
other three. With the trial locators below, all 21 observations matched the location column.
For a negative control replace the fragment of every reference with a nonexistent heading,
using a direct reference for the inherited product case. All 21 then returned missing section.
This tests the locator in each row. The separate missing-provider case tests inheritance.

Repeat DESIGN context with and without the valid fixture declarations for `src/cli`,
`src/guided` and `docs/internal/product/capabilities/skill`. Each selection returned partial
coverage, all three owners, twelve role diagnostics and 25 total warning-stage findings on both
sides. A scoped count cannot establish delivery or review. The independent reviewer inspected
the actual source in each row. These findings do not certify every proposed end-user exercise.
Live keyboard flows, hosted invocation, screen readers and complete command-to-service coverage
remain open. See the [agent trials](first-party-adoption.verification.md#separate-session-replication)
for separate decision and counterexample evidence.

## Results

Paths below are relative to the corresponding owner directory unless a linked source is given.
The [terminal plan](../product/capabilities/cli/terminal.accessibility-plan.md),
[host design](../product/capabilities/skill/host-delivery.design.md) and
[guided interaction plan](../product/capabilities/skill/guided-workflows/text-interaction.accessibility-plan.md)
provide new draft material. Existing acceptance and historical records remain unchanged.

| Owner | Role | Trial reference | Substance and limitation | Location | State | Sections | Independent review |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CLI | product | cli.overview.md | Users and deterministic scope clear. Command evolution needs periodic review | present | active | 0/4 | Scope adequate. Treat command list as illustrative |
| CLI | requirements | [CLI contract](../../public/framework-cli.contract.md) | Guided exits, refusal and mutation boundaries. Feature details remain distributed | present | accepted | 0/4 | Explicit exit rules. Named init with answers can apply by default |
| CLI | design | cli.design.md | Adapter and service split. No current completeness claim for service list | present | draft | 0/5 | Adapter boundary clear. Service map is incomplete, 16 rows against 270 service paths |
| CLI | test-plan | service-verification.test-plan.md | Service cases and acceptance obligations. Historical inventories are snapshots | present | draft | 0/4 | Useful stale and recovery cases. Dated counts cannot establish current coverage |
| CLI | documentation | [Configuration guide](../../public/configuration.guide.md) | Policy discovery covered. Incomplete for the full release and package journey | present | active | 0/4 | Provenance clear. Requires installation and release guides |
| CLI | help | [Troubleshooting](../../public/troubleshooting.guide.md) | Preview and error recovery. Also consult actual command help | present | active | 0/4 | Scope recovery useful. Preview support varies by command |
| CLI | accessibility | terminal.accessibility-plan.md | Cancellation, redirection, nonvisual checks. Speech and keyboard trials outstanding | present | draft | 4/4 | Draft addresses keyboard and cancellation. Speech and focus untested |
| Skill | product | [Product overview](../product/product.overview.md) | Explains agent purpose and shared ownership. Inherits the product owner | inherited | active | 0/4 | Ownership agrees with skill index. Inheritance tested only in fixture |
| Skill | requirements | [Framework requirements](../product/contracts/framework/framework.requirements.md) | CF-07–09 and managed setup. Invocation remains host-dependent | present | accepted | 0/4 | CF-07–09 cover portability. Host selection needs proof |
| Skill | design | host-delivery.design.md | Connects catalog, managed refresh, recovery and local policy. Host selection needs evidence | present | draft | 5/5 | Catalog and recovery align. Reload cannot identify the selected copy |
| Skill | test-plan | [Qualification matrix](../product/contracts/framework/foundation-qualification.test-plan.md) | Includes API and host trials. F35 distinguishes actual invocation | present | draft | 0/4 | F35 distinguishes installation from actual loading. Needs run evidence |
| Skill | documentation | [Installation guide](../../public/skill-installation.guide.md) | Managed installation, conflict handling and recovery. Check distribution membership separately | present | accepted | 0/4 | Managed operations clear. Check delivery separately |
| Skill | help | [Invocation](../../public/skill-installation.guide.md#invoke-the-installed-skill) | Both host forms. Runtime prerequisites require the surrounding guide | present | accepted | 0/4 | Forms correct. Duplicate copies defeat attribution |
| Skill | accessibility | [Host accessibility](../product/capabilities/skill/host-delivery.design.md#host-accessibility) | Text selection and stale-host recovery. Live controls unverified | present | draft | 4/4 | Host-specific checks useful. Live controls and speech unverified |
| Guided workflows | product | [Purpose](../product/capabilities/skill/guided-workflows/guided-workflows.requirements.md#authority-and-purpose) | Users and adaptation intent. Consult feature index for ownership | present | accepted | 0/4 | Audience clear. Index supplies feature boundaries |
| Guided workflows | requirements | guided-workflows.requirements.md | GW-10 and GW-14 cover readiness and scope. Reconcile later amendments | present | accepted | 0/4 | GW-10, GW-14 and GW-17 address readiness, scope and interruption. Read amendments |
| Guided workflows | design | guided-workflows.design.md | Shared engine and session responsibilities. Retired story behavior remains historical | present | accepted | 0/5 | Session model useful. Ignore superseded PLAN story question and seeded templates |
| Guided workflows | test-plan | guided-workflows.test-plan.md | Acceptance coverage heading matches. Failure, empirical claims and command headings unmatched | present | draft | 1/4 | Stale amendment cases useful. Scenarios alone cannot prove behavior |
| Guided workflows | documentation | [Workflows](../../public/workflows.guide.md) | npm setup to workflow selection. Offline route instead uses shipped prompts | present | active | 0/4 | Setup clear. Offline use needs the prompt route |
| Guided workflows | help | [Mode index](../process/prompts/index.md) | Mode selection covered. Recovery delegated to individual prompts | present | accepted | 0/4 | Mode boundaries clear. Linked prompts supply recovery |
| Guided workflows | accessibility | text-interaction.accessibility-plan.md | Correction, interruption and fallback tests. Native and assistive trials outstanding | present | draft | 4/4 | Useful correction and interruption controls. Native UI and speech untested |

## Counterexamples and disposition

Across 87 section obligations, 18 matched. Do not rename accepted sections or promote drafts to
inflate coverage. In the installed API, replacing CLI help with a nonexistent fragment produced
missing section. A TODO-only section stayed present but reported placeholder. Repeating the same
heading refused as ambiguous. A raw skill host file was outside permitted roots. Skill as sibling
provider refused. Product as help provider without its own help binding reported missing upstream
authority despite inherited location. Changing the CLI terminal source changed the CLI help subject
even when its own source was unchanged. Recheck all roles of a changed owner.

Before any live change, require actual maturity direction, a supported preserving writer and
separate authorization. Reassess in the actual scope, including missing sections, acceptance and
[review policy](../product/capabilities/cli/inspection/coverage-authority.design.md).
No outcome here licenses a waiver or changes enforcement.
