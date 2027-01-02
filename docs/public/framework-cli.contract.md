# Framework CLI contract

<!-- mdcomposer:meta
title: "Framework CLI contract"
kind: "contract"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: 2026-12-28
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

The executable is stavel. From a built checkout use node dist/stavel.cli.cjs; an exported skill uses node scripts/stavel.cli.cjs. The package identity is @worklogiq/stavel; install a published version from npm or use a built checkout or local package artifact for testing. The Markdown framework needs no runtime. Use Node satisfying the package's declared range for the tools and each command's --help for the current options.

The selected runtime uses its own complete package or standalone skill assets. An incomplete installation refuses; it does not borrow framework data/version from the caller's checkout or working directory. An explicit --source-root selects a deliberate complete source where the command supports that option. Running the global command does not implicitly switch to a project's dependency.

## Applicable engineering guidance

Use `stavel philosophies list --target .` for the catalog and scoped bindings. Run
`stavel philosophies resolve --target . --scope repository --stage design` to inspect
the current obligations, governing chain, source revisions, omitted subjects,
conflicts and next action. `--concept ID` filters the view after resolution.
Request a specific passage with `--text ID --at DIGEST` against the current
resolution. For paged results keep the same scope and filters and pass the
returned cursor with `--cursor`. Restart after input drift.

An optional `philosophies.concepts` object beside `packs` uses schemaVersion 1.
Bind an existing Markdown file or section once with a stable id, role, scope,
relation and source. A local governing bind needs the source ref and sha256
and a reviewed decision with its own ref and sha256. Use inherit or refine
with an explicit parent for narrower scopes. A refinement needs reviewed
compatibility. Subject bindings identify their concept. Configure omissions
explicitly. Without a governing selection the result is unconfigured.
`config explain` includes resolution where concepts are selected.

For proposed surfaces, the trusted caller supplies STAVEL_INTENT_AUTHORITY
as an absolute external JSON file containing schemaVersion 1, the absolute
repository path in repository and the ordered records. Each record has
schemaVersion 1, id, revision starting at 1, project, scope, owner, source,
issuer, outcome and proposedSurfaces. Later revisions name the preceding
number in supersedes. Use `--intent-ref` with the current source or
`--intent` with its matching JSON record. Neither input can establish its own
authority. Keep history outside the candidate and under the caller's control.
An inventory or warning does not establish enforcement. Review unresolved
findings with the owning authority before relying on the result.

## Local philosophy packs

Use `--pack-dir` to select a canonical subdirectory of the source checkout.
The JSON source accepts directory and provider alongside repository, ref and
revision. Preserve the exact host and directory across comparisons. A profile
may select content without activating enforcement. Unrelated bundled guidance
remains available. Keep ordinary local supplements outside managed regions.

Use `philosophies status --target PATH --upstream --input FILE` with a local
packRoot and source for an explicit comparison. Inspect the upstream result
separately from local integrity. A missing upstream exits 1 for this request.
Use `philosophies update --target PATH --input FILE --only testing --preview`
to review a selective update. Check reverse dependencies, cited paths, pinned
profile choices and governing changes before applying. Mixed revisions use
the extended lock. Keep previous lock, cache and composed content together
during recovery. Never use an older writer against an unsupported format.

`stavel philosophies inspect --source-root PATH [--id DOCUMENT_ID] [--json]` validates an explicit local `philosophy-pack.json` and its declared Markdown source/support closure. It reads offline and returns the manifest, selected stable IDs and SHA-256 identities; it performs no writes, network acquisition, installation, adoption or semantic reconciliation. Unknown fields, unsupported schema, unsafe paths, missing/undeclared closure and invalid references refuse. Selection does not bypass validation of the manifest.

`stavel philosophies adopt|update --target PATH --input FILE` defaults to a checked, no-target-write preview. The request contains `packRoot`, `source: {repository, ref, revision}`, explicit `selections: [{id, target, template?}]`, `alignment: {confirmed, instruction}` and optional `semanticReviews: [{id, target, sha256, source}]`. Unknown request fields refuse. The explicit external local Git checkout, selected ref and immutable revision must agree with exact source bytes. The declared repository name is not proof of remote ownership. No network acquisition occurs.

First adoption templates contain exactly one standalone `<!-- stavel:philosophy-source -->` marker. Existing unmanaged policy and affected local exceptions produce concrete `review-required` proposals and exit 2 without an apply-ready plan. Acceptance binds each exact proposal digest to its review source and reports agent-assisted provenance. No whole legacy policy is automatically appended as local additions. Managed body/pointer edits, replaced immutable versions and unreviewed downgrades refuse. `--allow-downgrade` explicitly permits the latter version direction. Selection changes require an explicit preservation migration. Retargeting without a supported mapping refuses.

Ordinary preview stdout is the raw `MigrationPlan`, suitable for saving outside the target and applying through `stavel apply --plan FILE`. `--apply` delegates directly to the checked migration applicator; `--apply --dry-run` preflights without target writes. `--preview` conflicts with `--apply`. Source/cache/configuration/context/target identities are sealed into the plan; later saved apply requires no source checkout or network. Exact authored bytes outside the owned import envelope remain consumer-owned.

`stavel philosophies status --target PATH [--json]` reports offline local pinned integrity. `not-adopted` and `intact` exit 0; `modified` and `invalid` exit 1 with path diagnostics. Without `--upstream` it checks local integrity only. Neither mode writes or establishes semantic fidelity. `stavel philosophies resume|rollback --target PATH --journal RELATIVE_PATH` explicitly mutates through the existing checksum-bound recovery engine, refusing intervening edits. Feature recovery accepts journals containing a philosophy lock transition; other migration journals use `migrate` recovery. Recovery has no dry-run flag.

The optional `philosophies` configuration topic expresses desired source/ref and canonical selections without acquiring or accepting them. `stavel init --with FILE` uses the same bounded request reader and adopter, composing checked pack effects into its repository child under projected configuration before existing all-child preflight. It retains bundled guidance outside explicitly displaced targets, preserves prior accepted policy, refuses reserved instruction/framework targets, and excludes pack-owned envelopes/cache/lock from framework full-file ownership. Concrete reconciliation proposals exit 2 before either repository or skill writes. Retained compound previews remain offline-capable and use existing repository/skill recovery. Init does not update an already adopted source implicitly.

Explicit `--acquire --repository OWNER/REPO --ref REF --cache-root PATH` contacts Git with existing authentication and writes an external source cache; optional `--remote` selects a credential-free HTTPS, SSH or local Git transport. This flag is available on philosophy inspect/adopt/update, refuses `--preview` and `--dry-run` before Git or cache access, and never implicitly runs during ordinary inspection/status. It fetches one shallow ref, validates the manifest and materializes only bounded declared Markdown from immutable blobs, without checkout, source scripts or dependency installation. Git servers lacking blob filtering can transport additional objects; the materialized closure limit is not an object-stream bound. Acquisition rejects unsafe refs, credentials in URLs, source symlinks/submodules and cache junctions. Returned local cache/source identities reuse the existing planner and work offline afterward.

Without `--input`, adoption/update accept `--source-root`, `--repository`, `--ref`, `--revision`, `--instruction`, optional comma-separated `--select ID=TARGET` with an explicit authored `--template FILE`, and `--profiles ID,ID`. Acquisition flags can replace local source/revision. Update may reuse accepted document targets; profile-only first adoption requires no authored document. Structured input remains available for full selections, preservation migrations and exact semantic-review receipts. Input and direct selection/source flags conflict. Configuration pins and skill refresh retain their independent meanings; release-archive acquisition is outside this interface.

Update-only `profilesOnly: true` or `--profiles-only` changes explicitly selected profile pins while retaining all accepted written-document IDs, targets, source identity, content hashes and current bytes. Omitted `profiles` on an ordinary document update retains existing enforcement pins. Profile changes require applicable exact reviews and independent immutable-version/downgrade checks. These distinct choices preserve independent document and enforcement update lifecycles.

Stavel uses stavel.config.json, .stavel.json and .stavel/journals. Installation manifests and plans identify product: stavel; journal recovery validates its embedded plan. Old branded installations and predecessor plans without Stavel's product identity are refused without writing. There are no predecessor command aliases or automatic legacy migration route.

## Startup and identity

Use `--version`, `-v` or `--v` alone. Each prints the installed version
without reading project policy. Both executable entries check the Node engine
floor before loading their matched stavel.runtime.cjs sibling. On an older
runtime, commands exit 1. Requested JSON reports error code unsupported-runtime,
actual and required versions. See [Windows setup](skill-installation.guide.md#choose-a-tool-runtime-on-windows)
for a missing executable or prohibited shim. A matching digest checks pairing
and does not authenticate the installation.

Compare `skills inspect --json` with the selected distribution. Check actual
installed bytes, same-version changes and the active session separately.
The executing field reports process identity. The reference field describes
the selected source. For each installation compare installedFingerprint,
integrity, freshness, differences and additions. A trusted SDK observer may
provide loaded evidence. The CLI reports active as unknown without it.
A disk refresh alone cannot prove which revision an agent loaded.

## Evidence and document inspection

`packet read --input FILE --diagnose` reports integrity and affected consumers,
including independent failures hidden by a strict refusal. Exit 1 means unresolved
evidence. Use `--limit` (1 through 200) and the returned `--cursor` with
the same inventory. Restart after a change. `check --input FILE` includes
the packet report. Diagnosis confers no readiness, recovery or write approval.

`inspect --input DOCUMENT` reads a repository-relative UTF-8 document under
the resolved documentation profile. Compare localMissing and exchangeMissing,
provenance, ambiguity and acceptanceMissing independently. Under
documentation.metadata, kindAliases maps explicit suffixes, activeRequires
names a required authority field for active documents, and statusMappings
version 1 maps legacy fields and optionally states. Unsupported or ambiguous
edits require review. No source conversion occurs during inspection.
When converting historical material, supply attributable acceptanceRecords
and confirmed revisionDates in the migration answers by destination path.
Document state is distinct from delivery (executionStatus) and implementation
(implementationStatus). A planned/not-started note changes neither a draft
header nor acceptance. A repository owner can classify an original draft
declaration on a complete execution plan as historical using
documentation.metadata.historicalPlanning keyed by repository-relative path
with the exact sha256 and decision source. A changed document requires review.
Use an ISO calendar date for a missing required updated field. A migration
does not establish when the original work was accepted.

## Documentation transport

Stavel bundles the helper built from the exact published development dependency
`@worklogiq/mdcomposer@0.2.0`. Installed packages and relocated skills use the
bundled bytes offline. Run `stavel docs --help` for the local interface.
The wrapper limits forwarding to help, compose, index, include, embed, lint,
metadata init, plan and apply. Use Stavel’s own `export-skill` for its standalone
skill. Upstream export-skill, acquire, transform,
bundle and verify-bundle and acquisition flags `--private` and `--refresh`
are outside this interface. Lint does not accept `--dry-run`. Documentation
commands never select a remote philosophy source or change the acquisition policy.

The CLI checks
the sibling helper against its build-time content digest. Restore the matching
bundle if the helper is missing or different. A working-directory copy cannot
supply it. Human stdout and stderr stream independently. For `--json` and
the docs plan command, use private temporary storage outside the working and
target directories. The wrapper validates the complete UTF-8 JSON before
forwarding the original bytes, including failed validation results.

The structured byte ceiling defaults to 64 MiB. Set STAVEL_DOCS_MAX_BYTES
to a positive decimal byte count. The default timeout is 300000 ms, adjustable
with STAVEL_DOCS_TIMEOUT_MS. Choose bounds that fit disk and memory, including
the parsed JSON. Structured diagnostics on stderr truncate with a marker after
64 KiB. Child exit status is preserved for valid output. Wrapper failures return
1 and report message and childStatus in one error object when stdout remains
untouched and writable. Discard any interrupted stream. A failed preview cannot
authorize application.

## Inspection, questions and alignment

inspect --target PATH [--track existing] reads repository evidence. questions --target PATH [--track existing] [--answers FILE] returns applicable unresolved questions. These operations do not create target files. The agent uses host Q&A or grouped conversation, gathers all applicable answers and aligns the complete selection before generation.

Answers contain an answers object and alignment with confirmed true and an actual instruction reference. Explicit useDefaults selects the presented defaults, while mappings, configuration and history record scoped decisions. Do not fabricate alignment or infer it from elapsed time.

## Planning and application

plan --target PATH --name NAME --track greenfield|existing|research --mode bootstrap|adopt|migrate --answers FILE [--framework-path REL] emits a complete JSON plan to stdout. Keep planning/answer files outside the target until application. apply --plan FILE [--target PATH] [--preview|--dry-run] preflights containment, source hashes and conflicts; it never blindly overwrites differing content. verify --plan FILE verifies the planned result.

Bootstrap creates a selected default setup. Adoption preserves accepted local conventions and owners. Migration transforms selected conventions through concrete mappings. Existing root instructions are preserved, with typed companion routing pending real root links.

## Read-only requests

For `apply`, `migrate apply`, `export-skill`, `hooks resume` and `hooks rollback`, either
`--preview` or `--dry-run` selects the existing preflight. Both together also preflight.
Other commands retain their own distinction between displaying a plan and validating it.
For philosophy sources, acquire explicitly first and preview the verified local source offline.

Migration recovery has no read-only mode. `migrate resume` and `migrate rollback` refuse
either flag before reading the journal, even with approval. Retain the journal and inspect
the target. The same refusal covers the bare recovery verbs. The dispatcher also protects
the prefixed export spelling. These compatibility forms do not add new public commands.

A read-only mode rejected by dispatch exits 1 with empty stdout and an explanation on
stderr. With `--json` the dispatch error has `code` equal to `unsupported-read-only-mode`,
`command`, `flags` and `message`. Command-specific conflicts retain their own diagnostics.
On published 0.5.0 use only `--dry-run` for plan application, guard recovery and export.
Neither flag protects migration recovery in that version.

## Migration recovery

migrate plan and migrate apply expose the corresponding migration operations. migrate resume|rollback --target PATH --journal FILE use recorded operations and hashes. Preflight refusal occurs before writes; filesystem failures during application may leave partial state. Resume and rollback verify journal state and refuse to overwrite intervening user changes. Metadata conversion preserves approval/completion evidence and separate execution status.

## Checking and export

check --target PATH [--framework-path REL] checks documents, actual routing, selected naming/metadata/audience/archive policies and applicable configured rules. Report notes, skipped or unavailable checks and known failures separately. Structural success does not accept a document, prove behavior or certify an agent's reasoning.

export-skill --output PATH [--preview|--dry-run] creates SKILL.md, host UI metadata, the runnable script, canonical portable assets, version/license/provenance and recorded hashes. Export scope comes from the asset catalog; this package's filled profile, requirements, design and implementation history are excluded. The artifact must work after relocation without this checkout or an implicit npm download.

## Managed local skills

skills inspect|install|ensure|update|remove|resume|rollback manages complete standalone skills for explicitly selected codex and/or claude-code hosts. It works before repository adoption and does not resolve repository policy. User scope is the default; --scope project requires an explicit --target PATH. --user-home PATH selects an alternate user-scope anchor for isolated/alternate-home operation. It cannot be combined with project scope. A project --target must be paired with --scope project, so a target flag never silently redirects a user installation.

~~~sh
stavel skills inspect --agent codex,claude-code
stavel skills install --agent codex,claude-code --save-selection --preview --json
stavel skills install --agent codex,claude-code --save-selection
stavel skills ensure
stavel update
stavel skills update
stavel skills install --scope project --target /path/to/project --agent claude-code
stavel skills remove --agent codex
~~~

--agent takes comma-separated supported IDs and selects only this invocation. --save-selection explicitly persists the selected hosts and destinations for later commands in this scope; it is supported by install, ensure and update. Saved choices live at .stavel/skills.config.json beneath the selected user/project root. Without explicit or saved hosts, inspect is read-only input-required (exit 2); interactive mutation asks which hosts and whether to remember the choice. --json and --non-interactive never prompt and return 2 for unanswered selection. Merely finding a host directory does not select it. No host binary is installed or downloaded.

`stavel update` delegates directly to `stavel skills update`, before adopted-repository discovery. Both use the same managed selection, planning, application, preservation and recovery mechanisms. Run it after `npm install --global @worklogiq/stavel@latest` to refresh saved user-scoped installations without repeating resolved setup questions. It also supports explicit hosts, alternate user homes, project scope, complete source selection, retained plans, previews, dry-runs, structured output, non-interactive execution and explicit downgrade selection through the existing options. Recovery remains `stavel skills resume|rollback` with the reported original plan/journal.

The selected source is the executing complete distribution unless `--source-root` explicitly selects another complete source. A project dependency's presence does not silently change the source. Successful managed mutations report source root/version/fingerprint and, for installation or refresh, each host's previous and installed versions. Read-only human inspection also reports source and recorded installed identities. Full bundle fingerprint comparison detects changed content at the same package version; already-current updates preserve bytes and timestamps and report unchanged.

The update facade never runs npm, changes repository policy or pinned baselines, modifies project dependencies, changes work state or Git guards, or refreshes unrelated host installations. A successful disk update leaves host discovery and invocation unverified; it does not claim a running Codex or Claude Code session has loaded the new bundle.

The current destinations relative to the selected anchor are .agents/skills/stavel for Codex and .claude/skills/stavel for Claude Code. Complete owned-file receipts live at .stavel/skills/HOST.receipt.json. Personal choices and receipts stay beneath the user anchor; explicit project scope stores project-relative receipt identity rather than personal source/home paths. Install and ensure populate missing selections and reuse matching complete bundles; both refuse stale bytes with an explicit update instruction. Update detects changed output even at the same package version. --allow-downgrade is an explicit update-only choice. Unrelated repository baselines, AGENTS, templates, work history and Git settings are outside these operations.

Inspect reports missing, ready, stale, conflict, legacy or foreign per selected destination, plus findings, custom additions and interrupted-operation pointers. It never repairs or updates. Modified/missing owned files, invalid receipts and unproven foreign/legacy ownership refuse install/update. Remove deletes only proven unchanged owned files; custom additions and changed owned content remain and are reported as residuals. It does not recursively delete a host's skill home. A same-name plugin, enterprise or other host-managed copy and its effective precedence are not queried; discovery and invocation remain explicitly unverified. A successful filesystem installation does not establish that a host loaded or invoked the skill.

Mutations apply the narrow explicitly requested operation by default. --preview emits the complete sealed managed wrapper without writes; --dry-run additionally performs application preflight. Neither creates target directories, choices, receipts, journals or caches. With --json, retain the complete preview as a file and pass --plan FILE to the matching mutation. Saved wrappers bind operation, root, source inventory, selection and effects; explicit conflicting scope/home/target/source/agent options refuse. The inner generic migration plan is insufficient and must not be used to bypass managed validation.

~~~sh
stavel skills install --agent codex --preview --json > managed-plan.json
stavel skills install --plan managed-plan.json
stavel skills resume --plan managed-plan.json --journal .stavel/journals/CHILD_PLAN_ID.json
stavel skills rollback --plan managed-plan.json --journal .stavel/journals/CHILD_PLAN_ID.json
~~~

Recovery requires the exact original sealed wrapper and matching child journal. Before file effects, managed application durably retains the wrapper's metadata alongside the checked child plan under the existing writer lock. If the process is killed before returning stdout, use skills resume|rollback --journal RELATIVE with explicit --user-home PATH, or --scope project --target PATH, to load that original wrapper from its journal. It never reconstructs ownership from receipts or guesses a recovery root. Older journals without that context still require the retained --plan FILE. The default journal path is derived from the inner plan ID, not the wrapper ID.

Recovery --preview/--dry-run checks wrapper/journal identity only and reports preview-resume or preview-rollback; actual snapshot/transition validation occurs during recovery. This limited preview is not proof that subsequent recovery can overwrite intervening edits. A failed immediate or retained-plan application exits 1 and emits a structured failure document containing the complete managedPlan wrapper to stdout even in human mode, with preservation/recovery instructions on stderr. Saving that JSON preserves the source hashes; --plan also accepts this failure document. A preflight refusal may have neither effects nor a journal.

Each managed transaction has one selected user/project anchor; separate anchors are separate outcomes. No npm lifecycle hook installs, updates or removes a skill. An npm install with scripts disabled still has this explicit setup route; removing the npm package does not remove separately installed complete skills, which retain their matching bundled runtime while Node remains available. General help and read-only status do not acquire hidden skill installation/update effects.

If skill removal deletes the only selected runtime and that operation is interrupted, use another compatible Stavel CLI to inspect/read its exact journal and recover. A deleted runtime cannot be invoked merely because its removal journal remains available.

## Agent workflow help and historical stories

CLI help explains the distinct [agent workflows](../internal/process/prompts/index.md). The skill uses that help and selected prompt. DESIGN produces design docs, PLAN generates execution slices, and EXECUTE implements ready scope using STRICT MODE; these names do not add feature-execution CLI subcommands. EXPERIMENT includes learning/POCs and VIBE combines applicable activities with philosophy fidelity.

Native story generation is retired. Existing external stories remain valid inputs.
Read legacy selections through config explain. Ask, ask-when-relevant and never
no longer prompt. Always blocks planning until a reviewed amendment. Use an isolated aligned config edit with workflow.stories.generation set to never to decline the former policy. Supplying
stories true, storyContent or the retired role refuses with exit 1. False alone
requests no generation. Recreate old authoring previews with the current writer.
For interrupted writes recover the exact journal before replanning.
See [historical story handling](../internal/dev/story-workflow.guide.md).

## Scoped setup and offline change discovery

Run `stavel config status --target .` and `stavel capabilities list --status`.
Use `capabilities inspect --id ID --explain` for a single result. Preview
`config edit --answers FILE --preview` with the selected scope and intent.
For an assisted edit include --performed-by agent and --instruction SOURCE.
Resolve missing answers (exit 2) before repeating the same selection with
--apply --approve DIGEST in place of --preview. Re-read config explain and
repeat the preview. Keep version 1 unless deliberately choosing --decisions-v2
with compatible writers. Check pending controls before relying on a preset.
Installation, policy, local enforcement and actual host behavior require separate evidence.
In context inspect the template-delivery row for inherited templates, repository
seeds and managed templates. This describes delivery policy. Verify actual
files separately. The work.story-retirement row flags a legacy always preference
for explicit amendment before planning. Historical templates remain intact.

### Verify and promote a preset

Use `config activate --target . --json` to read the active subject and
proposedSubject. Use the same explicit --scope for preview and promotion.
Only a named locked selection prepared with --worklogiq-defaults is eligible.
Content selection alone changes no gates. A change to pending intent leaves
the existing verified selection in force.

The host supplies STAVEL_REVIEW_AUTHORITY outside the checkout. Protect its
integrity, currentness and availability independently. Its strict design
policy must prohibit task exceptions and name the protected delivery policy.
Preset qualification tests agent behavior. It cannot veto explicit local TASK completion. Under policy.activation supply scope (. for the
repository), host identity, loaded skill and source SHA-256 values, verifier
and operator. Both must be distinct authorized grantors. The verifier must
be independent of implementation. Use required=true for an external policy
that also requires the receipt when the checkout omits it.

Use separate preset-qualification and preset-promotion grants with unique
IDs, subject, grantor, ISO UTC from and until, and revoked=false. The
verifier records trials for design, plan, strict, exceptions, vibe, review
and close on direct, resume and skill routes. Each trial binds control,
route, positive and negative evidence hashes. The operator references the
qualification ID and the prior receipt hash, or null on first promotion.
The host verifies the observed trials and retains their evidence. Keep
live host or publication claims separate from simulated fixture results.

Preview `config activate --approve GRANT --preview`, check --apply --dry-run
and apply the exact authorized selection with --apply. Re-read the result.
The local .stavel-config/activation.json receipt grants no execution authority.
Drift requires fresh qualification. For interruption inspect the migration
journal. Resume only with current original authority. Rollback needs a separate
preset-restore grant naming the promotion ID and prior digest for the same
subject. Recheck the prior selection and current enforcement before proceeding.

Run `stavel changes --view all --target . --json` even if status was silent.
Use --view recommended to narrow the report, changes explain --id ID for one change
and changes history for local records. Retain the same scope and filters when
continuing with --cursor. Partial coverage exits 1 and invalid selection exits 2.
Discovery works offline. It grants no authority to change the repository.
Interactive status can print an advisory on stderr. --quiet, automation, JSON
and workflow.releaseHints false suppress hints without hiding explicit inspection.

## Review evidence and checked closure

Use `stavel review status --base REF --json` for local assessment. Select a
specific local base and the actual scope, project and intent. Inspect the
candidate, merge base, owners, applicable rules and blockers. The subject
includes local effects. A clean test run cannot resolve a missing rule,
an unsupported design substitution or a stale authorization boundary.

Run `stavel review pr --base REF` on the exact committed change before PR preparation and again before submission, including on resume. An explicit REVIEW answers the optional offer. Add `--requested` and carry forward prior findings. Ask and pause only for `offer=true`. For requested `state=missing` with `offer=false`, perform the assessment without asking again. Failed or incomplete findings remain unresolved. A scoped decline is no pass. Mandatory review requires a current protected pass. Submission, merge and release need separate authorization. See the [PR review contract](pr-review.contract.md) for evidence and authority selection.

For [native TASK completion](#native-task-completion), use work commands below.
Only for protected **non-TASK** completion, keep the request and result outside the candidate.
Use `stavel review close --base REF --input request.json --preview` with
the existing work update under `update`. Review the new candidate including
the proposed status, tracker and history timestamps. Preserve the exact
returned plan. After independent approval repeat the selection with the
saved preview as input and `--apply --approve DIGEST`. A new timestamp,
changed base, missing receipt, revised grant or edited source requires a
fresh assessment. Reread the work and resolve any remaining obligations.
Use work recover with the original journal after interruption. Restoring
a prior open state never supplies missing approval. No archive, issue
update or publication follows automatically.

A protected runner selects STAVEL_REVIEW_AUTHORITY outside the checkout.
Its policy.delivery specifies the base, scope, implementers, optional or
required PR review and additional rules. Only protected non-TASK completion
uses required close policy and any named receipts. PR evaluation does not
require those fields. The
runner supplies authenticated grantors, evidence, expiry and revocation.
Keep delivery-review, pr-decline, checked-close and delivery-receipt grants
distinct. Verify independence and assess each operative rule against a
revision and section. Reconcile every changed path or justify exclusion.
Judge adherence, governing alignment, rigor, burden and amendment needs
separately. A missing trusted verifier cannot certify a protected operation.

## Recording release decisions

A clean greenfield bootstrap preview distinguishes current options linked
to setup questions, explicit answers and pending choices. The installation
manifest records the scope and catalog used for that comparison. Setup
does not accept release decisions. Use `changes --view all` to inspect
current options even when there is no upgrade backlog. A partial setup,
missing evidence or changed catalog needs reassessment.

Start with `changes --view all --json` and explain the selected changes.
Use `changes review --input selections.json --preview`. Select source,
scope, authority and items. For each item copy the current id, revision
and basis. Choose evaluate, acknowledge, decline, defer or adopt. Include
a non-sensitive reason for decline or defer. For adoption choose the offered
option. A review decision has no authority over the actual owner operation.

Save the returned preview outside the target. Inspect the exact effects
before using `changes review --input reviewed.json --apply`. A protected
runner supplies STAVEL_CHANGE_REVIEW_AUTHORITY outside the repository.
Its version 1 document identifies the canonical repository, grants and
optional trusted parent batch digests. Each current grant binds authority,
approval digest, approved result, revocation state and UTC expiry. Never
accept self-issued proof from the checkout. A clone carries recorded
choices. Independent trusted ancestry is needed to detect omitted branches.

Retry the exact saved selection, including settled choices, item order and
intent reference. A batch binds the entire request but records events only
for material changes. An exact retry identifies the historical batch without
asserting that its decisions are still current. Older batches without a
request digest remain readable. Reassess them with a fresh preview.

Use `changes history --id philosophy.governing --journal FILE` for a
configuration journal linked to the selected adoption event. A byte match
reports the effect or its rollback. Verify the governing context and
authorization separately. History omits private reasons and revisit details.

The checked write retains previous decisions, adds the schema 2 reviewRef
only when needed and appends a batch to its history. Ordinary startup need
not read that file. Resolve divergent decisions against every observed tip.
The library's mergeReviewHistories computes a validated union of supplied
parent histories without writing it. An evaluation leaves conflicts unresolved. Missing or corrupt history requires
restoration from verified sources. Never reset coverage to make a write pass.
For interruption retain the original claim, journal and preview approval.
Use `migrate resume` or `migrate rollback` with --journal FILE and --approve
DIGEST under the original authorized distribution. Inspect history again.

Use `changes adopt --id ID --preview` or `changes adopt --all --preview`
to see prerequisites, available routes and verification gaps. Confirm each
actual change through its owning operation. A recorded intention can survive
rollback of the owner's changes. Recheck evidence before claiming completion.

## Proposal consent

Use context and check --context with --stage execute and --proposal-ref ID.
The protected runner supplies STAVEL_CONFIRMATION_AUTHORITY outside the candidate.
It owns authentication, isolation, revocation and protection against rollback.
Check the proposal revision, plan, mechanisms, affected paths, workers and
acceptance before implementation. A plan confirmation alone cannot grant execution.
A changed proposal, unavailable decision or lost trusted history pauses execution.
Recover verifiable authority or obtain fresh decisions. Never use chat history,
a local exception or a candidate file as proof.

## Exit and side-effect boundaries

Success is exit 0. Expected refusals/check errors return nonzero with actionable diagnostics. Dry-runs use the same preflight and create no target directories or journals. Generation does not install target packages, execute application code, invoke Git, contact AI services or deploy infrastructure. Package distribution can involve downloads; installed exported tools remain self-contained.

## Guided configuration, work and delivery commands

Bare init and doctor discover a unique project boundary and ask when scope is ambiguous; --target overrides discovery. Terminal prompts and agent/headless JSON share question, resolution and preview engines. --json and --non-interactive never wait; new guided flows return 2 for unresolved input, 1 for failure/refusal, and 0 for successful requested scope. --preview and --dry-run never mutate target records; the latter also preflights. Existing explicit name+answers init automation remains supported; its --preview also never writes.

### Combined repository and selected-skill initialization

Every init route prepares the repository through the same guided initialization owner. New lean defaults establish a local profile/product overview, canonical philosophies/policies, taxonomy navigation and ten customizable core templates. Native tracking activates on demand; ordinary setup creates no work registry/status records merely to enable engineering workflows. Existing selected legacy installations retain their registry and accepted policy. Explicit --name plus --answers is compatibility automation and applies its aligned operation by default unless --preview/--dry-run is selected. Other headless preparation requires --apply to mutate. A retained init --plan FILE applies its exact compound preview by default; --preview/--dry-run remains read-only.

Init accepts --agent codex,claude-code, --user-home PATH, --save-selection and --skill-scope user|project. User skill scope is the default; project skill scope uses the selected repository. Repository --scope remains unsupported for adoption and cannot silently become host placement. --user-home is valid only for user skill scope. Explicit --agent selects this invocation; --save-selection explicitly remembers it in the owning skill scope. Otherwise the managed installer reuses saved personal/project choices. Missing interactive selection asks which hosts and whether to remember; missing headless input returns structured questions, including repository questions gathered in memory, and exits 2.

~~~sh
stavel init --target /path/to/project --agent codex --save-selection --preview --json > init-plan.json
stavel init --plan init-plan.json
stavel init --target /path/to/project --answers answers.json --agent codex --apply --json
stavel init --target /path/to/project --skill-scope project --agent claude-code --preview
~~~

Preparation inspects explicit/saved skill choices before repository question progress, reads valid previous progress in memory, and never saves or clears sessions. Ordinary CLI questionnaire answers remain in memory: cancelled or interrupted preparation does not automatically save new progress. The lower-level guided API retains its default resumable-session behavior; persistSession false selects in-memory preparation. Preview, dry-run, decline and unanswered headless input leave repository files, skill destinations, choices/receipts, session cache, Git configuration, locks and journals unchanged. Healthy repository repeat skips repository questions and obsolete completed onboarding caches. Validated manual adoption stays manual; no installer manifest is invented. Init ensures missing selected skills, preserves matching bundles, and reports stale/modified/foreign ownership with the explicit stavel update/conflict/recovery path instead of changing it automatically.

--reset-session ignores old progress during preparation and seals a reset of only this target's derived cache file into the compound plan. Its exact path, hash and absence of an active cache lock are checked before any selected effect. Physical cleanup occurs under the owning cache lock only after both repository and skill children verify successfully. Decline or partial child failure preserves progress. A cache changed after preview refuses; a change during application is preserved and reported as a separate cleanup finding, without undoing completed children. An already absent cache remains a no-op, with no new cache directories or locks.

The compound envelope has kind stavel-init-plan and owns separately checked repository and managed-skill child plans plus any explicitly selected session-reset descriptor. JSON previews carry the complete envelope at plan, with product/root and operations retained as repository-preview aliases. Those aliases are not a combined effect owner. init --plan accepts that preview document or its complete envelope; an inner generic repository/skill plan is refused. Explicit target, canonical source, host or skill-scope conflicts refuse rather than redirect the operation. New preparation choices require a new preview.

Both child boundaries preflight before the first mutation and recheck at application. The selected order is repository, then skills. Separate roots and journals are separate transactions; no cross-root atomicity is claimed. Application returns per-child states, changes and actual journal/recovery pointers. A failed earlier child leaves the next untouched; a later failure preserves completed work and reports partial or applied-with-findings with exit 1. Unknown partial file counts are null, rather than invented zero. Use the repository migration/guard recovery owner or managed skills recovery owner named in the result; never apply a managed child through generic migration to bypass ownership checks.

Successful JSON application exposes children, verification.repository.readiness/checks, verification.skills and plan IDs; readiness/result and top-level changed/journal retain repository compatibility views; children and the overall ok field own the complete combined outcome. It does not repeat the encoded bundled runtimes or the whole compound preview. A verified two-domain no-op reports already-initialized, questions [], changed 0 and both readiness observations, without a writer or new receipt. Existing structural findings instead report incomplete with exit 1 and zero child changes. Interactive success reports concise child outcomes and journals; use explicit --preview --json to retain a complete plan. Installed-byte readiness continues to report host discovery/invocation as unverified unless separately observed. These command results do not qualify release-host acceptance or publish a package.

Configuration resolves through config explain, using a committed pinned .stavel-config entrypoint or supported root config. Two homes conflict. --configuration-home directory with an explicitly aligned migrate plan converts root configuration, preserving local choices. Work list/create/update/complete/migrate/apply/recover uses the selected backend: legacy-json retains capability status and pointer-only registry; markdown discovers explicit versioned native records under configured roots. New lean profiles select Markdown with on-demand participation. Previews bind policy, contributing source hashes and discovery inventories; an intervening new Markdown record invalidates a preview. Work schema/authority upgrades are explicit; existing legacy authority cannot silently become an empty Markdown report.

Markdown-native capture owns original intent and stable identity. A linked execution plan becomes the delivery authority; slices own results and progress is derived. Optional coordination does not duplicate slice completion. Architecture, infrastructure, tooling and concepts can own work without a fictitious capability. Reports remain transient human/JSON views. Existing external story/assignment authority can remain external while repository design and execution records own technical intent and evidence.

## Native TASK completion

Use these locally with either capability JSON or Markdown. The first two
commands only inspect. The third records the user's decision immediately.

```sh
stavel work review --id TASK_ID
stavel work complete --id TASK_ID --preview
stavel work complete --id TASK_ID
```

Supply `--capability OWNER` for ambiguous IDs. On `work complete`, `--dry-run`
also previews and `--json` reports the item, status, implementation progress,
completion basis, assessment and gaps. The human shortcut needs no setup,
proof document, grant, base or separate apply step. It cannot establish a pass.
A repeated completion leaves the existing basis and history intact.

For a requested [agent REVIEW](../internal/process/prompts/review.prompt.md#native-task-completion),
compare each current criterion with actual outputs, checks, governing intent and
applicable philosophies. Inspect combined behavior and dependencies. Leave open
on material gaps. Finish a passing TASK within that same flow unless the user
requested read-only review. Inspection alone, including `review status`, never writes.

### Reading TASK verification

Use `work review --id ID` after resuming. Read `assessment.checks.unresolved`
and `assessment.checks.notes` alongside the original verification and the
current criterion evidence. Historical completion records the earlier decision.
A conflicting result today leaves the assessment unverified and dependencies blocked.

A TASK can rely on reviewed criterion evidence alone. When recording additional
`verification`, use a result string, a check object or an object with a nonempty
flat `results` array of strings or checks. For example,

```json
{"results":[{"name":"replay","result":"passed"},{"name":"remote","required":false,"state":"skipped"}]}
```

Each check may have a distinct nonempty name. Supply `result` or `state`.
If both appear they must agree. A supplied aggregate must also pass.
Applicable checks default to required. Only `passed` satisfies one.
Missing, failed, skipped, pending and unknown required outcomes stay open
even under a passing aggregate. Optional checks (`required: false`) report
their outcomes separately. Use `applicable: false` with no outcome, skipped
or inapplicable for excluded checks. An explicit inapplicable outcome alone
also excludes a check unless it is declared required. Keep these exceptions
on individual checks. A check cannot be both required and excluded. Reopen
before changing completed verification, then retest and review. Contradictions, unsupported fields, malformed rows and
unknown vocabulary require reconciliation before a passing REVIEW. An explicit
user direction still records completion and retains the original observations.

### Structured update

Use `work update --input FILE --apply` or the exported `WorkUpdateInput` with
`planWorkUpdate` and `applyWorkPlan`. Omit `--apply` for a non-writing update plan.
Bind the following fields at the time of the request.

- Set `capabilityId`, `itemId`, an attributable `source`, optional `reason`,
  `expectedRevision` from the selected work review's `assessment.workRevision`
  and `changes` equal to `{"status":"completed"}`.
- For a pass set `completion` to `reviewed`. Supply `review.criteria` with
  `id`, `revision` and a concrete `observation` for each criterion,
  `review.philosophies` explaining the applicable judgments and
  `review.candidate` mapping inspected repository-relative output paths to
  SHA-256 hashes. Use the tested outputs, excluding the changing work record.
- Only on explicit direction for this TASK set `completion` to `user-directed`
  and omit `review`. Record the direction without inventing results. Keep failed,
  passed, skipped and unknown checks visible. Mention meaningful gaps briefly.
  A failed review or permission to implement does not supply that instruction.

Completion records the decision in work history. It leaves packet progress,
implementation facts and outstanding obligations intact. If A is unfinished,
marking B done by request does not satisfy A or make dependent C ready.
Inspect actual evidence again on resume. Historical records without an
established basis remain readable. Never upgrade them to a pass by inference.

Keep the original revision on retries. After reopening, an old update or saved
plan cannot supply fresh direction. A human running the command again explicitly
targets current work. Local attribution cannot authenticate the caller. Use
`work recover` with the original journal after interruption and reread the work.
An old `review close` request cannot substitute for a TASK update. For an
interrupted sealed TASK close, `work recover` checks the original hashes and
reports `retiredTaskClose`. It leaves status and any written evidence intact.
Reread the TASK before deciding how to proceed. Neither
completion path authorizes archival, Git operations, tracker changes, deployment,
publication or policy activation.

## Standalone work archival

`stavel work archive --id ID --instruction SOURCE [--capability OWNER] [--companion PATH] [--replacement ID] [--preview|--apply]` archives one existing standalone IDEA/TASK/work record. `--capability` selects its actual legacy capability or Markdown owner when IDs are ambiguous. Default behavior and `--preview` return a non-writing, hash-checked MigrationPlan. `--apply --dry-run` preflights without creating directories, locks or journals. `--apply` writes through the shared journaled migration writer. Do not combine preview and apply.

For multiple companions or an owner-qualified replacement, use `--input FILE` with this shape (paths are literal, repository-relative; no globs):

```json
{
  "id": "idea-existing-id",
  "ownerId": "research",
  "instruction": "user:archive-duplicate",
  "companions": ["docs/internal/ideas/unpublished-issue.recon.md"],
  "replacement": { "id": "idea-replacement-id", "ownerId": "research" }
}
```

`id` and `instruction` are required. `ownerId`, `companions`, `replacement` and `documentState` are optional. Direct selection options cannot be mixed with an input file. `--companion` selects one document; use the array for several rather than repeating an option. Configuration, owner authority, another work identity and packet-owned delivery documents cannot be selected as companions. No issue transport runs and no external issue is closed or deleted.

The effective backend, work routing, documentation roots/naming and `documentation.archive` policy govern the operation. The destination mirrors each source relative to its most specific configured documentation/work root beneath the selected archive root. It preserves the filename; incompatible selected naming refuses rather than inventing a migration. The default historical document state is deprecated, or a uniquely configured non-complete historical state; select `documentState` if ambiguous. Archival never changes work status, phase, implementation status, original capture payload/source, stable ID or request ID. It records physical `archive` facts and history separately. An unimplemented archived idea remains unimplemented. Generic work update cannot replace those archive facts.

Legacy JSON retains its registry/status authority, including configured `.stavel-config/work` paths. Markdown retains one native identity at its archived path; the selected archive root participates in discovery. No backend/configuration migration or parallel status authority is created. Current record/sourceIdea/tracker references follow the move. Active Markdown links move into the configured historical heading. Original historical capture/evidence blocks and hashes remain intact; supported mutable whole-file proof pins are rebased only after original validation, with an explicit work-origin reference-history event retaining prior hashes. Git/retained-object proofs retain their original content identity. An explicitly selected replacement's document bytes remain unchanged; conflicting incoming references refuse for separate resolution.

For a promoted task, its original IDEA source is separately verified and bound. It moves only when explicitly selected as a companion; another work's capture cannot be selected. Archived request-ID retries return the current archived `recordPath`; `sourceRecordPath`, when different, identifies the immutable original intent source. Archive facts and proof-rebase events retain the owner-qualified work identity. Archive destinations must remain visible to repository discovery and cannot be Git-ignored; relevant repository ignore files are checked inputs.

Save the preview JSON outside the governed inputs, then use `stavel apply --plan FILE [--dry-run]`. Plans bind the original target, effective configuration, source bytes, Markdown discovery inventory and destination absence. Changed inputs, unsafe paths/symlinks, collisions, ambiguous/shared authority and unsupported proof graphs refuse before application. Preview JSON contains exact create/update/delete operations and content hashes. Saved-plan application remains the generic `apply` command, not `work apply` (which accepts WorkPlans).

After interruption, use the returned journal or `.stavel/runtime/writer.lock` journal pointer with `stavel migrate resume --target PATH --journal FILE` or `migrate rollback`. Do not delete the lock or manually move records to bypass recovery. An already applied archive retry returns an empty plan/zero changes without duplicate history. Archived request-ID capture retries resolve to the archived identity. Explicitly changed companions/replacement refuse on retry; restore/rehome is a separate future workflow. A rolled-back operation can be freshly planned. Frozen historical migration records and live packet-backed work refuse with their preserving workflow requirement; use packet archive for closed delivery packets.

An agent may invoke supported deterministic writers without `--performed-by agent`. That flag denotes AI-authored semantic transformation, not caller identity. Ordinary work create/update/complete/migrate/apply/recover retain the provenance refusal for that flag; it does not expose a general semantic repair workflow. Archive uses the shared migration provenance boundary and, when explicitly selected as agent-assisted, requires its instruction and emits/persists the nondeterminism warning. `doctor --repair` remains allowlisted mechanical repair, not arbitrary record rewriting.

## Defects and criterion review

Run `stavel defect --input report.json --preview` with a real source.
For example, a partially understood export problem can begin with this file.

```json
{
  "summary": "CSV export drops the header row",
  "source": "report:42",
  "requestId": "csv-header-42",
  "observed": "The file starts with a data row",
  "expected": null,
  "details": {"reproduction": null}
}
```

Omit preview to capture locally. Dry-run preflights without writing. Use
`--owner` for ambiguity and reuse the request ID only for identical intent.
Fresh setup supplies the editable defect template. The default shared home
under dev/defects is created on first capture. Configure workflow.defects.directory
for an owner-relative route. Restore a missing installed template through
reviewed alignment. Existing participation and vocabulary choices still apply.

Use `work list --work-type defect` for pages and `work review --id ID` for
reconciliation. Inspect the assessment, residual criteria, integration and
activation separately. Without filters review covers the register. Reading
a report can succeed with findings. `check --work-query FILE` selects a
check using the same unpaged query. A missing authority or incomplete
inventory cannot establish a clean result.

Preview a `work update --input FILE` with capabilityId, itemId, source,
reason and changes. Retain observed and expected in version 1 details.
Activate in exploration, then enter verification when the facts are ready.
For a duplicate, cancel with duplicateOf pointing at the canonical defect.
Otherwise record attempts and conditions for cancellation. Each remediation
TASK declares remediates. Completing these tasks leaves the defect open.

Resolution requires completed status, closed phase, verified expected behavior
and a current verification reference with source and sha256. Supply
closureEvidence relative to the work authority. The retest JSON binds
schemaVersion 1, kind defect, itemId, capabilityId, assessment revision,
expected, version, environment, reproduction or substitute, passed result,
verifier, implementers and candidate file hashes. Independent verification
uses the protected review authority and a current work-verification grant
matching the exact evidence, owner, work, kind, revision and reviewer.
A verifier name in the file cannot establish independence. To reopen, return
to active exploration with a new observation before amending the facts.

For separate criterion claims outside the completion update, use the returned criterion IDs and revisions. Keep literal
acceptance intact and bind satisfied criteria to their evidence. Supersession
needs an authorized amendment and reason. Verify overlapping outputs against
the combined candidate. Record activation separately with its own authority.
Archived or otherwise frozen evidence remains historical.

For standalone TASK creation include outcome, source and nonempty acceptance.
In changes.criteria use one entry per claim with id and state. Use open,
blocked with reason, satisfied with evidence, or superseded with evidence
and reason. Each evidence locator contains source and sha256. Use durable
repository-relative paths. Like defect retests, proof files carry schemaVersion,
itemId, capabilityId, revision, verifier, environment, result and a candidate
map of paths to SHA-256 hashes. For criteria include criterion, scope, base,
head and kind (engineering, decision, activation or amendment). For decisions
include decision with id, authority, section slug, source and sha256. Verify
the meaning and conditions with the reviewer even inside a draft document.
Use separate integration and activation locators with their own kind and
assessment revision for those stages.

For independent DEFECT retests and separate activation or amendment proofs,
the trusted reviewer supplies
`STAVEL_REVIEW_AUTHORITY` outside the checkout. Native TASK completion
requires neither this grant nor separate criterion files.
For a work-verification grant use a unique id, rule `work-verification`,
stage REVIEW, policy digest, owner, workId, kind, subject (the revision),
grantor (the verifier), source, sha256, revoked false and a current half-open
interval from inclusive to until exclusive. Use UTC timestamps with seconds,
optional three-digit milliseconds and trailing Z. A missing grant, changed
candidate or expired interval requires fresh review. Never infer approval
from the candidate's own files.

## Offline tracker associations

`work associations [--input FILE]` reports current and historical links,
scope, coverage, evidence revision and offline freshness. Query by owner and
workId or reverse lookup by reference. Inspect the digest before preparing
`work associate --input FILE`. Review the returned WorkPlan, preflight with
`--apply --dry-run` and use `--apply` for a reviewed local edit. Neither
command contacts a provider. See the [association guide](../internal/dev/issue-tracking.guide.md#offline-associations)
for the JSON payload and the distinction between local and remote evidence.
The API exposes inspectAssociations and planAssociation with applyWorkPlan.

## Legacy reference discovery

Run `work legacy-inventory` to locate historical sources, incoming references,
owners, indirect issues and unresolved bases. A successful read may expose
blockers. Review source classifications before preparing a mapping.
Use `work legacy-preview --input FILE` with at set to the inventory digest,
the exact group source, workId, all incoming reference IDs in references,
and a decision containing ref and sha256. Optional destinations contribute
current preimages. The result preserves the existing source and work item.
Discard a stale preview and inspect again. These commands make no provider
calls and have no apply operation.

### Record-scoped interpretation

Use `work legacy-interpret --input FILE --preview --json` for a reviewed ambiguity.
Supply the inventory digest as `at`, one active work ID as `carrier`, and a
`binding` with repository-relative `ref` including a unique heading fragment,
whole-file `sha256`, and attributable `authority`. Supply the same real source as
`instruction`. Keep previews private because they include work preimages.
The library equivalent is `planLegacyInterpretation(options, input)`.

The accepted decision heading contains only one fenced JSON object with
`schemaVersion` 1, `scope` (dot for repository), `carrier`, `authority`,
`references` and `owners`. Include both arrays and at least one judgment.
For each unknown reference copy `id`, `from`, `schema`, `field`, `workId` and
`raw` from inventory. Specify `base` as repository or document and provide
the resolved `target` path and its `sha256`. For owner conflicts supply
`source`, `sha256`, observed `owner`, exact `workId` and existing `capabilityId`.
Never infer a reassignment or choose by file existence. Keep the earlier
decision and name its digest in `supersedes` when replacing a binding.

Inspect the single carrier diff and remaining findings. Save the exact UTF-8
preview outside scanned sources. Run `work apply --plan FILE --dry-run`,
then `work apply --plan FILE` on approval. Reread inventory before any
dependent edit. Repeating a current decision with a fresh digest is a no-op.
For interrupted interpretation only, use `work recover --input FILE --dry-run`
with `planId`, current `instruction` and `operation` (resume or rollback).
Omit the dry-run flag only for the reviewed recovery. Changed sources or
authority require investigation. Other work journals keep their existing
resume behavior. No interpretation grants an issue role or closure.

## Engineering context

Run `stavel context --target PATH --stage design --json` or call `resolveEngineeringContext({root, stage: 'design'})`. Omit the stage for inventory. Use a named stage or `--mode execute-strict`. VIBE needs its current stage. To include trusted proposed work, choose one of `--intent FILE` and `--intent-ref SOURCE` backed by the external intent authority. Select a packet with `--input FILE`. Use `--changed --base REF` for changed scope with a known Git base.

Read the gate, blockers and next action independently of inspection success. Exit 0 can report missing documentation, stale decisions or an unavailable execution prerequisite. Invalid selections return 2. Unavailable inspection and stale reads return 1. A first design can be authored without granting execution. Use `check --context --stage execute` for the full check including enforced gates. Inspection never authorizes a transition.

Use `--scope PATH`, then optionally narrow displayed rows by `--owner ID` or `--concept ID`. Preserve the same selection and principal for `--limit 1` through `--limit 100` and `--cursor TOKEN`. Request eligible source text with `--text ID --at DIGEST` using inputsDigest. Restart the query if inputs change. Governing guidance and blockers remain visible across pages.

## Readable work status

Use `stavel work list` to read the full registry or add `--work-type`
(idea, task, defect or legacy), `--capability`, `--id`, `--status` or
`--archive current|archived|all` to narrow discovery. Prefer exact owner:id
for ambiguous names. Alternatively supply JSON via `--input` with workType,
capabilityId, itemId, status, archive and optional orientation containing
source and ids. Optional orientation claims each include id, field (status,
phase or implementationStatus), value and an exact excerpt from that source.
Read contradictions against the returned owner and record. These comparisons
check the supplied interpretation and leave external authorization unknown.
Use limit (1–200) and cursor in the file or on the command
line. Repeat filters across pages. Source changes require a fresh read.
Incomplete coverage leaves the total unknown. An orientation list cannot
replace source evidence. Document state, delivery status and implementation
progress remain independent.

stavel status prints a concise read-only summary of the configured work registry: total/open/completed/cancelled counts, open initiatives, open defects and open ideas. Each open item shows its capability-qualified ID, declared status, phase, mode, implementation status, next action, blockers and repository-relative record/tracker/status-source paths. Completed and cancelled items are counted but omitted from the open lists. Other selected status values remain open; a closed phase or checked execution list does not cause inferred completion.

stavel status --json returns the full source-backed work report plus summary and configuration-source hashes, including completed/cancelled records and source provenance. --target overrides root discovery; --scope resolves declared scoped configuration, including its selected registry. --registry can explicitly select a repository-relative registry. The command does not scan unrelated repositories or write a second status index.

Status never asks questions or runs configured scripts. Ambiguous automatic scope returns input-required with candidate roots and exits 2; use --target. Valid empty work is successful and distinct from a missing registry or invalid/unavailable owner source, which exits 1. Readable schema-1 records are shown with migration-needed findings and exit 0; status does not migrate them. Malformed configuration refuses. --preview and --dry-run have the same read-only effects; mutation flags such as --apply refuse. No files, directories, caches, receipts, locks or journals are created.

The summary reports declared source state, not independent verification of progress or completion. Use the linked records and their evidence when assessing actual readiness.

## Delivery artifacts and diagnosis

`stavel artifacts list` includes invocation templates and their routes.
Inspect obligations in `stavel artifacts plan --input FILE` even when requesting
one artifact. Check owner, applicable roles, section coverage, freshness and
review findings separately from whether the output can be rendered. Equivalent
inline diagrams and shared sections can satisfy the documented requirement.
Rendering a template cannot substantiate the result. Defer delivery sequencing
to PLAN.

`stavel --version` (or `-v`) prints the installed package version. `help --target PATH` prints readable contextual guidance; add `--json` for its structured capability/configuration catalog. Saved adoption/migration plans and their recovery journals are bound to the original folder. The optional apply `--target` validates that folder and cannot retarget a plan; create a new plan for another repository.

Inspection and questions inventory tracked plus untracked nonignored working-tree files through read-only Git when available. Non-Git targets use the iterative walker and built-in exclusions. `--progress` writes scan counts to stderr while stdout remains parseable JSON. Disappearing inputs and filesystem failures identify their paths. Checks use the same repository inventory. `check --managed-only` requires an adoption manifest and scopes document/file-located policy findings to manifest-owned files while retaining required framework structure, routing and integrity checks; full-repository checks remain the default.

Artifacts list/plan uses stable family/section/question IDs, selected owner paths and editable repository templates. Packet plan/read/update/close/archive/vibe manages delivery documents; --input supplies structured API fields. Packet identities/design/dependency pins are versioned; slice execution blocks own results. Complete transitions require actual result/check/review sources and run packaged checks in the CLI. close validates recorded closure and runs diagnosis; it grants no external action. VIBE checkpoints preserve meaningful decisions/outcomes/phase/handoff without a packet per tiny edit.

New profiles select workflow.packets.referenceMode versioned. The execution plan owns its bounded slice/dependency table; the packet manifest retains unique integrity/ownership inputs rather than persisting a second graph. Named evidence sections inside execution records use standalone markers `<!-- stavel:evidence CHECK_ID -->` and `<!-- /stavel:evidence CHECK_ID -->`. References use `record.md#stavel-evidence=CHECK_ID`; exact body bytes are hashed outside that body. Duplicate/nested/missing sections and altered sealed content refuse. Retain failures, remediation, actual acceptance and review; hashing proves identity rather than truth. Later edits outside sealed evidence remain possible, and amendments append new identities instead of rewriting used proof.

Historical committed sources use verified full Git revision/blob identity plus content SHA-256. Uncommitted or unavailable inputs can be retained as deduplicated exact-byte objects under .stavel-config/evidence/sha256 through checked plans; reads never create them. Missing Git history without retained fallback is unavailable evidence. Legacy packets retain original whole-file semantics and hashes until a supported explicit migration. New effect-plan versions bind inventory and historical-reference preconditions so older tools refuse unsupported guarantees.

Doctor reports mechanical, unavailable and semantic-review evidence separately and offers allowlisted repairs. AI-authored migration/repair previews use --performed-by agent --instruction SOURCE, carry an explicit nondeterminism warning and cannot be downgraded to deterministic provenance. Fixed plan application and correct semantic judgment remain distinct claims. General help works outside a repo; contextual help exposes effective choices and availability. Neither path runs detected target scripts.

Packet migrate accepts an explicit one-time batch mapping from provisional slice fields to versioned manifests/blocks, preserving source IDs/paths/body/hash history and warning about agent-selected mappings. Closed prerequisite archival rebases supported Stavel packet/work/decision references with provenance; unsafe authority changes or proof cycles refuse. Baseline upgrades use aligned migrate plans with --upgrade-baseline; ordinary package upgrades do not replace committed pins.

### Design review at each use

Use `packet read --input FILE` to compare historical evidence with
`designReview`. A blocked decision removes readiness. Inspect the blockers
before execution, PR readiness or packet closure. A closed historical packet can
remain readable. `check --input FILE` checks current eligibility too.
For recommended review a design selection remains sufficient. For required
review use an actual accepted design record. A caller's small-change assertion
cannot establish impact. A protected small-scope decision applies only to a
single design and single independent slice.

A TASK exception requires explicit `workflow.review.allowTaskException: true`
and a retrievable repository decision file. Supply its relative path as
`review.source` with kind `task-exception`. Preserve the reason, safeguards
and residual risk in that record. Keep private conversations out of it.
The exception satisfies only the design review obligation. Obtain plan
confirmation, execution authority, verification and final review separately.

For protected evaluation the trusted operator supplies the authenticated
`STAVEL_REVIEW_REQUESTER` and an absolute `STAVEL_REVIEW_AUTHORITY` JSON
file outside the candidate through the invoking process. The file has
`policy` and `grants`. The policy contains version 1, repository (canonical
absolute path), design, allowTaskException, eligible grantors and controls
(a nonempty map of protected relative files to exact SHA-256 values).
Include mandatory checks, tests, verifier inputs and scope definitions.
Use the verifier and settings from the protected base in a controlled runner.
The proposed tree is data. Local environment values cannot authenticate a
host or establish actual enforcement. Never give a candidate control over
this file, executable, caller identity or runner.

Each grant has a unique id, requester, grantor, rule `design-review`,
stage `DESIGN`, review kind, source and sha256, policy digest, subject,
UTC from and until (inclusive start, exclusive end), and revoked Boolean.
Task exceptions require workType task regardless of lifecycle mode.
They add task, owner (capability ID), statusFile (repository
relative JSON status or Markdown work file), reason, safeguards and
residualRisk. Design selection under required review needs impact `small`.
Use Stavel's sorted two-space JSON plus LF for the policy digest.
Run the no-write packet preview with the authority present and an empty
grants list to identify the subject. Independently verify the actual design,
rendered plan and scope before issuing any grant. The API's
`designReviewSubject` accepts the hydrated manifest and projected bytes.
A receipt pins the grant and subject. Replacement, expiry or revocation
requires requalification. On a verifier regression freeze progression,
restore the last verified evaluator separately and recheck. Use checked
rollback only against unchanged journal preconditions.

### Audience-safe navigation and owner discovery

Use `navigation --target PATH` for a read-only projection and
`check --navigation` for integrated diagnostics. Declare audience, owner
and kind. Each audience needs its own existing index.md ancestry and direct
parent listings, either handwritten or generated in mdcomposer index
regions. An intentional exclusion uses index.include false and an attributable
index.reason. Excluded content still receives link checks. Review Home, Up,
listings, template destinations and expanded imports across all roots.
Use `--instruction SOURCE --dry-run` to preflight a clean proposal. Review
the returned plan separately, save its plan object for checked apply, repeat
the preview and use journal rollback only if exact output hashes still match.
No bulk regeneration is implied. The docs command remains direct helper access.

Use `inspect --target PATH` with optional `--scope ID_OR_PATH` to see
capabilities, source revisions, role coverage, proposals and active gaps.
A documentation owner can bind a repository-relative manifest or an inline
declaration with schemaVersion 1, stable id, logical parent and maturity
(active or proposal). Supply activation evidence for active scope. Features
need a capability parent. Declare alternateRoots explicitly for separate
locations. Existing documents stay authoritative. Remote references with
authority and revision remain unverified offline. Gaps and package inventory
never establish delivery status. Restore only new bindings against the
reviewed preconditions to retract a mapping.

### Checked replacement of pending work

In builds exposing `packet supersede --input FILE`, use a configured capability
JSON or Markdown TASK in active implementation. The input names capabilityId, itemId, the
repository-relative predecessor manifest, source plan, dispositions (one id and
replacement per old slice) and candidate (versioned packet plan fields, substantial
true, retained sources, accepted design, stories false). Include the source plan
in candidate designs. Use a new identity under the same owner. Without impact review only planned, evidence-free
predecessors qualify. Historical reads remain available. A fresh selection
assigns no implicit credit.

For mixed outcomes provide impact with reviewer, rationale and revisions.
Identify each changed path, before and after hashes (null for absence),
classification, affected slice IDs and rationale. Use representation,
editorial, changed-contract, changed-mechanism or changed-trust-boundary.
Give each disposition an outcome (retained, pending, superseded or
requalification-required) and rationale. Require independent exact bytes
for lost proof via recoveries with source, original location, sha256 and
provenance. Preserve evidence only for qualified, unchanged obligations.
Missing proof needs fresh verification and a new decision. Supply a distinct
current design review. For later selections use nextPacketAuthorization
without replacing prior evidence.

For retained outcomes supply impact.reviewSource and impact.reviewSha256
for a separate, immutable JSON review of that scope. Use schemaVersion 1,
kind `successor-impact`, reviewer, rationale, predecessor, packetId,
planSha256, designSha256 and retained entries with id, replacement,
rationale and sliceSha256. Retain the original proof and current design
decision separately. The current design decision alone cannot establish
semantic review of earlier work.

A previously selected TASK with executionAuthorization needs a separately
authorized nextExecutionAuthorization in its existing work history. Bind
predecessor (manifest path), source (the new instruction), scope, plan and
designDecision (the latter two exact SHA-256 values) before recording
nextPacketAuthorization. Keep the original grant intact.

Preview without apply. The semantic mapping is agent-assisted and nondeterministic.
Review the exact proposed outputs, dependency graph, reviewed sources and warning.
Under actual authority, use work update to record packetAuthorization with digest
equal to successorSelection.request and source equal to the reviewed source path.
The record binds the decision. It does not authenticate a user. Preview again,
verify the same request and review the final tracker diff. Use the checked plan
dry-run before applying the saved plan. A changed request needs fresh review.

Schema 5 materializes and validates the candidate before publishing the tracker.
After interruption use migrate resume or rollback against the recorded journal.
Never delete a lock or repoint the tracker manually. Repeating the same selection
request after success yields zero changes. A new successor or a completed predecessor
needs separate qualification. Use compatible tools for all writers.

## IDEA capture

New default-profile repositories capture ideas in `docs/internal/ideas/`, selected by `documentation.ownershipRoots.ideas`. An explicit `workflow.ideas.directory` retains owner-relative placement and takes precedence. The selected work backend owns lifecycle state; legacy installations retain capability status authority. Existing records and request-ID retries retain their recorded paths unless explicitly migrated; package installation does not move them or upgrade a pinned baseline.

idea "short thought" captures and registers an original idea in an adopted repository. --input FILE supplies structured text/title/source/requestId/capabilityId/ownerId/contextPath instead; conflicting positional/file/flag values refuse. --capability and --owner resolve actual accepted mappings, --target overrides root detection, and --request-id makes retries preserve the original ID/bytes. Missing setup/input exits 2 without waiting under --json/--non-interactive. Successful capture or an unchanged retry exits 0; invalid/conflicting input exits 1.

Capture writes by default within that narrow explicit request. --preview returns its exact checked plan; --dry-run also preflights with zero target changes. Record and capability registration share one writer/journal, rather than leaving an unregistered draft after an interruption. Existing work commands read the result. IDEA records are recon documents rendered through the effective artifact.idea template/sections with a mandatory exact original-text identity block; capture does not accept a design, ask for stories or execute an idea.

Legacy work may use an explicitly selected registry/status route beneath .stavel-config, such as .stavel-config/work/index.json and .stavel-config/work/research.status.json. Only the exact validated work destinations are writable by capture; configuration inputs, their case aliases and unrelated files remain protected. Preview and dry-run do not create records or registration. A successful unchanged retry proves recognition of an existing identity; test a fresh capture through the actual command to verify creation.

An existing pinned baseline without documentation.ownershipRoots.ideas keeps owner-local placement. Select a shared root through a separate explicit configuration amendment; see the [shared-root migration procedure](../internal/dev/repository-migration.guide.md#select-a-shared-ideas-root-without-upgrading-the-baseline). Updating the package or managed skill does not apply that amendment.

## Selected local Git guards

Fresh aligned policy can select workflow.gitProtection: enabled, exact protectedBranches and hooksPath. Existing pinned policy is unchanged until explicit selection/upgrade. Init includes owned guard files and a checked local activation descriptor in saved previews; apply activates after successful file writes. No global/system Git settings, commits or pushes occur. Non-Git setup is reported pending; foreign hook managers and unsupported worktrees are preserved with concrete diagnostics.

pre-commit rejects protected-branch/detached-HEAD commits. pre-push checks every destination ref, including deletion and task-branch-to-main pushes. The installed standalone runtime requires Node but no global Stavel installation or network service. It fails closed for missing/invalid selected policy or owned assets; local bypass remains technically possible and is forbidden by the skill guidance.

hooks inspect reports actual policy/integrity/activation; hooks resume|rollback recover the private Git journal, with --preview or --dry-run for read-only preflight and --plan FILE for exact saved activation selection. Saved migration apply/resume/rollback/verify also account for activation. See the [guard guide](../internal/dev/git-guards.guide.md) for scope and limitations. Healthy bare init now returns already-initialized with zero questions/writes before consulting a transient session; concrete partial setup stays distinct from a missing installation.

Explicit controls amend the default refusals: hooks enable|disable requires exactly one of --local (private Git boolean) and --repo (committed policy through a checked plan). It applies by default; --preview/--dry-run preserves all target bytes. Neither removes hook files nor changes core.hooksPath or global configuration. Enabling committed policy does not clear a personal disable; inspection exposes both and effective enablement.

git -c stavel.allow=true commit|push supplies an exception for that invocation and its subprocesses, without a reason, wrapper or saved allowance. False supplies no exception and preserves configured policy; persisted local/global/system values do not grant an invocation exception. The runner reads command scope only, selects the last command-scoped value, accepts case-insensitive true/false and refuses other values. Integrity/setup refusals remain enforced. The next invocation has no exception unless explicitly selected again. Agent use requires explicit user exception/scope authority, never inferred from generic delivery permission.


## Optional lint and workflow capture

`stavel lint --target PATH` runs the enabled registered tools using resolved policy. `lint --staged` selects staged additions/modifications and refuses selected files whose working bytes differ from the index. It never changes lifecycle state. `lint baseline --instruction SOURCE` previews explicit debt capture; add `--tighten` to refuse new/worsened debt, and `--apply` only for the reviewed selected write. Ordinary lint never rewrites allowances. Tools remain optional and can be disabled through rules or omitted through supported check amendments.

`stavel task --input FILE [--preview|--dry-run]` accepts IDEA capture fields plus required `outcome` and a nonempty `acceptance` string array. It registers planned actionable work and a draft internal recon under the selected tasks home. It does not start implementation. `task promote --input FILE [--apply]` takes capabilityId, itemId, outcome, acceptance and source; it preserves the original idea ID, source bytes and capture identity while changing its work type and creating the task document. Without `--apply`, promotion only returns a hash-checked plan.

Use `tracking discover --local` to inspect task routes without dispatch. Supply `--input FILE` with workflow and audience for a different selection. `tracking compare --input FILE` reads a named destination through a qualified host or an explicitly selected, hash-pinned manual page. The standalone CLI has no provisioned provider host. Review coverage and matches before using a comparison digest. `tracking import --input FILE` previews reviewed local decisions. Retain reviewedAt in the input and pass the independently approved preview digest with `--apply --approve DIGEST`. An interrupted import requires the original approval digest on `migrate resume` or `migrate rollback` with the target and journal. These commands do not create remote issues.

`tracking prepare --input FILE` accepts workflow (`idea`/`task`), title, text and requestId. It reports unanswered policy separately from explicitly disabled, or renders the selected editable issue template. `workflow.issueTracking.idea` and `.task` independently select enabled, provider, project and optional repository template. Preparation makes no network requests. Legacy `createTrackedIssue` can return a matching completed receipt. It refuses fresh submissions. Preserve pending claims for checked reconciliation. Keep provider credentials outside the repository.

New submissions require a trusted IssueExportHost with exclusive durable writer custody. The standalone CLI reports an unavailable writer. Never interpret a configured destination as an active host. Only github.com issue identities are qualified here. The CLI invocation below describes a host-mediated session. Equivalent library operations are previewIssueExport, reserveIssueExport, prepareIssueExport, applyIssueExport and recoverIssueExport.

1. Use `tracking export --input selection.json --preview` for a scoped comparison and reservation digest. Include workflow, destination, audience, owner, workId, title, body, source and mode (delegated or manual). An explicit manual route needs a reviewed hash-pinned inventory.
2. After review use `tracking reserve --input selection.json --apply --approve DIGEST`. Keep the operation ID. Prepare with `tracking prepare --operation ID --apply` or supply a batch file with an operations array instead of --operation.
3. Review the final marked payloads, destination, writer, principal and disclosure. Pass that preparation digest to `tracking apply --input batch.json --apply --approve DIGEST`. Each row needs independent permission. Partial batches exit 1. Inspect each row, including any unattempted work.
4. Use `tracking recover --operation ID --preview` for retained receipts. Supply `--input evidence.json` for independently verifiable local evidence or explicitly authorized fresh verification. Apply only the recovery digest with `--apply --approve DIGEST`. Recovery can confirm a prior effect or repair a link. It never submits. On uncertain outcome preserve the claim. Do not resend, replace the writer or delete the remote issue.

`tracking references --input FILE [--apply]` prepares an existing comment-metadata Markdown amendment from path, references, source and optional field (default externalIssues). Each reference has provider, id, HTTP(S) url and optional relationship. The local work tracker remains a repository path. Unknown metadata/body bytes are retained; reserved lifecycle fields and credential-bearing URLs refuse. The caller supplies the field mapping explicitly. Use `work associate` for a managed work source's externalIssues or configured legacy field. This applies before the first managed link as well.

Through the skill, PHILOSOPHY and TASK are case-insensitive postures. PHILOSOPHY updates the relevant philosophy and indexes; it does not automatically implement the changed policy.

## Unified 0.4.0 policy boundary

Every repository capability resolves the canonical `.stavel-config/stavel.config.json` topics and selected pinned profiles. Independent `stavel.lint.json` is retired and refuses instead of shadowing effective rule selection. Lint is a typed view of this same resolver, and check uses its same policy/ratchet result once. Configuration-only entries may omit baseline and scaffolding; no rule is implicitly enabled. Captured debt is referenced operational state, not embedded standing policy. Newly registered rules remain disabled for existing pins.

New full adoption pins default@4. It adds architecture-diagram, backend-design, ui-design, accessibility-plan and help-documentation to the default kinds. Prior pins and local allowlists remain unchanged. Review any missing kind before rendering in an existing repository. Guard recommendations use existing accepted policy, local remote HEAD, unambiguous primary-branch evidence or explicit selection; the current task branch is not assumed to be a default. An inconclusive branch requires explicit protectedBranches or disabling guards. Existing foreign hooks remain a conflict, with no silent replacement. Source/profile/skill/baseline updates remain separate explicit operations.
