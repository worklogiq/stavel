# Qualify the Stavel configuration and profile cutover

<!-- mdcomposer:meta
title: "Qualify the Stavel configuration and profile cutover"
kind: story
state: draft
audience: internal
owner: "Stavel maintainers"
updated: 2026-12-09
externalIssues: [{"provider":"github","id":"11","url":"https://github.com/worklogiq/stavel/issues/11","relationship":"tracks"}]
-->

## Outcome and scope

Preserve work discovery and consumer policy while qualifying a reusable configuration contract, its hosted profile workflow, and the actual package and skill users run. This story accompanies the existing [philosophy-pack initiative](../../../../ideas/idea-repository-hosted-shareable-philosophy-packs-962691e1a359.recon.md). Its capability work record owns the status and next action.

## Canonical requirements and design

The [configuration contract](../../../contracts/configuration/repository-configuration.design.md) covers the neutral defaults, canonical lint settings, and hosted-profile precedence. The [philosophy execution plan](../../cli/philosophies/philosophy-packs.execution-plan.md) owns the active source, packed, installed, and consumer qualification. The [linting design](../../cli/checking/linting.design.md) governs naming, metadata, documentation impact, and ratchet behavior. The separate [adapter enforcement story](../../cli/deferred-api-adapter-enforcement.story.md) owns deferred call-target qualification.

The audit read four consumer configurations successfully with the successor workspace build while older user or project-local skill binaries refused some of the same inputs. The observed refusal classes include an expected baseline, unsupported philosophy topic fields, and unsupported philosophy-policy fields. Git-tracked work must remain discoverable through the executable selected by the host.

On mdcomposer's configuration-only profile, Stavel 0.4.0 discovers work and runs configured lint, but its full structural check refuses `docs/process/development-constitution.policy.md` with “document kind needs an explicit mapping.” This reproduces from both the working checkout and the isolated work-only configuration. The checking service resolves framework entrypoints before deciding whether the framework check applies, so the lean profile is being asked to map a framework policy artifact.

## Acceptance

| Outcome | Observable acceptance | Verification |
| --- | --- | --- |
| Configuration remains coherent | Applicable commands resolve the same modular settings, ownership, explicit rule selections, and pinned policy. Consumer-specific naming roles and taxonomy stay in their owning profile. | Cover neutral and existing adopters, selected hosted profiles, scoped overrides, effective rule reporting, and safe refusal cases. |
| Adoption retains local policy | Discovery, branch protection, reduced questioning, ratchet adoption, metadata exemptions, and documentation impact preserve accepted repository behavior. Documentation impact can be assessed without mandatory Changesets. | Exercise actual guided adoption and read-only commands, including separate naming and artifact semantics and one repo with no Changesets. |
| Technology rule boundaries remain accurate | Localization, API error codes, frontend failure surfaces, raw transport and API client checks apply at their configured scopes. | Reuse the configured rule fixtures and existing adapter follow-up for definition-versus-execution work. |
| Installed tools discover work | A qualified packed CLI and relocated skill equivalents resolve configuration and report the expected work through both `status` and `work list`. Older incompatible installs give actionable guidance. | Run a source, packed, user-level, and project-local matrix against legacy JSON and Markdown backends, including lightweight configuration-only repositories. Record actual executable provenance and check existing work identity and lifecycle. |
| Structural checks respect participation | A configuration-only repository can run its selected checks without mapping framework-only documentation kinds. Full-framework profiles retain their entrypoint checks. | Reproduce the mdcomposer failure on a narrow fixture, verify the applicability decision precedes framework entrypoint resolution, and rerun `check`, `lint`, `status`, and `work list` against the qualified artifact. |

## Dependencies, status and next action

The generic configuration and profile contracts are upstream. Private profile source ownership and consumer cutovers remain with the applicable repositories. Package and portable skill qualification uses the frozen successor inputs. Continue the active execution plan by testing actual installed binaries and authoritative owner routing, then record the package and consumer identities. No additional implementation initiative or publication is implied by the story.

## Delivered local qualification

The final 0.4.0 artifact, installed user/project executables and all six repository work backends pass the execution owner's source/packed/installed matrix. The narrow configuration-only check now decides participation before framework-only entrypoint resolution. The execution owner records the exact artifact, whole tests, consumer native gates, preserved policy and explicit remaining consumer-verification/release boundaries. Native initiative state owns completion; package publication remains separately authorized.
