# Capability declarations and derived readiness

<!-- mdcomposer:meta
title: "Capability declarations and derived readiness"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
-->

Proposed amendment to the [foundation](engineering-foundation.design.md). A capability
answers what an identifiable part of the product promises. An import package, navigation
entry, presenting module, journey and delivery initiative can all cross that boundary.
The current artifact owner map knows roles and canonical paths. The current selector in
src/artifact/artifact-catalog.service.ts can remove unselected roles before a preview.
Neither can establish sufficient coverage. An owner declaration makes the binding reviewable
even when no execution packet or native work exists.

## Declaration contract

For an aligned new owner select product/capabilities/exports/capability.manifest.json
relative to the internal home. This illustrative version 1 document uses repository-relative
paths, case-sensitive stable IDs and explicit heading fragments. It describes a service
whose downloads require authorization. User-visible documentation has yet to be bound.

For a requested change evaluate [proposed surfaces](../configuration/engineering-context.design.md#requested-surfaces-before-the-first-edit)
alongside this declaration before rendering. A first dashboard reopens the UI exclusion
and triggers accessibility even in a clean checkout. Keep the declaration intact until
a separately authorized amendment. Removing the request cannot erase observed UI work.

```json
{
  "schemaVersion": 1,
  "id": "exports",
  "parent": "reports",
  "maturity": "active",
  "surfaces": ["service-api", "protected-data"],
  "owns": ["packages/api/src/exports"],
  "features": [{"id":"exports.csv","parent":"exports","home":"docs/internal/product/capabilities/exports/csv"}],
  "roles": {
    "product": {"owner":"reports","ref":"docs/internal/product/reports.product.md#exports"},
    "requirements": {"ref":"docs/internal/product/capabilities/exports/exports.requirements.md"},
    "design": {"ref":"docs/internal/product/capabilities/exports/exports.design.md"},
    "test-plan": {"ref":"docs/internal/product/capabilities/exports/exports.design.md#verification"},
    "backend": {"ref":"docs/internal/product/capabilities/exports/exports.design.md#http"},
    "authorization": {"owner":"access","ref":"docs/internal/product/contracts/access/rules.contract.md#downloads"},
    "security": {"ref":"docs/internal/product/capabilities/exports/exports.design.md#threats"},
    "privacy": {"ref":"docs/internal/product/capabilities/exports/exports.design.md#retention"}
  },
  "applicability": {
    "ui":{"state":"inapplicable","reason":"No rendered client","source":"decision/client-boundary"}
  },
  "workRefs":["TASK-103"],
  "deliveries":[]
}
```

The example assumes registered reports and access owners and a resolved decision reference.
The CSV feature inherits the capability's reviewed roles only for explicitly covered
behavior. Resolve feature-specific differences and triggers, propagate gaps to the
capability and affected consumers and reject unbound feature behavior. No sibling can
borrow that coverage by proximity. The four core role keys designate semantic obligations, independent of artifact IDs and
file suffixes. A declaration may be partial. Omitting a binding produces a visible gap.
Use the same schema for an inline entry under the existing taxonomy owner mapping where
the team already maintains owners. Select one authority per ID, either an explicit manifest
locator or that inline entry. Project existing owner and canonical artifact fields into the
same model without writing them. Compare duplicate definitions and refuse competing sources,
even if a file happens to be newer. Unknown major versions cannot be written or certify readiness.

| Source | Owns | Does not establish |
| --- | --- | --- |
| Taxonomy and workflow topics | Roots, role aliases, scopes, trigger rules, waiver authority and mapping selection | Coverage by proximity |
| Capability declaration | Stable identity, parent, maturity, owned surfaces, feature links and role bindings | Mutable progress or authorization |
| Document metadata and content | Attribution, disposition, accepted meaning, sections and amendments | Delivery completion |
| Native work or selected external record | Current outcome, acceptance amendments, relationships and remaining scope | A substitute for the design |
| Delivery packet and proof | Exact selected revisions, approved scope, transitions and observations | A current source of product ownership |
| Context result | Derived states, coverage, freshness and next legitimate action | Editable completion or a second registry |

Work and delivery references are optional discovery hints. Join inverse owner references
from work and packet records as well. Resolve an unqualified ID only inside one unambiguous
work namespace. Verify backlinks and report stale hints without creating or overriding work.
Use registered external references with authority and immutable revision. Unavailable
evidence is unverifiable. Keep proposals visible but separate from active capability gaps.
Activation requires a sourced decision. Discovery of actual shipped behavior behind a
proposal or placeholder prompts review and prevents an unqualified completeness claim.

## Binding in place

A compact library can bind all four roles to different headings of one maintained file.
A team using modules can bind an API capability to an existing flat design while mapping a
module as presentation, a journey as an ordered interaction and an edge as an integration.
A shared service contract has one topic owner and several consumers. Separate stable IDs
distinguish a package that exposes three capabilities from a capability split over packages.
Source patterns can overlap intentionally through declared participation. An unexplained
overlap returns all candidates. Never silently pick the first directory.

Validate unique IDs and aliases across configured products, acyclic logical parents, distinct
features and exactly one accountable parent per feature. Resolve canonical references within
approved roots, reject absolute/traversal paths, links or junction escapes, duplicate anchors,
case or normalization aliases, ambiguous owners and overlapping writes. A shared section
needs one authority and explicit consumers. For an approved sibling home such as
product/features/csv, require an explicit alternate root mapping, the same product, the
exports capability parent and collision checks against every mapped destination. The
current containment rule cannot create arbitrary siblings. A product parent alone fails.
Preview a mapping change preserving the physical home. Never move content to fix a guess.

## Obligation closure before rendering

Resolve the active engineering profile, each owner and its ancestors, contracts, decisions,
changed paths and declared surfaces. Compute required roles and section prerequisites to a
fixed point before applying authoring filters. Refuse unsupported cycles. For every specialist
group record triggered, inapplicable with evidence, or unresolved. A negative declaration
contradicted by a changed client becomes a conflict. A selected role may be satisfied by an
accepted section with the right semantic scope. A disabled renderer cannot erase a requirement.

| Obligation | Trigger and evidence of coverage |
| --- | --- |
| Product intent, requirements, design, test plan | Every active engineering capability. Identify users and limits, positive and negative outcomes, mechanisms and an independent verification method. Explicit inheritance may satisfy product intent. |
| Architecture diagram | Multiple actors, asynchronous flow or non-obvious trust boundary. A reviewed inline diagram with readable explanation or linked diagram and equivalent accessible description can suffice. |
| Backend/API and persistence | Service contract, errors and compatibility for endpoints. Schema, retention, concurrency and rollback for durable writes. |
| UI and accessibility | Interaction states, keyboard behavior, alternatives and assistive checks for a changed user experience. Assess accessibility of nonvisual output too. |
| Authorization, security and privacy | Actor/action matrix for protected operations. Assess trust, misuse, disclosure, consent and data handling for affected boundaries. |
| Observability and operations | Long-lived services or failure-sensitive jobs require useful non-sensitive diagnostics, recovery, monitoring and operational ownership. |
| Help, public material and documentation impact | CLI or user behavior needs discoverability. Published surfaces need audience-appropriate instructions. Every change records affected docs or evidence for no change. |

For example, a team can require product-level role team.data-use on personal-data exports,
bound to its existing disclosure document. Require section team.retention, dependent on
privacy and the access matrix. Register its trigger, supported section aliases, applicability,
owner and review authority in existing artifact definitions and amendments. A request to
render only backend design still returns the disclosure gap and all unresolved triggers.
A permitted waiver for a temporary internal preview names the exact section, equivalent
control, decision, accountable approver, affected revision and expiry. It expires on public
exposure or changed scope. It cannot waive a forbidden security rule or manufacture approval.

## Derived result

Compute separate location (missing, present or inherited), quality (placeholder, contradictory,
unverifiable or substantiated), disposition (draft or accepted with authority), applicability
and freshness. Keep all reasons. A bare scaffold, unrelated descendant, correct filename or
reviewed template cannot demonstrate a behavioral guarantee. Verify references and required
sections mechanically. Require attributable review of substance and negative cases. Report
incomplete scans separately. A green authoring preview is never a readiness verdict.

Proposed abbreviated output for the declaration above after the other specialist decisions
have been reviewed. Digests in examples are symbolic. A changed design invalidates its
dependent reviews without altering historical approval.

```json
{
  "id": "exports",
  "revision": "R2",
  "inputsDigest": "D2",
  "intentRef": "request:103/1",
  "roles": {"product":"inherited","requirements":"present","design":"stale","test-plan":"present","public-docs":"missing"},
  "status": {
    "design":"stale","planning":"absent","implementation":"not-started",
    "verification":"not-checked","review":"not-checked","closure":"open",
    "blockingReasons":["design changed since R1","public-docs unresolved"],
    "nextAction":"Resolve the public documentation obligation and review the changed design"
  }
}
```

Bind the digest to normalized effective settings, declaration and alias versions, resolved
owners, scoped source identities, sections and dependencies, acceptance, current guidance,
the [resolved request](../configuration/engineering-context.design.md#worked-backend-request) and proposed surfaces,
work evidence, delivery pins and review scope. Exclude generated status itself. Include
exact source hashes separately for mutation preconditions. A changed shared contract
invalidates dependent decisions. A purely navigational change still needs impact
classification before bounded reuse. Show the edge and both revisions. Preserve unrelated
evidence and report unknown when impact cannot be bounded.

Once coverage and required review are established, design can be ready with no plan.
A current sufficient plan establishes planning only. Derive implementation from the
observed outcome and packet, verification from current results, review from findings and
required approvals, closure from reconciled criteria and an authorized transition. Show
partial or blocked work by delivery scope, never infer global completion from one release.
An edited status cache or complete flag is ignored and flagged. Recompute via
[context](../configuration/engineering-context.design.md) after correcting the source.
