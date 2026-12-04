# Optional repository linting

<!-- mdcomposer:meta
title: Optional repository linting
kind: guide
state: draft
audience: public
owner: repository-maintainer
updated: 2026-12-03
-->

`stavel lint --target .` runs the repository's enabled registered checks. It does not install tools, change configuration or create a baseline. The rule catalog is shared with `check`; `check` additionally verifies framework structure, routing and installed assets. `stavel rules list` lists bundled tools. Disable a tool with `false` or `enabled: false`; definition amendments can omit a check. Disabled implementations remain bundled and execute no checks.

Create an opt-in **stavel.lint.json** at the repository root to keep naming suffixes, tool switches, file/glob limits and reviewed ratchet data together. Its rules map selects the tools for `lint`; omitted tools are off. `check` also honors these explicit selections while retaining its separate framework integrity and other existing document checks. Existing layered configuration and separate baseline files remain supported when this root file is absent.

```json
{
  "schemaVersion": 1,
  "source": { "roots": ["src"] },
  "naming": { "style": "combo-kebab" },
  "rules": {
    "source-naming": true,
    "file-length": {
      "enabled": true,
      "severity": "error",
      "maxLines": 500,
      "exclude": ["src/generated/**"],
      "overrides": [
        { "files": ["src/legacy/**"], "maxLines": 650 },
        { "files": ["src/legacy/parser.service.ts"], "maxLines": 750 },
        { "files": ["src/vendor/**"], "maxLines": -1 }
      ]
    },
    "line-width": {
      "enabled": true,
      "severity": "error",
      "maxColumns": 120,
      "tabWidth": 2,
      "overrides": [
        { "files": ["src/legacy/**"], "maxColumns": 160 },
        { "files": ["src/legacy/parser.service.ts"], "maxColumns": 200 },
        { "files": ["src/vendor/**"], "maxColumns": -1 }
      ]
    }
  },
  "ratchet": { "enabled": false }
}
```

The default combo-kebab style means `<kebab-name>.<role>.ts` (or the selected language extension), including lowercase kebab segments for compound dotted roles. For example, `order-reader.client-adapter.ts` and `order-detail.integration.test.ts` are valid. The terminal role must appear in the suffix list. MenuLogiq's actual naming tool supplies the 88 default terminal suffixes; its own first-segment convention also permits camel/Pascal names. Stavel's stricter combo-kebab default is a selected convention, not a claim about MenuLogiq's casing requirement.

Set `naming.suffixes` to the complete desired list to add or remove roles, and `naming.allowedNames` for basename exceptions (defaults: `index`, `main`, `vite-env.d`). For example, `"suffixes": ["service", "types", "test", "cli"]` selects those four roles. The supplied 88 defaults are adapter, app, assert, client, component, config, constants, container, context, contract, controller, client-adapter, d, defaults, derive, draft-storage, draft-sync, dto, error-codes, factory, feature, generate, graph-normalize, guard, hook, hooks, instance, keys, logger, mapper, manifest, message, messages, middleware, model, module, modules, mutation, mutations, nav, page, password-policy, paths, permissions, policy, popouts, profile-gates, provider, query, query-keys, queries, registry, registrar, registrars, repository, resolver, roles, route, routes, router, schema, schemas, selector, selectors, service, setup, simulation, snapshot, runner, sorting, state, storage, local-cache, stub, surface, synced-definition, store, telemetry, test, spec, type, types, util, utils, view, view-model, window-popouts and worker. Repository-specific additions stay visible in this one list. Alternative `style: typed` or `style: plain` plus `identifierCase` preserves other selected source conventions; document naming is independent.

File length uses physical lines: an empty file has zero lines and a terminal newline adds no extra line. The default is 500, with `rules.file-length.maxLines` taking precedence (legacy layered configuration also supports a `source.maxLines` fallback). Positive integer limits and `-1` are supported; `-1` excludes the matched file from the length check. Other nonpositive or noninteger limits refuse. Without explicit severity, length and width findings are warnings. Line count measures file size; line width measures the widest individual line in Unicode code points with tabs advancing to the selected tab stop. It defaults to 120 columns and tab width 2. An editor/formatter print-width target is a separate soft wrapping setting, not the mechanical width ceiling. Both metrics support positive integers, ordered file/glob overrides, exclusions and `-1` to skip matched files.

Rule exclusions and allowlists use repository-relative `*`, `**` and `?` globs, with normalized separators. Existing source scopes remain literal paths/prefixes. Ordered rule `overrides` match their `files` globs after the selected scope; the last matching override wins. Put specific exceptions after broad patterns. Exclusions take precedence over overrides. Test/spec/message files are excluded from source checks by default; provide an explicit `exclude` array, including an empty one, to select a different scope.

Naming and length checks support JavaScript/TypeScript and common Python, Java, C#, Go, Rust, Ruby, PHP, C/C++, Swift, Kotlin, Scala, shell and PowerShell extensions. Set `source.extensions` or a rule's `extensions` array to select explicit suffixes. AST checks remain JavaScript/TypeScript tools. A name or length check cannot prove conceptual cohesion or readability.

Git inventories include tracked and untracked nonignored files, skipping tracked deletions and generated/dependency/runtime directories. Ignored working trees are not recursively visited. Non-Git roots use an iterative filesystem walk with generated/dependency exclusions. Symlink/junction traversal refuses. A repository-root `.gitignore` is interpreted by Git; non-Git roots do not acquire Git's ignore semantics.

## Explicit debt baseline

In stavel.lint.json set `ratchet.enabled: true` when introducing a reviewed debt gate. A missing or invalid embedded baseline refuses; normal lint never creates or refreshes one. Explicit capture stores numeric debt and rule-version bindings under `ratchet.baseline` in the same file. Legacy configurations can continue selecting a separate `tooling.lint.baseline` path and `ratchet: no-new-or-worse`.

```text
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt"
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt" --apply --dry-run
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt" --apply
stavel lint --target .
```

The baseline command outputs a standard mutation plan. Its source/configuration hashes protect the preview from changed inputs. Use the checked `--apply --dry-run` and `--apply` paths after review, or save the printed plan as UTF-8 JSON and use the normal `apply --plan FILE` workflow. Keep the resulting baseline in version control when that matches repository policy; plan previews and journals retain their ordinary ownership.

A baseline stores length/maximum width per rule/file and other findings by rule/file/message/count. Embedded baselines bind rule versions and retain their policy hash as capture provenance. The legacy separate baseline retains its strict policy-hash contract. Existing 640-line debt can remain at 640 under a 500-line limit, while 641 lines or a newly violating file fails the selected gate. An explicitly selected baseline makes new/worsened findings errors, including findings whose underlying severity is warning. Accepted debt, active diagnostics and resolved entries are reported separately.

`stavel lint baseline --tighten --target . --instruction "Owner reviewed reduced debt"` previews reduced allowances and removes resolved debt. It refuses new or worsened findings. In the root file, turning off a rule or adding an allowed suffix takes effect immediately without rewriting debt. Disabled-rule debt is not reported as resolved; explicit tightening preserves it so re-enabling the tool restores the previous gate. Settings remain reviewable edits, while source growth still fails against retained allowances. A rule-version change requires reviewed recapture. Legacy separate baselines still require recapture for policy changes. Normal lint never silently accepts growth or rewrites either baseline format. Tool/configuration failures cannot become accepted baseline debt.

## Staged review and lifecycle advice

`stavel lint --staged --target .` selects added/modified/copied/renamed staged paths. Current tools inspect working bytes, so the command refuses when selected paths also have unstaged changes. Partial scans do not mark unrelated baseline entries resolved, and baseline capture/tightening requires a full scan.

The opt-in `lifecycle-consistency` tool warns when an active document has a nonempty fully checked checklist, or a draft/planned document has checked items. It ignores fenced examples and template directories. It never edits state, approves work, closes a packet or infers completion from checkboxes. Review the actual evidence before changing lifecycle records.
