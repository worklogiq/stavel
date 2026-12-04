# Inspection module decomposition and debt reduction

<!-- mdcomposer:meta
title: "Inspection module decomposition and debt reduction"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

Source: user:2026-12-03:lint-config-ratchet-prettier. This AI-assisted decomposition is nondeterministic; review its diff and evidence. It follows the parent's initial local lint-debt capture, so tightening can demonstrate actual debt reduction rather than accepting moved violations.

The former 646-line decisions implementation is now a compatibility facade with six collaborators under src/inspection: manifest validation, repository evidence inspection, answer normalization/validation, question applicability, question/alignment resolution and the canonical ScanProgress type. The five existing operations and the public type remain exported from src/decisions.service.ts. Shared Inspection, AnswersDocument and configuration contracts keep their existing owners.

Every new file is below 500 physical lines and 120 columns: the largest is questions.service.ts at 317 lines; the widest new source line is 118 columns. Eleven inherited long messages were wrapped with value-preserving concatenation. No exclusion, baseline, severity, limit or required mechanism was changed. The original facade's length/width debt is consequently removable by the parent's explicit tighten operation; this component did not edit that baseline.

TypeScript no-emit checking and targeted Prettier checking passed. The existing decisions suite passed nine cases with zero failures and its existing Windows permission case skipped. Those cases preserve read-only package evidence, taxonomy/follow-up discovery, explicit policy reconciliation, progress, disappearing-file diagnostics and ignored working-tree handling. The facade test owner remains unchanged.

Independent old/new bundles produced identical results or refusal names/messages in 46 comparisons across absent and real working trees, default/mapped/augmented taxonomy, conditional tooling, free-text conventions, conflicting answers, expansion, manifest reads and inspection. Nine of ten declaration outputs are identical under canonical esbuild transformation, including the erased interface. The remaining getQuestions output differs only in the equivalent template/concatenation form of the module-configuration prompt; all four module branches are included in the differential comparisons. No assertion, timeout, output field or refusal was relaxed.

Detailed before-source, split inventory, canonical comparisons, differential results and focused test log are retained under .stavel/runtime/inspection-refactor. Integrated build, explicit baseline tightening, selected lint and full-suite evidence remain with the parent delivery owner.
