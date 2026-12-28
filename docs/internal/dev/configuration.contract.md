# Configuration and asset contracts

<!-- mdcomposer:meta
title: "Configuration and asset contracts"
kind: "contract"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-09"
acceptance: "user:2026-12-09:philosophy-driven-governance-and-ecosystem-cutover"
-->

The versioned default profile records documentation roots, naming shape and identifier case, kebab-case document types, metadata, lifecycle states, archive rules, source conventions and selected rule modules. Documentation and source naming are separate. Mixed identifier cases use any plus an explicit generated-identifier case.

The decision catalog contains thirteen applicable question groups and stable question IDs. Each question declares prompt, type, meaningful options/default, required status and applicability. The agent supplies evidence and actual user alignment; the CLI validates complete decisions and plan preconditions.

## Answer and alignment format

Inspection and questions print JSON without writing target files. The agent gathers applicable answers through the host's Q&A tool or grouped questions in conversation, then supplies a complete record. Choosing presented defaults requires an actual user instruction; a boolean alone does not establish human acceptance.

```json
{
  "answers": {
    "project.name": "Transform Demo",
    "project.intent": "Normalize values and apply weights as distinct required stages.",
    "project.owner": "Demo Maintainer",
    "workflow.mode": "adopt",
    "documentation.naming.style": "typed",
    "documentation.naming.identifierCase": "camel",
    "source.languages": ["python"],
    "source.naming.identifierCase": "snake"
  },
  "useDefaults": true,
  "alignment": {
    "confirmed": true,
    "instruction": "Reference to the actual user instruction accepting this configuration."
  },
  "ownership": {
    "requirements": "docs/transform.requirements.md"
  },
  "history": [
    {
      "topic": "Required mechanism",
      "observation": "Normalization and weighting are separate required stages.",
      "sources": ["docs/transform.requirements.md"],
      "status": "accepted policy identified by the user"
    }
  ]
}
```

Use `ownership` for role-to-existing-document links in adoption. Migration-only `mappings` maps existing filenames to destination filenames; it is not an ownership map. `lifecycleMappings` maps legacy lifecycle labels to reviewed states, and `acceptanceRecords` maps affected document paths to actual acceptance evidence. Never fill approval evidence from a label alone. `configuration` supplies explicit scoped configuration overrides when a project needs more detail than the general questions.

Generated local context and newly synthesized document metadata use the resolved project owner. Existing declared owners remain intact. When migration renames an owning document, generated profile links follow its destination while retaining the canonical role.

`source.languages` is a list of language identifiers; `source.naming.identifierCase` affects source policy independently of documentation naming. Existing-language decisions do not rename application source files or install a language toolchain. The questions command identifies additional applicable required answers; the example shows the record shape rather than an exhaustive answer list for every repository.

### Guided taxonomy customization

The documentation.taxonomy choice supports default, augmented and mapped. Select augmented to start with the inherited taxonomy and supply documentation.taxonomy.customization as a JSON object, for example:

```json
{
  "answers": {
    "documentation.taxonomy": "augmented",
    "documentation.taxonomy.customization": {
      "kinds": ["research-note"],
      "ownershipRoots": { "research": "docs/internal/research" }
    }
  }
}
```

This fragment belongs inside a complete answers document with the required project choices and alignment. Customization list fields (roots, kinds, states, audiences, exceptions and templateRoots) add distinct members to inherited lists. Other documentation objects merge using the existing configuration rules. Explicit configuration.documentation overrides apply afterward; their arrays replace lists, so use them deliberately when replacing rather than extending a taxonomy. Unknown customization fields, invalid lists and unsafe roots refuse before writing.

The questions result includes a taxonomy recap with the complete effective documentation settings. The guided terminal alignment recap includes the selected effective configuration. Choice options advertise conditional follow-ups before they are selected: mapped needs roots and ownership; mapped-legacy lifecycle needs states and lifecycleMappings; augmented needs the customization object. Rerun questions with --answers FILE to resolve those follow-ups before planning. Its observations link this contract and the answers / useDefaults / alignment format.

Taxonomy settings govern naming, routing and checks. A new kind does not automatically invent a template or create documents. Use the existing workflow.definitions and workflow.amendments contracts for custom artifact/template definitions, including required concerns; configure their repository-relative templates explicitly. Adoption persists the effective taxonomy as repository overrides and records the selected customization with its decision provenance. Repeat setup deduplicates additions. Configuration changes do not move existing documents; select an explicit migration for moves.

When workflow.review contains free-text policy, questions requires an explicit configuration.workflow.commits choice even with useDefaults. Stavel cannot determine a commit format reliably from prose. The alignment recap shows the prose and structured choice together. Conflicting values supplied both as configuration and as an answer with the same configuration.* ID stay unresolved until reconciled.

## Context and exchange policy

`workflow.context` accepts schemaVersion 1, use (engineering or checks-only), mode (off, warn or enforce) and optional legacyStages. Without an explicit mode, configured engineering use warns and checks-only or absent configuration defaults off. Enforced concept policy remains binding. Use explore, experiment, design, plan, execute, review or close. A legacy alias like `team-v2:3:shape` needs a unique source, version, phase, label and stage plus a decision with Markdown ref and sha256 identifying that mapping. Never infer a stage from a phase number alone.

`workflow.issueTracking.destinations` maps names to provider, instance, project and optional symbolic bindings keyed by operation (issue.list, issue.read, issue.create, issue.verify). Select allowed names in each idea, task or defect policy's destinations array. Keep any retained provider and project consistent. A binding cannot supply executable paths, credentials or approval. Check `config explain` for resolved issueRoutes and use the [issue guide](issue-tracking.guide.md) before importing.

## Test placement

The default profile's testing section records placement=follow-repository and fallback=language-convention. The optional verification.testPlacement question offers repository-following, profile-default, language-convention, colocated, separate or custom policies; profile-default retains configured settings. Custom placement requires verification.testLayout roots/patterns. Explicit configuration.testing can also carry scoped layouts. The [placement guide](test-placement.guide.md) owns validation, examples, evidence/alignment and migration boundaries.

Current inspection reports heuristic layout evidence; current aligned planning/init validates and persists the policy without generating or moving test code. Bare guided init is implemented: it gathers unresolved decisions and recognizes validated healthy installed/manual setup before restarting onboarding. Language/toolchain recommendations need applicable primary evidence and real alignment; absent consensus is a question, not a fabricated default. Automated placement enforcement remains separate future work. Existing answer records remain valid without the optional question.

## Historical story settings

New profiles omit `workflow.stories`. Preserve previous settings and template paths as historical configuration. Read `ask`, `ask-when-relevant` and `never` without prompting. An explicit `always` remains an unsatisfied expectation and blocks new packet planning until the owner approves a policy amendment. See the [story compatibility guide](story-workflow.guide.md) for existing documents and interrupted operations.

## Local tracker references

The optional workflow.associations object accepts enabled (boolean) and
legacyFields (an array of distinct custom metadata keys). For example,
`{"enabled":true,"legacyFields":["vendorTickets"]}` adds vendorTickets to
the externalIssues scan. Keep these names separate from lifecycle and approval
fields. Select issue destinations through workflow.issueTracking. This
offline reader does not select a provider tool or authorize disclosure.
See [offline associations](issue-tracking.guide.md#offline-associations).

## Scoped source conventions

Optional `source.scopes` answers record different conventions for repository-relative source roots. The resolved profile stores the same map at `configuration.source.scopes`; the longest matching root overrides the general source defaults. Each scope may declare `language`, `naming` (`shape`, `identifierCase`, `allowedNames`), `roles` and `rules`. Language-required filenames remain explicit exceptions. These decisions configure policy; they do not rename existing source or add an unimplemented language checker.

```json
{
  "answers": {
    "source.scopes": {
      "apps/web": {
        "language": "typescript",
        "naming": { "shape": "typed", "identifierCase": "kebab", "allowedNames": ["App.tsx"] }
      },
      "services/importer": {
        "language": "python",
        "naming": { "identifierCase": "snake", "allowedNames": ["__init__.py"] }
      }
    }
  }
}
```

When supplying explicit configuration rather than question answers, put this root map under `configuration.source.scopes`. Include all scoped choices in the same user alignment record before generating target files.

The portable asset catalog requires product: stavel. Schema 2 declares stable source identity plus explicit skill/repository/runtime destinations, ownership, core/on-demand selection and inclusion purpose; schema 1 retains its legacy interpretation. One classifier serves complete export, adoption, template resolution and restoration. Entrypoints identify index, constitution, generated profile and agent template. Filled publisher profiles, requirements/design, implementation history, local decisions and credentials are excluded from skill membership. Catalog identity and membership, not directory copying, establish export scope; a source-root override cannot import a predecessor catalog as Stavel.

Generated installation manifests and plans require product: stavel. Journals validate their embedded Stavel plan. Existing schema numbers are independent from package version 0.1.0. Generic migration uses explicit reviewed mappings and preserves hashes, operations and actual state; there is no built-in predecessor import map or compatibility alias. Acceptance remains tied to the real user instruction or accepted owner record.

Optional Java, Python, frontend and backend examples describe decisions to make. They do not enable unimplemented language checks. The [contribution guide](contribution-profiles.guide.md) defines the extension contract. Generic Markdown mechanics remain separate from project policy, and executable dependencies used after export must be included in the self-contained runtime.

Optional decisions may be omitted for backward compatibility; explicitly supplied invalid values remain unresolved and block generation rather than silently falling back. Repository-owned template catalog assets are mutable target sources, while inspected hashes still protect stale plans.

## Committed configuration home

New default-profile adoptions set documentation.ownershipRoots.ideas to docs/internal/ideas. The selected native backend owns lifecycle authority: legacy capability status remains supported; Markdown-native captures own identity and transfer delivery authority to a linked plan. Framework-home mappings relocate the shared home with other internal ownership roots. An explicit workflow.ideas.directory takes precedence and retains owner-relative meaning. A selected baseline without a shared root retains owner-local placement. Existing captures/retry identities keep their recorded paths; configuration changes do not relocate them.

New default@2 selects documentation.delivery lean, nine core customizable templates, and the audited document naming registry. documentation.selectedTemplates selects additional offline template source paths/asset IDs. workflow.work.backend markdown and participation on-demand avoid empty registry/status scaffolding; work roots bound discovery. Explicit legacy-json and older pinned baselines retain accepted behavior. workflow.packets.referenceMode versioned selects plan-owned graph and versioned evidence; absent/legacy selection retains whole-file packet semantics. Baseline, catalog, manifest, packet and checked-effect schemas are independently versioned. New unsupported guarantees must make older tools refuse rather than silently ignore them.

Use .stavel-config/stavel.config.json (schemaVersion 1) with baseline {id,version,path,sha256} and topic-name/path references. Commit the selected baseline.profile.json snapshot. Optional schemaVersion-1 topics own documentation (taxonomy), source/rules/testing (tooling), workflow and accepted decision records. Only actual overrides need topic entries; referenced existing topics/paths are preserved. Repository owner nodes carry stable id, role, parent, path and optional canonical artifact paths. Templates remain editable files.

The resolver composes the pinned baseline, repository choices, explicit source/capability scope and task amendments, reporting field provenance and all file/absence preconditions. Defined objects merge, arrays replace; stable artifact/section/question/check amendments use explicit add/omit/replace with IDs, source and reason. Conflicts or removed/required targets refuse. Current user instructions still control scope; ephemeral task amendments do not become standing policy without that instruction.

Root stavel.config.json remains supported. Two active homes conflict. Select an aligned migrate plan with --configuration-home directory to convert root policy without losing custom settings/history. Unsupported fields require an explicit mapping. Baseline upgrades are explicit migrations, not an effect of installing a new package. Configuration, package, profile, session, work and packet schema versions have independent meanings.

Use config explain for the effective profile/provenance. General help reads distribution defaults; contextual help reads selected repository policy. Export uses only the explicit portable catalog, never the publisher's filled policy or work records. CLI flags describing target/output are separate from persisted methodology decisions.

The optional `philosophies` topic stores `{schemaVersion: 1, philosophies: {packs: [{id, source: {repository, ref}, selections: [{id, target, templatePath?}]}]}}`. Profiles use the inner `philosophies` object. Selected targets and optional template paths are relative Markdown paths; arrays replace under the existing merge contract. Unknown fields, invalid IDs and colliding targets refuse. The topic preserves selected baseline and custom topic paths. It expresses desired policy only: accepted versions/revisions/hashes and cache/envelope identities remain in the philosophy lock; personal checkout paths and runtime journals do not belong in standing policy. Merely selecting this topic neither acquires nor accepts a pack. See [the pack guide](philosophy-packs.guide.md) for the separately checked operation and reconciliation boundaries.

For a pinned-directory baseline upgrade, select migrate plan with --upgrade-baseline and complete aligned answers. The planner verifies the old pin, previews old/new defaults, reapplies explicit topic choices and refuses stale inputs. Legacy root configuration first needs an explicit directory migration, because it has no separable prior baseline. Installing a new package alone leaves the pin unchanged.

## Unified configuration in 0.4.0

New adoption selects default@4, adding the five specialist kinds to default@3. Earlier pins remain valid. It retains the philosophy-driven PLAN/EXECUTE workflow, on-demand Markdown work, conventional commits, discovered default-branch guards, metadata, lifecycle, audience, archive, encoding and documentation-impact assessment. Document naming is plain; typed names and source style/length/width/technology rules are optional. All 17 registry rules have explicit baseline selections. A new runtime rule is disabled where an existing pin has no selection. Profile composition precedes repository topics; accepted locks bind immutable profile manifests independently of document update identity. See the [profile contract](philosophy-packs.guide.md).

Baseline is optional only for neutral configuration-only usage through the same schema/resolver. Referenced topics still require schemaVersion:1 and their owning fields. No baseline means no implicit governance checks or framework scaffold. A present baseline always requires valid id/version/path/sha256 and an intact snapshot. Custom topic paths remain relative to the entrypoint directory.

`source`, `rules`, `ignore`, `testing` and `tooling.lint` belong to the tooling topic. Root independent lint discovery and its schema/API (`LintSettings`, `LINT_CONFIGURATION_FILE`) are retired. The resolver refuses a remaining stavel.lint.json instead of applying a competing rule map. `tooling.lint` allows `baseline` and `ratchet` (`no-new-or-worse` or false); debt remains separate operational state. Captured entries retain rule-version bindings and inactive-rule debt. Check and lint use the same final definition/scoped/task selection. Explicitly disabled rules cannot be reenabled by unrelated definition defaults.

Accepted hosted profiles also compose for supported root `stavel.config.json` policy: neutral technical defaults, accepted profiles, then explicit root fields. Root identity and raw baseline bytes remain authoritative, and projected plans use the same accepted-profile reader. Root retention or migration to directory topics preserves declared overrides while leaving inherited values and synthesized unselected-rule defaults unowned, so a later explicit profile update can change them.
