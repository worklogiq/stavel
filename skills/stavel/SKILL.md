---
name: stavel
description: Apply Stavel's repository-native engineering and development-management workflows, including adoption, planning, strict execution, project management, and packaged tools. Use when the user requests Stavel or an adopted repository routes work through it.
---

# Stavel

Invoke this skill in Claude Code with `/stavel` followed by the request. In Codex, use `$stavel`, or select `@stavel` in clients that expose skill mentions. These are host skill invocations; shell commands use `stavel <command>`. Keep the native skill name `stavel` rather than installing a second slash-command copy.

Start with the target's actual root instructions, local project profile, owning task documents and current work. Preserve accepted requirements, required mechanisms and existing authorization. Read only relevant references.

In an exported skill the generic documents are under assets/framework/docs/internal and the runnable command is node scripts/stavel.cli.cjs. In the source checkout build/export the complete skill first; the source SKILL.md alone is not a standalone installation.

Repository references beginning `stavel://framework/` resolve offline inside the selected complete distribution's `assets/framework/` tree, preserving any heading fragment. Read that packaged source; do not treat the reference as an Internet URL or write a personal installation path into repository documents. The CLI validates registered framework references against the selected distribution. Repository-owned philosophy, policy and customized templates remain local authority.

When an engineering reference is explicitly selected, inspect its actual philosophies and enforcement before adapting target policy. Preserve applicable normative detail and mechanism boundaries; generic Stavel guidance is a starting point, not a competing hierarchy. Reconcile reference topics into one coherent local philosophy authority, replacing overlapping defaults deliberately rather than appending duplicate policies. Explain project-specific adaptations and retain concise source/revision provenance; do not create mandatory per-file patches, diffs or JSON adaptation ledgers. Keep technology-specific guidance applicable without imposing unrelated stack choices. Warn visibly before AI-authored semantic migration/repair mappings, and verify actual resulting documentation and behavior rather than declaring source fidelity from file counts.

Read and write reference text with explicit UTF-8 handling. Check resulting prose for genuine source corruption as well as shell decoding errors; reconstruct clear intent only when supported, otherwise surface the ambiguity. After adaptation, verify every claimed local enforcement/configuration path against the target, distinguish reference implementation paths as provenance, and remove publisher-specific current-state narratives from local policy. Run actual checks and review representative normative content; a structurally valid copy can still be unreadable or name the wrong authority.

- New project: read assets/framework/docs/internal/dev/bootstrap.guide.md and greenfield.guide.md.
- Existing project, retain conventions: read assets/framework/docs/internal/dev/framework-adoption.guide.md and existing-system.guide.md.
- Convert conventions: read assets/framework/docs/internal/dev/repository-migration.guide.md.
- Historical context: read assets/framework/docs/internal/dev/repository-history.guide.md.
- Questions and project choices: read assets/framework/docs/internal/dev/agent-questions.guide.md and the packaged decision catalog.
- Implementation/review: follow the adopted repository's actual mode prompts, requirements and verification owners.
- Managed skill installation/refresh: read assets/framework/docs/public/skill-installation.guide.md.

For an explicitly selected upgrade, npm install --global @worklogiq/stavel@latest updates the CLI package; stavel update then refreshes saved managed skill selections from that executing distribution. Both stavel update and stavel skills update use the same complete-bundle operation. They do not install another npm package, change a project dependency, migrate repository governance or prove a running host reloaded the skill. Preserve conflicts, user additions, source/scope selection and recovery; use preview/dry-run when requested. Do not refresh the real installed skill without actual task authorization.

Stavel provides engineering governance and native project management; using its tracking storage is optional when authoritative external or existing repository context suffices. Accept external stories, requirements, designs, plans and implementations at the relevant workflow entrypoint without requiring duplicate native records. Recommend the complete applicable lifecycle for substantial work.

Before implementation, establish a proportionate PLAN and then EXECUTE in STRICT MODE, including within VIBE or direct STRICT use. Assess sufficient existing plans instead of recreating them. Preserve governing intent and defining mechanisms; material conflicts return affected work to DESIGN/PLAN before resuming. Small changes can plan concisely without a formal packet. Verification is required even without a separate REVIEW invocation. CLOSE uses the REVIEW closure/handoff guidance and applicable checked operations; it does not grant external permissions.

After code changes in STRICT, EXECUTE or VIBE, read and use the Response format section in `assets/framework/docs/internal/process/prompts/strict.prompt.md`, including unfinished work and handoffs. It starts with STATUS and reports changed files, outcomes, governing docs, actual checks, boundaries, tracking, remaining work and next action. Keep the fields concise; requirements-only discussion can remain conversational. Report actual evidence and mark absent tracking not applicable rather than inventing records or verification.

For help, run the packaged node scripts/stavel.cli.cjs help and explain its workflow summary using the host's supported invocation. For a requested mode read assets/framework/docs/internal/process/prompts/index.md and only the relevant prompt. DESIGN produces design documents; PLAN prepares execution; EXECUTE implements with STRICT MODE. EXPERIMENT includes learning/POCs; VIBE combines the activities with contemporaneous records and philosophy fidelity. Stories may enter EXPLORE/DESIGN or emerge from PLAN, as chosen per task or repository.

PHILOSOPHY (case-insensitive) updates the relevant philosophy and indexes under the PHILOSOPHY prompt. TASK captures actionable intent under the TASK prompt, preserving identity when promoting an idea. These workflows honor repository policy and actual user authorization.

An explicitly selected engineering reference takes precedence over generic starting philosophies. Inspect its actual guidance and enforcement, preserve applicable detail and normative strength with necessary adaptations, and establish one coherent local philosophy authority with concise source provenance. Do not create a competing generic hierarchy or default per-file adaptation ledgers.

For IDEA/TASK external tracking, read assets/framework/docs/internal/dev/issue-tracking.guide.md. Ask on first use unless already answered; explicit disabled settles the choice. Local shell capture stays local. Review the separate draft and require scoped authorization before a host transport creates an issue; preserve uncertain receipts rather than retrying creation blindly.

IDEA captures a quick thought through the packaged idea command, preserving original text/source in the selected native backend. Markdown-native capture activates on demand under the actual configured owner, including architecture, infrastructure, concepts or tooling; legacy capability-owned work retains its accepted behavior. Use a request ID for retries, resolve real owner ambiguity, and return the ID/link without a story/design questionnaire or implementation. Read the IDEA prompt; native activation is not permission to bootstrap missing repository configuration silently.

Selected Git guards are installed through init's checked preview and owned local activation. Never bypass a protection refusal with --no-verify, alternate hooks configuration or another Git invocation. Use a task branch; chat text does not create a hook exception. Preserve foreign hooks and diagnose incomplete activation rather than claiming protection is installed.

Users can explicitly select packaged hooks enable/disable --local or --repo and native git -c stavel.allow=true|false controls described in assets/framework/docs/internal/dev/git-guards.guide.md. An agent must have an explicit user instruction for that exception and scope; general commit/push permission or a blocked task is insufficient. Report the selected control. Only the command creates a hook allowance; do not infer one from conversation or use it to silently weaken repository policy.

Before choosing document destinations, inspect product surfaces, command entrypoints and modules for capability/feature ownership. Apply clear existing choices; propose missing owners and ask only about material boundary ambiguity. Give meaningful features local design/decision homes and shared services one contract owner; do not mirror every source file into a product feature. For this work read assets/framework/docs/internal/philosophies/capability-ownership.philosophy.md; for CLI changes also read assets/framework/docs/internal/philosophies/cli-tools.philosophy.md and the target's local service/test conventions.

Inspect facts before asking questions. Use the host Q&A capability when available; otherwise group numbered open questions in conversation and gather all applicable answers. Ask documentation and source naming separately. For typed documents the identifier can use the selected case while the document type stays kebab-case. Prior explicit user instructions count as answers. Align the complete selected configuration before generating any target files; silence is not agreement.

For PLAN story outputs, read assets/framework/docs/internal/dev/story-workflow.guide.md. New ask-when-relevant defaults offer generation when substantial work benefits from coordination; small defects and minor VIBE iterations need no story question. Preserve explicit legacy ask/always/never policies, scoped instructions and settled selections. Reuse external stories without requiring replacements; they do not satisfy planning/design by themselves. Use the selected repository-owned template or complete distribution fallback, honoring local edits and overrides.

For test placement, read assets/framework/docs/internal/dev/test-placement.guide.md. Reuse accepted repository conventions, then propose the aligned profile default or applicable language/toolchain guidance; ask when mixed or unclear. Keep local colocation choices scoped and never move adopter tests merely by selecting a policy.

Use CLI inspect/questions and the adoption/migration plan command for read-only package preparation, apply with --dry-run for preflight, and apply only the aligned plan. Preserve existing AGENTS instructions, owner paths and local amendments. Verify actual routing and selected checks. Migration plans must preserve historical evidence and actual acceptance while supporting hash-checked recovery.

Use packaged Markdown tools and optional selected JavaScript/TypeScript checks; illustrative Java/Python/frontend/backend profiles are decision aids, not implemented language packs. Suggest existing or minimal tooling when recurring corrections or defects justify it. Distinguish structural checks, observed behavior, accepted intent and unverified claims.

Finish substantial work with actual evidence, deviations, open decisions and a durable next step. The skill does not authorize commits, messages, merges, publication, deployment or application execution beyond the user's task.

Read the target's .stavel-config/stavel.config.json (or supported root configuration) through the packaged configuration resolver before applying defaults, owner paths or workflow overrides. Keep distribution assets independent of local policy. Use packaged work and packet operations for supported record changes; distinguish deterministic CLI operations from agent judgment. For any AI-assisted migration or repair, read assets/framework/docs/internal/dev/change-provenance.guide.md and visibly warn before changes and in evidence. Follow the effective commit convention from assets/framework/docs/internal/dev/commit-conventions.guide.md; conventional commits are the overridable default and do not grant commit authorization.

Design PRs are a configurable recommendation, not a forced workflow. Respect actual required team gates; otherwise let the user choose direct DESIGN-to-PLAN or small-story design and record that selection without inventing approval. A workflow preference is not an extra permission gate.
