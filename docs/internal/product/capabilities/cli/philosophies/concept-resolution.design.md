# Engineering concepts and selective philosophy updates

<!-- mdcomposer:meta
title: "Engineering concepts and selective philosophy updates"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

This [foundation](../../../contracts/framework/engineering-foundation.design.md) proposal
preserves the [pack requirements](philosophy-packs.requirements.md) for offline integrity
and explicit acquisition. It extends the [pack design](philosophy-packs.design.md) for
[repository subdirectories #20](https://github.com/worklogiq/stavel/issues/20) and
[selective adoption #21](https://github.com/worklogiq/stavel/issues/21). All examples are
proposed. Concept resolution works without packs, network access, native tracking or an agent.

## Starting contract

The [operator guide](../../../../dev/philosophy-packs.guide.md) and 0.4.0 command help
describe local inspect, explicit Git acquisition, adopt, update, offline status, resume and
rollback. In src/philosophies, philosophy-source.service.ts requires the explicit Git root
and verifies blobs. The v1 manifest has document IDs, subjects, applicability, supporting
documents and optional configuration profiles. A lock entry shares one document revision
and manifest across selections. Profiles can already retain independent pins.
Selection migration preserves removed content. None of these gives independent document
updates by concept.

In src/planning, philosophy-adoption.service.ts and catalog-assets.service.ts can suppress
bundled philosophy assets as a group when a pack governs. A narrow pack can therefore leave
a CLI without its specific service rules. Conversely a dense web of supporting links can
pull the entire corpus into a source cache. Neither the file count nor successful composition
establishes which rules actually apply (F32).

## Concept contract

A concept names an engineering question. A subject is a publisher's unit of maintained
guidance. A binding identifies the answer for a scope. Keep definitions in a versioned public
catalog plus declared extensions in existing configuration or selected manifests. Keep
selection and overrides in the [repository configuration](../../../contracts/configuration/repository-configuration.design.md).
Use the same resolver for built-in guidance, local conventions and external packs.

Proposed registration. Evaluate the trigger against configured, declared, observed and
explicitly requested surfaces, including before the first edit.

```json
{
  "id": "backend.api",
  "version": 1,
  "question": "What service contract, error behavior and trust boundaries must callers rely on?",
  "aliases": ["api.backend"],
  "when": {"surface": "service-api"},
  "requires": ["architecture", "testing"],
  "recommends": ["observability"],
  "related": ["ui.frontend"]
}
```

Reserve lowercase dotted public IDs and single names. Team extensions use a publisher
namespace such as custom.org.example.audit with an explicit owner. Reject duplicate IDs,
shadowing, ambiguous aliases, redirect loops and unsupported major definitions. Record
definition version separately from content and pack version. Preserve historical IDs.
A deprecated alias resolves with a diagnostic to one compatible successor. A split,
semantic change or withdrawn answer needs reviewed rebinding. Never guess by filename.

### Mapping current public guidance

Names below refer to the [existing philosophy index](../../../../philosophies/index.md)
and portable asset catalog. Candidate pack subjects illustrate coverage declarations,
not a claim that any publisher supplies a complete set.

| Concept IDs | Starting authority and example subject | Coverage to check |
| --- | --- | --- |
| ownership, product.intent, architecture | Capability ownership, product intent and architecture. A boundaries subject can contribute to all three. | Actual ownership, dependencies, mechanisms and product constraints |
| naming, code.quality, code.standards | Code quality with the selected naming policy. Readability and conventions subjects. | Documentation and source naming remain separate. Language rules need precise scoped supplements. |
| backend.api, data.persistence | Architecture and data and persistence. Service-contract and schema subjects. | API compatibility, migrations and rollback may need specialist guidance. |
| security, security.authorization, privacy | Security and privacy. Identity and data-handling subjects. | Concrete permission checks, retention and disclosure rules |
| testing, verification | Verification plus applicable test placement and CLI service obligations. Test strategy subject. | Local stavel-testing is not a portable default. Resolve stack-specific test standards explicitly. |
| accessibility, ui.frontend, cli | Interfaces and accessibility, CLI tools. Interaction and command subjects. | A shared accessibility rule cannot supply all UI or CLI behavior. |
| documentation, observability, tooling, collaboration | Documentation, observability, tooling and AI collaboration. Diagnostics and authoring subjects. | Relevant audiences, operational signals and actual agent use |
| infrastructure, distribution, release | Delivery and infrastructure plus tooling. Packaging and release subjects. | Resolve dependency provenance, distribution rights and release controls separately. |

### Deterministic selection

1. Resolve the effective scope, owner, stage, applicable policy, explicit choices and pins.
   Resolve the governing role for each scope even when filtering to one ordinary subject.
   Combine configured surface rules with observed entrypoints, dependencies, affected files
   and declared capability boundaries. Include [authoritative proposed surfaces](../../../contracts/configuration/engineering-context.design.md#requested-surfaces-before-the-first-edit)
   before any edits. Map service-api to backend.api and browser-ui to ui.frontend and
   accessibility. An omission conflicting with a new trigger stays visible and unchanged.
   Sort by stable ID and canonical scope. Include the
   catalog, rule versions and observations in the input digest. Agent suggestions retain
   reasons as candidates. They cannot suppress mandatory matches.
2. Add baseline and triggered obligations before any display filter. Expand only mandatory
   prerequisites to a fixed point. Reject mandatory cycles and incompatible version ranges.
   A required but disabled dependency stays disabled and blocks its dependent claim until a
   compatible answer or authorized policy change resolves it. Recommendations prompt advice.
   Related reading never activates a discipline. Select enforcement profiles separately.
3. Inherit repository answers into narrower scopes according to the common precedence rules.
   Require one effective answer per concept and scope, separate from the governing role. It can comprise several
   attributed sections with explicit roles and order. Allow nonconflicting supplements and
   reviewed, bounded exceptions. Preserve replaced sources as provenance. A competing
   normative source needs an explicit resolution. A broken explicit replacement never
   falls back silently. Present uncovered required concepts before adopting a pack and offer
   eligible public or local answers individually.
4. Verify each document and unique heading in its actual revision. Return canonical path,
   section or full-text access, source identity, effective content hash, trigger chain,
   exclusions and unresolved conflicts. Hashes detect drift. Reviewers determine whether
   wording conflicts or an answer preserves the required mechanism. Recompute on scope
   change and the final diff, including affected consumers of shared code. Incomplete
   inventory means unknown coverage. Affected approvals become stale on material change.

For a foreign monorepo, an example fragment of effective bindings in packages/api is:

```json
{
  "backend.api": ["engineering/standards.md#http"],
  "code.quality": ["engineering/standards.md#quality"],
  "code.standards": ["engineering/standards.md#conventions"],
  "testing": ["CONTRIBUTING.md#tests", "packages/api/README.md#contract-tests"]
}
```

The service inherits the root test policy and adds contract tests. The second section
cannot waive a required suite. For “design this backend API” the proposed resolver adds
architecture and testing even if the agent filters the view to backend.api. A protected endpoint
also selects security.authorization, personal data selects privacy, and schema changes
select data.persistence. An unrelated packages/web UI and packages/tool CLI stay outside
this request. Changing the web client later adds its ui.frontend and accessibility rules
without imposing them on the service. A missing contract-tests heading blocks that answer,
even if another package has a heading with the same name. Bind existing headings in place.
No pack conversion or copying into a second canonical document is necessary.

## Governing philosophy

A governing philosophy is the semantic role `governing` on an existing philosophy
binding. It expresses the overarching engineering intent that applicable subordinate
philosophies, architectural decisions and implementation choices must advance.
A subject answers a particular engineering question. Its answer can be technically
satisfied yet defeat that intent. Evaluate both. A governing binding is independent
of subject membership, related reading and enforcement profiles.

Use the existing scoped philosophy selection, source locators, approvals and locks.
The role introduces no new document kind, authority registry or execution gate of
its own. It operates within the philosophy level of the
[constitution](../../../../process/development-constitution.policy.md#2-authority-is-explicit).
Keep higher instructions, accepted policy, required mechanisms, authorization and
mandatory safeguards intact. A finding against any of these demands owner review.
An agent cannot settle it by choosing whichever text seems more pragmatic.

### Binding and resolution

Proposed versioned binding fragment for the [local proposal](../../../../philosophies/stavel-governing.philosophy.md).
This illustrates the data model without configuring or accepting the proposal.

```json
{
  "schemaVersion":1, "id":"stavel.intent", "role":"governing",
  "scope":"repository", "relation":"bind",
  "source":{"kind":"local","ref":"docs/internal/philosophies/stavel-governing.philosophy.md#governing-intent"},
  "disposition":"proposed"
}
```

Use an existing pack subject at a verified lock revision, a local document or an
unambiguous existing section. Read governing context and qualifications beyond the
heading where material. A pack can advertise a governing candidate. Only explicit
selection of that binding or an accepted profile declaring it establishes intent.
Never select from a filename, package installation, discovery order or publisher
identity. No Stavel or WorkLogiq fallback. Older packs and unconfigured repositories
remain usable. Preserve unknown new fields on round trip or refuse an unsafe write.

1. Resolve the applicable declared scope ancestry and accepted selections before
   subject expansion. A parent applies over its declared descendants. Within that
   coverage, no child entry preserves the inherited binding and reports its origin.
   An explicit `inherit` names the expected parent. A `bind` establishes a root
   only where no inherited authority applies. A `refine` names one parent and a
   scoped addition, retaining the ancestor's constraints by reference. A product can
   refine a repository which inherits an organizational pack. A narrower scope never
   cancels a parent by omission. Outside declared coverage resolve independently.
2. Require stable IDs, one acyclic lineage and verified revisions for every operative
   source and decision. Deduplicate identical inherited identities only. Reject
   ambiguous headings, missing parents, cycles, competing roots or refinements and
   stale selections. Explicitly review semantic compatibility against the parent.
   A known contradiction stays a finding even if the graph is valid. Resolve through
   an attributable scoped amendment from the affected authorities naming the competing
   revisions and surviving binding. Preserve displaced evidence. No last-writer wins.
3. Emit one effective head per scope with the ordered source chain and its digest.
   The head represents the whole chain, never just the leaf text. Derive a
   `governedBy` edge from each applicable subject binding to this head at resolution
   time. Associate affected decisions and implementation evidence with the same
   scoped revision through existing context references. No backpatch to every source.
   Resolve cross-product changes per scope. Report incompatible demands on shared
   behavior to both owners instead of merging them into a synthetic philosophy.
4. Return `unconfigured` with no head when no choice applies. Show unaccepted
   proposals separately. No penalty for absence unless an independent accepted rule
   explicitly requires a binding. A selected but unavailable, stale or conflicting
   source has an explicit diagnostic and no verified effective result. Keep the last
   good observation as history. Do not silently drop an invalid refinement or substitute
   another source. Report the affected obligations and withhold unsupported alignment
   claims under the existing [context rules](../../../contracts/configuration/engineering-context.design.md#governing-context).

### Authoring and review

For each newly authored philosophy explain the behavior or outcome protected, the
failure modes, how it advances the governing intent, applicability and limits, the
cost of compliance, where judgment and proportionality matter and how to verify the
result. The governing text explains its intended outcome directly. Where none is
configured, reason from local aims and acknowledge the absence without inventing
authority. A concise rationale and an observable counterexample may answer several
questions. Accept existing equivalent prose or precise references. Reuse the
[philosophy template](../../../../templates/design/philosophy.template.md) and
existing review rather than requiring new headings, per-file metadata or rewrites.

Mechanical checks establish linkage, coverage and freshness. Independent review
tests whether the relationship is justified, including both insufficient rigor and
avoidable cost. Record a conflict with the governing and subordinate sources,
affected decision, actual evidence and owner action. Retain both authorities while
resolving it. Never infer semantic agreement merely from a valid edge.

## Sources and composition

Separate the verified repository root from the pack root. Omission means repository root,
including existing v1 receipts. A proposed request fragment for one source follows.
The source identity also records the trusted provider instance. The example uses a
synthetic immutable revision. The tests document in the example pack covers testing.

```json
{
  "source": {
    "repository": "example/standards",
    "ref": "main",
    "revision": "1111111111111111111111111111111111111111",
    "directory": "packs/base"
  },
  "selections": [{"id": "tests", "target": "engineering/testing.md"}]
}
```

Use --source-root for the repository and --pack-dir packs/base for the corresponding CLI
selection. The sibling packs/services at the same commit can supply a second pack with its
own ID. Each must contain exactly one directly named philosophy-pack.json. Never search
other directories to repair missing or ambiguous manifests. Validate each exact-case
POSIX segment, Git tree entry and resolved filesystem path. Refuse absolute, drive, UNC,
dot or parent segments, separator tricks, case or normalization aliases, symlinks,
junctions, submodules and escapes. Verify every declared input against its blob at the
immutable revision, with the directory prepended exactly once. Reject dirty selected bytes,
unknown schema, duplicate destinations, undeclared imports and excessive expansion.
Changing source instance, repository, directory or pack identity requires explicit source
migration even when bytes match.

Extend the manifest with versioned subject coverage, compatible concept versions,
dependencies, attribution and distribution terms, plus named selection profiles.
A selection profile references subject IDs and exclusions. Today's configuration profiles
continue to supply separately reviewed settings. No profile grants execution authority.
Retain a v1 reader. Map document IDs to subject units with reviewed coverage where ambiguous.
A supporting file can be required for a link or import without making its rules operative.
Cache only the allowed composition closure. Resolve links to selected canonical targets.
For omitted topics retain reviewed, clearly informational references or fix the source.
Refuse a selection that cannot preserve required text, resolve links or respect rights.
Do not turn all supporting documents into mandatory concepts.

### Markdown boundary

Stavel's package.json pins the public mdcomposer 0.2.0 development dependency. Its API
already includes planCompose, inspectImportRegions, metadata parsing and validation,
headings, link extraction and rebasing. Current philosophy-composition.service.ts stages
bounded inputs, uses include and embed with target mappings and verifies plan sources.
Keep those mechanisms. Stavel specifies selection, non-Markdown manifests, trust,
metadata policy, lock and recovery. Use mdcomposer for Markdown syntax, managed edits,
composition, links and index previews. Require a qualified format-aware operation
before offering unsupported edits.

The [0.2.0 source guide](https://github.com/worklogiq/mdcomposer/blob/07e4d33bc45a5f7b5e2364148059612666bf29e4/docs/public/sources.guide.md)
and source exports describe explicit Markdown acquisition, exact paths, lock and offline
replay. Upstream exports planAcquisition. [Dependency adoption](../../../contracts/distribution/dependency-snapshots.contract.md)
leaves Stavel's own philosophy transport unchanged. Preserve Git verification
of the manifest, source paths and approved revisions. Changing transport needs
its own qualification of trust, selection and receipts.

Stage the approved sources in isolated paths keyed by their full identities. Consume
only declarative data. Never run publisher scripts, follow arbitrary links, hydrate
remote images or use credentials discovered in a document. Require separate approval for
acquisition, restricted source access and adoption. Apply size, count, depth and audience
limits before composing. Treat diagnostics and intermediate content as sensitive.

The publisher owns normative text. The consumer owns selection, supplements and exceptions.
The composed local document is the reading authority. Give each inherited unit one identified
managed region with its source and digest, leaving authored text outside. Preserve examples,
reasoning, code blocks and stack constraints. Review exact rendered changes, including
link rebasing and metadata. When an independent update would change a retained region,
require a reviewed wider selection. Never summarize away a conflicting rule.

## Selective updates and recovery

Use a versioned extension to .stavel-config/philosophies.lock.json. Deduplicate immutable
source records by provider, repository, commit, canonical directory, pack ID, version
and manifest hash. Each selected subject points to its exact source, document path,
content and support hashes, concept bindings, target, managed region hashes and composition
inputs. Pin selection profiles and enforcement profiles independently. Keep the moving
update channel in policy. Preserve legacy cache locations and receipts. A checked upgrade
can project a shared v1 revision into identical per-subject pins without recomposition.
Old writers must refuse unknown versions.

```mermaid
flowchart LR
    L[Local pins and composed sources] --> I[Verify integrity]
    I --> R[Offline resolution]
    I --> D[Compare selected subjects]
    U[Explicit upstream observation] --> D
    D --> P[Review exact changes]
    P --> V[Recheck inputs and authority]
    V --> J[Journal checked application]
    J --> I
    J -->|Interrupted| H[Resume or roll back]
    H --> I
```

Example lock projection. A and B represent complete immutable source records at different
commits in packs/base. Hash labels abbreviate full digests. The reviewed selection maps
testing to tests, naming to names and architecture to boundaries.

| Subject | Before | Candidate upstream | After updating only testing |
| --- | --- | --- | --- |
| tests | A / t1 | B / t2 | B / t2 |
| names | A / n1 | B / n2 | A / n1 |
| boundaries | A / b1 | B / b2 | A / b1 |
| CLI enforcement profile | A / p1 | B / p2 | A / p1 |

Proposed extensions to the existing philosophy commands follow. The first is offline.
The second requires explicit permission for upstream discovery. The last reads a reviewed
request with packRoot, source including directory and immutable revision, and selections.

```text
stavel philosophies status --json
stavel philosophies status --upstream --json
stavel philosophies update --input selected.json --only testing --preview
```

Check compatibility in both directions. If retained b1 or p1 requires tests v1,
refuse t2 even when t2 accepts b1. Recompute affected confirmations and reviews
against changed operative guidance. Do not assume the previous selection was valid
merely because each file still matches its own hash.

The proposed update --only testing uses a unique concept-to-subject binding. Expand and
show the actual units before approval. Refuse ambiguous providers or a shared document that
would silently advance unselected guidance. If t2 requires architecture v2 and b1 supplies
only v1, hold the update. Offer a compatible testing revision or a separately reviewed
expansion. If t2 links to b1, verify the target heading there. A link introduced only in
b2 cannot justify upgrading b1 implicitly. Retain older immutable support files where
needed. Mixed selection costs cache space but makes this guarantee testable.

| Operation | Authority, effects and failure handling |
| --- | --- |
| inspect and status | Inspect local sources or verify accepted lock, cache and managed regions offline. Report authored changes separately. An intact lock does not prove current provenance or upstream freshness. |
| Explicit upstream comparison | Resolve only authorized channels. Report changed, added, renamed, removed, unavailable or unknown alongside local integrity. Unavailable upstream leaves verified local guidance usable. Explicit acquisition may populate a separately authorized external cache. Never silently update a consumer. |
| adopt or update preview | Pin candidates. Show scope, source switches, reasons, dependencies, exclusions, exact text, examples, paths, checks, links, effects on local amendments and downgrade risk. New optional subjects stay unselected. Honor existing exclusions. Refuse immutable version reuse with changed bytes. A moving profile cannot expand the accepted selection. |
| Selection migration | Require explicit old-to-new identity for a rename. Preserve content and history on removal through reviewed detachment, classify retained guidance and check dependents. Disappearance upstream does not delete a local document. Reject ambiguous ownership and unsupported retargeting. |
| Apply and verify | Revalidate reviewed digest, pinned sources, policy, lock, target preimages, inventory and authority under writer exclusion. Apply cache, composed files, indexes, policy and lock through the existing checked journal. Verify offline resolution and repeat preview against the same inputs. Restore or re-preview on drift. |
| Interrupted application | Block affected readiness while unresolved. Use philosophies resume or rollback with the exact journal. Require expected intermediate hashes, preserve unrelated edits, refuse divergent changes and retain recovery evidence. A completed release downgrade is a new reviewed change. |

Keep unchanged authored supplements byte-for-byte. Re-preview if an author edits after
review. If a managed region changed locally, preserve the diff, recover the pinned source
and let the owner extract additions or approve a source change before reapplying.
A cache checksum alone cannot authenticate a replaced lock. Review source trust and
policy changes outside the change's own authority.

## Public distribution and example profiles

The [selected export](../../../contracts/framework/engineering-foundation.design.md#accepted-design-decisions)
uses a dedicated public pack with clean history, independent release identity and
offline verified artifacts. Exporting from a private monorepo subdirectory can simplify
internal maintenance but requires an explicit rights and disclosure review on every
export. It does not make the private origin available to public clients. Publish only
approved reproducible exports to the public pack. Never change
private repository visibility. Require redistribution rights, license and attribution,
reviewed dependency closure, checks for private links and examples, reproducible bytes,
version, immutable revision and hashes. Record approved metadata and link transformations.
Keep restricted provenance and supplements outside public outputs.

The proposed --worklogiq-defaults preset resolves to the same visible selection contract
as any other publisher. Without a profile select the complete approved public corpus,
including examples and standards, with the full lifecycle required. Apply the
[activation and evidence gates](../../../contracts/configuration/engineering-context.design.md#preset-activation-and-evidence)
before reporting effective enforcement. Never approximate it with
generic summaries. If the public release or required offline inputs are unavailable,
report the missing source. Independent generic adoption remains available.

For example, a synthetic publisher can expose this selection in an init preview. Its
common and cli profiles point to subject IDs in the same manifest. The omission belongs
to the consumer. A reviewed public preset expands to these same inspectable choices.

```json
{
  "pack": "example.standards",
  "version": "1.2.0",
  "selectionProfile": "cli",
  "inherits": ["common"],
  "include": ["commands", "packaging"],
  "omit": ["browser"],
  "enforcementProfiles": ["service-tests"]
}
```

Reject cyclic inheritance and unknown entries. Compute membership by union of the selected
profile and inherited IDs, apply explicit omissions, then check required coverage.
Only an explicitly selected enforcement profile can change check configuration.

### Same CLI content with different enforcement

Proposed expanded previews on the same fresh engineering baseline. Both select the
same approved WorkLogiq release at symbolic pin W1. The cli selection expands common
plus the CLI subjects below. The rows show the effective delta from baseline.

| Input | Selection and explicit omissions | Enforcement profiles | Effect |
| --- | --- | --- | --- |
| `stavel init --worklogiq-defaults --profile cli --preview` | WorkLogiq@W1, common + cli, omit hosted service, browser and database | `worklogiq.full-lifecycle` selected by preset | Require design, plan, strict execution, review and closure. Activation depends on verified mechanisms. |
| Team selects WorkLogiq@W1 and cli content alone in init answers | common + cli, omit hosted service, browser and database | [] | Inherit general warnings. Existing stronger controls remain in force. |

Show resolved subject IDs, hashes and omitted IDs with reasons in both previews.
Equal content hashes need different policy digests here. The preset selects the named
enforcement profile explicitly. A missing profile blocks preset readiness. With W1
present but the confirmation verifier missing, selection and configuration can succeed.
Activation fails. The preview must identify the missing verifier and prior policy. Selecting
text alone cannot activate checks, hooks or tracking. A profile omission removes
content only and cannot waive a triggered obligation.

All named profiles select the same common ownership, product intent, architecture,
naming, quality, standards, documentation, lifecycle, testing, provenance and relevant
security principles. Subject IDs point to the same approved text in every profile.

| Profile | Add to common | Omit absent a real surface |
| --- | --- | --- |
| application | Backend API, persistence, authorization, privacy, frontend, accessibility, observability and deployment | CLI interaction |
| backend | Service contracts, data, authorization, privacy, operational diagnostics and release | Browser and frontend |
| cli | Library interfaces, errors, packaging, distribution and release, plus CLI behavior when a command ships | Hosted service, browser and database |
| marketing | Public content rights, frontend, accessibility, performance and deployment | Transaction processing and database |

A later UI addition reopens applicability and previews UI guidance. Preserve deliberate
omissions, report missing prerequisites and require explicit amendment before expanding
selection. Local supplements may strengthen a profile. Conflicting relaxations require
the governing exception process. Reusable selection behavior requires no curated pack.

## Acceptance challenges

These are proposed verification cases, independent of the current installation.

- **F25 and F28.** With all locked hashes intact, seed an index pointing at a still-existing
  obsolete cache and an overview claiming the prior release is current. Compare current
  links and declared provenance against each pin, distinguish dated history and flag stale
  authority. Generate current references from the lock to composed targets. Do not force
  a valid older profile pin forward. Review narrative layout claims against real entrypoints.
- **F32.** Adopt a densely cross-linked pack without CLI coverage into a public CLI fixture.
  Verify the missing answer, preserve selected public CLI rules and omit unrelated browser
  enforcement. Repeat with entirely local headings and with an agent omitting a required
  dependency. Compare the same scope and digest through the installed CLI and skill.
- **F33.** A profile still requiring native stories conflicts with retirement. Hold activation
  for reviewed upstream text and profile revisions or an authorized local resolution.
  Preserve historical examples. Accept a five-field source with filename-derived kind
  only under an explicit unambiguous equivalent mapping. Refuse contradictory declarations.
  Compare consumer pins separately after the publisher changes.
- **#20 and #21.** Use sibling packs and a legacy root receipt on Windows and POSIX.
  Refuse traversal, forged blobs, link escapes and conflicting providers. Update tests
  while preserving naming, architecture, profile bytes, local additions, exclusions
  and unrelated files. Exercise interrupted writes, concurrent edits, offline recovery,
  malformed nested imports and an empty repeat preview. Compare exact managed bytes and
  attribution with an independently reviewed source. Success requires both structural
  integrity and semantic review.
