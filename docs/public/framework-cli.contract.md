# Framework CLI contract

<!-- mdcomposer:meta
title: "Framework CLI contract"
kind: "contract"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-09"
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

The executable is stavel. From a built checkout use node dist/stavel.cli.cjs; an exported skill uses node scripts/stavel.cli.cjs. The package identity is @worklogiq/stavel; install version 0.3.0 from npm or use a built checkout or local package artifact for testing. The Markdown framework needs no runtime. Use Node satisfying the package's declared range for the tools and each command's --help for the current options.

The selected runtime uses its own complete package or standalone skill assets. An incomplete installation refuses; it does not borrow framework data/version from the caller's checkout or working directory. An explicit --source-root selects a deliberate complete source where the command supports that option. Running the global command does not implicitly switch to a project's dependency.

## Local philosophy packs

`stavel philosophies inspect --source-root PATH [--id DOCUMENT_ID] [--json]` validates an explicit local `philosophy-pack.json` and its declared Markdown source/support closure. It reads offline and returns the manifest, selected stable IDs and SHA-256 identities; it performs no writes, network acquisition, installation, adoption or semantic reconciliation. Unknown fields, unsupported schema, unsafe paths, missing/undeclared closure and invalid references refuse. Selection does not bypass validation of the manifest.

`stavel philosophies adopt|update --target PATH --input FILE` defaults to a checked, no-target-write preview. The request contains `packRoot`, `source: {repository, ref, revision}`, explicit `selections: [{id, target, template?}]`, `alignment: {confirmed, instruction}` and optional `semanticReviews: [{id, target, sha256, source}]`. Unknown request fields refuse. The explicit external local Git checkout, selected ref and immutable revision must agree with exact source bytes. The declared repository name is not proof of remote ownership. No network acquisition occurs.

First adoption templates contain exactly one standalone `<!-- stavel:philosophy-source -->` marker. Existing unmanaged policy and affected local exceptions produce concrete `review-required` proposals and exit 2 without an apply-ready plan. Acceptance binds each exact proposal digest to its review source and reports agent-assisted provenance. No whole legacy policy is automatically appended as local additions. Managed body/pointer edits, replaced immutable versions and unreviewed downgrades refuse. `--allow-downgrade` explicitly permits the latter version direction. Selection addition/removal/retargeting requires a separate preservation migration and currently refuses.

Ordinary preview stdout is the raw `MigrationPlan`, suitable for saving outside the target and applying through `stavel apply --plan FILE`. `--apply` delegates directly to the checked migration applicator; `--apply --dry-run` preflights without target writes. `--preview` conflicts with `--apply`. Source/cache/configuration/context/target identities are sealed into the plan; later saved apply requires no source checkout or network. Exact authored bytes outside the owned import envelope remain consumer-owned.

`stavel philosophies status --target PATH [--json]` reports offline local pinned integrity. `not-adopted` and `intact` exit 0; `modified` and `invalid` exit 1 with path diagnostics. It neither writes nor checks upstream freshness or semantic fidelity. `stavel philosophies resume|rollback --target PATH --journal RELATIVE_PATH` explicitly mutates through the existing checksum-bound recovery engine, refusing intervening edits. Feature recovery accepts journals containing a philosophy lock transition; other migration journals use `migrate` recovery. Recovery has no dry-run flag.

The optional `philosophies` configuration topic expresses desired source/ref and canonical selections without acquiring or accepting them. `stavel init --with FILE` uses the same bounded request reader and adopter, composing checked pack effects into its repository child under projected configuration before existing all-child preflight. It omits new generic philosophy seeds for the selected reference, preserves prior accepted policy, refuses reserved instruction/framework targets, and excludes pack-owned envelopes/cache/lock from framework full-file ownership. Concrete reconciliation proposals exit 2 before either repository or skill writes. Retained compound previews remain offline-capable and use existing repository/skill recovery. Init does not update an already adopted source implicitly.

Explicit `--acquire --repository OWNER/REPO --ref REF --cache-root PATH` contacts Git with existing authentication and writes an external source cache; optional `--remote` selects a credential-free HTTPS, SSH or local Git transport. This flag is available on philosophy inspect/adopt/update, refuses `--dry-run`, and never implicitly runs during ordinary inspection/status. It fetches one shallow ref, validates the manifest and materializes only bounded declared Markdown from immutable blobs, without checkout, source scripts or dependency installation. Git servers lacking blob filtering can transport additional objects; the materialized closure limit is not an object-stream bound. Acquisition rejects unsafe refs, credentials in URLs, source symlinks/submodules and cache junctions. Returned local cache/source identities reuse the existing planner and work offline afterward.

Without `--input`, adoption/update accept `--source-root`, `--repository`, `--ref`, `--revision`, `--instruction`, optional comma-separated `--select ID=TARGET` with an explicit authored `--template FILE`, and `--profiles ID,ID`. Acquisition flags can replace local source/revision. Update may reuse accepted document targets; profile-only first adoption requires no authored document. Structured input remains available for full selections, preservation migrations and exact semantic-review receipts. Input and direct selection/source flags conflict. Configuration pins and skill refresh retain their independent meanings; release-archive acquisition is outside this interface.

Update-only `profilesOnly: true` or `--profiles-only` changes explicitly selected profile pins while retaining all accepted written-document IDs, targets, source identity, content hashes and current bytes. Omitted `profiles` on an ordinary document update retains existing enforcement pins. Profile changes require applicable exact reviews and independent immutable-version/downgrade checks. These distinct choices preserve independent document and enforcement update lifecycles.

Stavel uses stavel.config.json, .stavel.json and .stavel/journals. Installation manifests and plans identify product: stavel; journal recovery validates its embedded plan. Old branded installations and predecessor plans without Stavel's product identity are refused without writing. There are no predecessor command aliases or automatic legacy migration route.

## Inspection, questions and alignment

inspect --target PATH [--track existing] reads repository evidence. questions --target PATH [--track existing] [--answers FILE] returns applicable unresolved questions. These operations do not create target files. The agent uses host Q&A or grouped conversation, gathers all applicable answers and aligns the complete selection before generation.

Answers contain an answers object and alignment with confirmed true and an actual instruction reference. Explicit useDefaults selects the presented defaults, while mappings, configuration and history record scoped decisions. Do not fabricate alignment or infer it from elapsed time.

## Planning and application

plan --target PATH --name NAME --track greenfield|existing|research --mode bootstrap|adopt|migrate --answers FILE [--framework-path REL] emits a complete JSON plan to stdout. Keep planning/answer files outside the target until application. apply --plan FILE [--target PATH] [--dry-run] preflights containment, source hashes and conflicts; it never blindly overwrites differing content. verify --plan FILE verifies the planned result.

Bootstrap creates a selected default setup. Adoption preserves accepted local conventions and owners. Migration transforms selected conventions through concrete mappings. Existing root instructions are preserved, with typed companion routing pending real root links.

## Migration recovery

migrate plan and migrate apply expose the corresponding migration operations. migrate resume|rollback --target PATH --journal FILE use recorded operations and hashes. Preflight refusal occurs before writes; filesystem failures during application may leave partial state. Resume and rollback verify journal state and refuse to overwrite intervening user changes. Metadata conversion preserves approval/completion evidence and separate execution status.

## Checking and export

check --target PATH [--framework-path REL] checks documents, actual routing, selected naming/metadata/audience/archive policies and applicable configured rules. Report notes, skipped or unavailable checks and known failures separately. Structural success does not accept a document, prove behavior or certify an agent's reasoning.

export-skill --output PATH [--dry-run] creates SKILL.md, host UI metadata, the runnable script, canonical portable assets, version/license/provenance and recorded hashes. Export scope comes from the asset catalog; this package's filled profile, requirements, design and implementation history are excluded. The artifact must work after relocation without this checkout or an implicit npm download.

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

## Agent workflow help and story setup

CLI help explains the distinct [agent workflows](../internal/process/prompts/index.md). The skill uses that help and selected prompt. DESIGN produces design docs, PLAN generates execution slices and selected stories, and EXECUTE implements ready scope using STRICT MODE; these names do not add feature-execution CLI subcommands. EXPERIMENT includes learning/POCs and VIBE combines applicable activities with philosophy fidelity.

New defaults use ask-when-relevant: offer story generation when coordination benefits warrant it, without interrupting small defects or minor VIBE iterations. Explicit ask preserves the legacy unresolved per-PLAN question; always and never retain their meaning. Existing external stories and settled choices are reused. Lean adoption selects the story template on demand or resolves it offline from the complete distribution; repository-owned copies/custom overrides remain authoritative. Custom overrides must exist and declare kind: template. Selecting policy/template does not generate feature stories or external issues. See [story configuration](../internal/dev/story-workflow.guide.md).

## Exit and side-effect boundaries

Success is exit 0. Expected refusals/check errors return nonzero with actionable diagnostics. Dry-runs use the same preflight and create no target directories or journals. Generation does not install target packages, execute application code, invoke Git, contact AI services or deploy infrastructure. Package distribution can involve downloads; installed exported tools remain self-contained.

## Guided configuration, work and delivery commands

Bare init and doctor discover a unique project boundary and ask when scope is ambiguous; --target overrides discovery. Terminal prompts and agent/headless JSON share question, resolution and preview engines. --json and --non-interactive never wait; new guided flows return 2 for unresolved input, 1 for failure/refusal, and 0 for successful requested scope. --preview and --dry-run never mutate target records; the latter also preflights. Existing explicit name+answers init automation remains supported; its --preview also never writes.

### Combined repository and selected-skill initialization

Every init route prepares the repository through the same guided initialization owner. New lean defaults establish a local profile/product overview, canonical philosophies/policies, taxonomy navigation and nine customizable core templates. Native tracking activates on demand; ordinary setup creates no work registry/status records merely to enable engineering workflows. Existing selected legacy installations retain their registry and accepted policy. Explicit --name plus --answers is compatibility automation and applies its aligned operation by default unless --preview/--dry-run is selected. Other headless preparation requires --apply to mutate. A retained init --plan FILE applies its exact compound preview by default; --preview/--dry-run remains read-only.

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

Configuration resolves through config explain, using a committed pinned .stavel-config entrypoint or supported root config. Two homes conflict. --configuration-home directory with an explicitly aligned migrate plan converts root configuration, preserving local choices. Work list/create/update/migrate/apply/recover uses the selected backend: legacy-json retains capability status and pointer-only registry; markdown discovers explicit versioned native records under configured roots. New lean profiles select Markdown with on-demand participation. Previews bind policy, contributing source hashes and discovery inventories; an intervening new Markdown record invalidates a preview. Work schema/authority upgrades are explicit; existing legacy authority cannot silently become an empty Markdown report.

Markdown-native capture owns original intent and stable identity. A linked execution plan becomes the delivery authority; slices own results and progress is derived. Optional coordination does not duplicate slice completion. Architecture, infrastructure, tooling and concepts can own work without a fictitious capability. Reports remain transient human/JSON views. Existing external story/assignment authority can remain external while repository design and execution records own technical intent and evidence.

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

An agent may invoke supported deterministic writers without `--performed-by agent`. That flag denotes AI-authored semantic transformation, not caller identity. Ordinary work create/update/migrate/apply/recover retain the provenance refusal for that flag; it does not expose a general semantic repair workflow. Archive uses the shared migration provenance boundary and, when explicitly selected as agent-assisted, requires its instruction and emits/persists the nondeterminism warning. `doctor --repair` remains allowlisted mechanical repair, not arbitrary record rewriting.

## Readable work status

stavel status prints a concise read-only summary of the configured work registry: total/open/completed/cancelled counts, open initiatives, and open ideas. Each open item shows its capability-qualified ID, declared status, phase, mode, implementation status, next action, blockers and repository-relative record/tracker/status-source paths. Completed and cancelled items are counted but omitted from the open lists. Other selected status values remain open; a closed phase or checked execution list does not cause inferred completion.

stavel status --json returns the full source-backed work report plus summary and configuration-source hashes, including completed/cancelled records and source provenance. --target overrides root discovery; --scope resolves declared scoped configuration, including its selected registry. --registry can explicitly select a repository-relative registry. The command does not scan unrelated repositories or write a second status index.

Status never asks questions or runs configured scripts. Ambiguous automatic scope returns input-required with candidate roots and exits 2; use --target. Valid empty work is successful and distinct from a missing registry or invalid/unavailable owner source, which exits 1. Readable schema-1 records are shown with migration-needed findings and exit 0; status does not migrate them. Malformed configuration refuses. --preview and --dry-run have the same read-only effects; mutation flags such as --apply refuse. No files, directories, caches, receipts, locks or journals are created.

The summary reports declared source state, not independent verification of progress or completion. Use the linked records and their evidence when assessing actual readiness.

## Delivery artifacts and diagnosis

`stavel --version` (or `-v`) prints the installed package version. `help --target PATH` prints readable contextual guidance; add `--json` for its structured capability/configuration catalog. Saved adoption/migration plans and their recovery journals are bound to the original folder. The optional apply `--target` validates that folder and cannot retarget a plan; create a new plan for another repository.

Inspection and questions inventory tracked plus untracked nonignored working-tree files through read-only Git when available. Non-Git targets use the iterative walker and built-in exclusions. `--progress` writes scan counts to stderr while stdout remains parseable JSON. Disappearing inputs and filesystem failures identify their paths. Checks use the same repository inventory. `check --managed-only` requires an adoption manifest and scopes document/file-located policy findings to manifest-owned files while retaining required framework structure, routing and integrity checks; full-repository checks remain the default.

Artifacts list/plan uses stable family/section/question IDs, selected owner paths and editable repository templates. Packet plan/read/update/close/archive/vibe manages delivery documents; --input supplies structured API fields. Packet identities/design/dependency pins are versioned; slice execution blocks own results. Complete transitions require actual result/check/review sources and run packaged checks in the CLI. close validates recorded closure and runs diagnosis; it grants no external action. VIBE checkpoints preserve meaningful decisions/outcomes/phase/handoff without a packet per tiny edit.

New profiles select workflow.packets.referenceMode versioned. The execution plan owns its bounded slice/dependency table; the packet manifest retains unique integrity/ownership inputs rather than persisting a second graph. Named evidence sections inside execution records use standalone markers `<!-- stavel:evidence CHECK_ID -->` and `<!-- /stavel:evidence CHECK_ID -->`. References use `record.md#stavel-evidence=CHECK_ID`; exact body bytes are hashed outside that body. Duplicate/nested/missing sections and altered sealed content refuse. Retain failures, remediation, actual acceptance and review; hashing proves identity rather than truth. Later edits outside sealed evidence remain possible, and amendments append new identities instead of rewriting used proof.

Historical committed sources use verified full Git revision/blob identity plus content SHA-256. Uncommitted or unavailable inputs can be retained as deduplicated exact-byte objects under .stavel-config/evidence/sha256 through checked plans; reads never create them. Missing Git history without retained fallback is unavailable evidence. Legacy packets retain original whole-file semantics and hashes until a supported explicit migration. New effect-plan versions bind inventory and historical-reference preconditions so older tools refuse unsupported guarantees.

Doctor reports mechanical, unavailable and semantic-review evidence separately and offers allowlisted repairs. AI-authored migration/repair previews use --performed-by agent --instruction SOURCE, carry an explicit nondeterminism warning and cannot be downgraded to deterministic provenance. Fixed plan application and correct semantic judgment remain distinct claims. General help works outside a repo; contextual help exposes effective choices and availability. Neither path runs detected target scripts.

Packet migrate accepts an explicit one-time batch mapping from provisional slice fields to versioned manifests/blocks, preserving source IDs/paths/body/hash history and warning about agent-selected mappings. Closed prerequisite archival rebases supported Stavel packet/work/decision references with provenance; unsafe authority changes or proof cycles refuse. Baseline upgrades use aligned migrate plans with --upgrade-baseline; ordinary package upgrades do not replace committed pins.

## IDEA capture

New default-profile repositories capture ideas in `docs/internal/ideas/`, selected by `documentation.ownershipRoots.ideas`. An explicit `workflow.ideas.directory` retains owner-relative placement and takes precedence. The selected work backend owns lifecycle state; legacy installations retain capability status authority. Existing records and request-ID retries retain their recorded paths unless explicitly migrated; package installation does not move them or upgrade a pinned baseline.

idea "short thought" captures and registers an original idea in an adopted repository. --input FILE supplies structured text/title/source/requestId/capabilityId/ownerId/contextPath instead; conflicting positional/file/flag values refuse. --capability and --owner resolve actual accepted mappings, --target overrides root detection, and --request-id makes retries preserve the original ID/bytes. Missing setup/input exits 2 without waiting under --json/--non-interactive. Successful capture or an unchanged retry exits 0; invalid/conflicting input exits 1.

Capture writes by default within that narrow explicit request. --preview returns its exact checked plan; --dry-run also preflights with zero target changes. Record and capability registration share one writer/journal, rather than leaving an unregistered draft after an interruption. Existing work commands read the result. IDEA records are recon documents rendered through the effective artifact.idea template/sections with a mandatory exact original-text identity block; capture does not accept a design, ask for stories or execute an idea.

Legacy work may use an explicitly selected registry/status route beneath .stavel-config, such as .stavel-config/work/index.json and .stavel-config/work/research.status.json. Only the exact validated work destinations are writable by capture; configuration inputs, their case aliases and unrelated files remain protected. Preview and dry-run do not create records or registration. A successful unchanged retry proves recognition of an existing identity; test a fresh capture through the actual command to verify creation.

An existing pinned baseline without documentation.ownershipRoots.ideas keeps owner-local placement. Select a shared root through a separate explicit configuration amendment; see the [shared-root migration procedure](../internal/dev/repository-migration.guide.md#select-a-shared-ideas-root-without-upgrading-the-baseline). Updating the package or managed skill does not apply that amendment.

## Selected local Git guards

Fresh aligned policy can select workflow.gitProtection: enabled, exact protectedBranches and hooksPath. Existing pinned policy is unchanged until explicit selection/upgrade. Init includes owned guard files and a checked local activation descriptor in saved previews; apply activates after successful file writes. No global/system Git settings, commits or pushes occur. Non-Git setup is reported pending; foreign hook managers and unsupported worktrees are preserved with concrete diagnostics.

pre-commit rejects protected-branch/detached-HEAD commits. pre-push checks every destination ref, including deletion and task-branch-to-main pushes. The installed standalone runtime requires Node but no global Stavel installation or network service. It fails closed for missing/invalid selected policy or owned assets; local bypass remains technically possible and is forbidden by the skill guidance.

hooks inspect reports actual policy/integrity/activation; hooks resume|rollback recover the private Git journal, with --dry-run for read-only preflight and --plan FILE for exact saved activation selection. Saved migration apply/resume/rollback/verify also account for activation. See the [guard guide](../internal/dev/git-guards.guide.md) for scope and limitations. Healthy bare init now returns already-initialized with zero questions/writes before consulting a transient session; concrete partial setup stays distinct from a missing installation.

Explicit controls amend the default refusals: hooks enable|disable requires exactly one of --local (private Git boolean) and --repo (committed policy through a checked plan). It applies by default; --preview/--dry-run preserves all target bytes. Neither removes hook files nor changes core.hooksPath or global configuration. Enabling committed policy does not clear a personal disable; inspection exposes both and effective enablement.

git -c stavel.allow=true commit|push supplies an exception for that invocation and its subprocesses, without a reason, wrapper or saved allowance. False supplies no exception and preserves configured policy; persisted local/global/system values do not grant an invocation exception. The runner reads command scope only, selects the last command-scoped value, accepts case-insensitive true/false and refuses other values. Integrity/setup refusals remain enforced. The next invocation has no exception unless explicitly selected again. Agent use requires explicit user exception/scope authority, never inferred from generic delivery permission.


## Optional lint and workflow capture

`stavel lint --target PATH` runs the enabled registered tools using resolved policy. `lint --staged` selects staged additions/modifications and refuses selected files whose working bytes differ from the index. It never changes lifecycle state. `lint baseline --instruction SOURCE` previews explicit debt capture; add `--tighten` to refuse new/worsened debt, and `--apply` only for the reviewed selected write. Ordinary lint never rewrites allowances. Tools remain optional and can be disabled through rules or omitted through supported check amendments.

`stavel task --input FILE [--preview|--dry-run]` accepts IDEA capture fields plus required `outcome` and a nonempty `acceptance` string array. It registers planned actionable work and a draft internal recon under the selected tasks home. It does not start implementation. `task promote --input FILE [--apply]` takes capabilityId, itemId, outcome, acceptance and source; it preserves the original idea ID, source bytes and capture identity while changing its work type and creating the task document. Without `--apply`, promotion only returns a hash-checked plan.

`tracking prepare --input FILE` accepts workflow (`idea`/`task`), title, text and requestId. It reports unanswered policy separately from explicitly disabled, or renders the selected editable issue template. `workflow.issueTracking.idea` and `.task` independently select enabled, provider, project and optional repository template. Preparation makes no network requests. The library `createTrackedIssue` requires explicit scoped authorization and a host/provider transport. Its receipt prevents completed or uncertain requests from being blindly replayed; a pending outcome needs provider reconciliation. No provider credentials belong in documentation.

`tracking references --input FILE [--apply]` prepares an existing comment-metadata Markdown amendment from path, references, source and optional field (default externalIssues). Each reference has provider, id, HTTP(S) url and optional relationship. The local work tracker remains a repository path. Unknown metadata/body bytes are retained; reserved lifecycle fields and credential-bearing URLs refuse. The caller supplies the field mapping explicitly.

Through the skill, PHILOSOPHY and TASK are case-insensitive postures. PHILOSOPHY updates the relevant philosophy and indexes; it does not automatically implement the changed policy.

## Unified 0.4.0 policy boundary

Every repository capability resolves the canonical `.stavel-config/stavel.config.json` topics and selected pinned profiles. Independent `stavel.lint.json` is retired and refuses instead of shadowing effective rule selection. Lint is a typed view of this same resolver, and check uses its same policy/ratchet result once. Configuration-only entries may omit baseline and scaffolding; no rule is implicitly enabled. Captured debt is referenced operational state, not embedded standing policy. Newly registered rules remain disabled for existing pins.

Recommended full adoption pins default@3. Guard recommendations use existing accepted policy, local remote HEAD, unambiguous primary-branch evidence or explicit selection; the current task branch is not assumed to be a default. An inconclusive branch requires explicit protectedBranches or disabling guards. Existing foreign hooks remain a conflict, with no silent replacement. Source/profile/skill/baseline updates remain separate explicit operations.
