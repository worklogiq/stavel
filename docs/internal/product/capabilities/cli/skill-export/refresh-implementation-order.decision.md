# Qualify refresh mechanics independently of host acceptance

<!-- mdcomposer:meta
title: "Qualify refresh mechanics independently of host acceptance"
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-01
acceptance: "execution-coordinator:2026-12-01:continued-authorized-execution"
-->

The user's continuing execution request prompted independent review of unnecessary scheduling dependencies. The [implementation scheduling decision](../../skill/guided-workflows/release-implementation-scheduling.decision.md) separates actual API/CLI consumption from host acceptance without removing required checks. INIT-00 (archived; see historical context) is now actually complete, based on completed managed core and real command/preservation/recovery evidence.

The six skill-04 checks exercise managed refresh/removal mechanics, ownership, preserving recovery, package/runtime retention and read-only behavior. They do not require an AI model invocation before those operations can be verified. Replace skill-04's implementation dependency on the incomplete skill-03 host endpoint with completed skill-02 and completed release-init-integration/INIT-00. Add skill-03 explicitly beside skill-04 as a skill-05 prerequisite, retaining actual host acceptance before final managed-delivery/release qualification. Do not record incomplete hosts as completed evidence.

All existing checks, canonical states/evidence and pinned designs remain unchanged. The checked amendment binds the actual completed INIT-00 canonical path/hash, refreshes the derived tracker, records the old/new edges and preserves original schedule history. The mapping is agent-assisted and requires explicit warning, source provenance, projected packet validation, actual-root dry-run and independent integration review.

Freshness diagnosis remains the selected skills inspect operation and eventual init assessment. General help explains these interfaces and global status retains its source-backed work responsibility; neither acquires hidden updates or an implicit scan of every agent home. Verification must distinguish actual freshness findings from help text and work status, rather than claiming those commands read host receipts. This clarifies the existing selected surfaces without inventing a new command or dropping a required preservation check.

This decision changes execution ordering only. It grants no real-home replacement, host download, external issue, Git or publication authority and closes no unverified host acceptance.

## Historical context (archived)

- [INIT-00](../../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/init-00.execution-slice.md)
