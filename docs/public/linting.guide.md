# Optional repository linting

<!-- mdcomposer:meta
title: Optional repository linting
kind: guide
state: draft
audience: public
owner: repository-maintainer
updated: 2026-12-09
-->

`stavel lint --target .` runs the repository's enabled registered checks. It does not install tools, change configuration or create a baseline. The rule catalog is shared with `check`; `check` additionally verifies framework structure, routing and installed assets. `stavel rules list` lists bundled tools. Disable a tool with `false` or `enabled: false`; definition amendments can omit a check. Disabled implementations remain bundled and execute no checks.

The canonical entry point `.stavel-config/stavel.config.json` references cohesive topic files. Put source conventions, rule selections, exclusions and lint debt references in its tooling topic. Both `lint` and `check` use the same effective configuration. A configuration-only consumer can omit the baseline and select just applicable tools; omitted rules stay off. A pinned adopted baseline supplies its explicitly selected rules until deliberately updated. The retired independent `stavel.lint.json` refuses with migration guidance; it never overrides topics.

An entry point selecting a custom tooling path can contain:

```json
{ "schemaVersion": 1, "topics": { "tooling": "policy/tooling.config.json" } }
```

The referenced tooling topic can contain:

```json
{
  "schemaVersion": 1,
  "source": {
    "roots": ["src"],
    "naming": { "shape": "typed", "identifierCase": "kebab" },
    "roles": ["service", "types", "test", "cli"]
  },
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
  }
}
```

Source naming is disabled in the recommended baseline. When selecting typed naming, set `source.roles` to the applicable vocabulary and rule `allowedNames` for basename exceptions. The neutral fallback roles are config, types, service, adapter, test and tool; fixed source basenames default to index and main. Compound roles such as `client-adapter` are supported when explicitly listed. `source.naming.shape: plain` and independent `identifierCase` preserve other conventions. Documentation naming is configured separately in taxonomy.

File length uses physical lines: an empty file has zero lines and a terminal newline adds no extra line. The default is 500, with `rules.file-length.maxLines` taking precedence (legacy layered configuration also supports a `source.maxLines` fallback). Positive integer limits and `-1` are supported; `-1` excludes the matched file from the length check. Other nonpositive or noninteger limits refuse. Without explicit severity, length and width findings are warnings. Line count measures file size; line width measures the widest individual line in Unicode code points with tabs advancing to the selected tab stop. It defaults to 120 columns and tab width 2. An editor/formatter print-width target is a separate soft wrapping setting, not the mechanical width ceiling. Both metrics support positive integers, ordered file/glob overrides, exclusions and `-1` to skip matched files.

Rule exclusions and allowlists use repository-relative `*`, `**` and `?` globs, with normalized separators. Existing source scopes remain literal paths/prefixes. Ordered rule `overrides` match their `files` globs after the selected scope; the last matching override wins. Put specific exceptions after broad patterns. Exclusions take precedence over overrides. Test/spec/message files are excluded from source checks by default; provide an explicit `exclude` array, including an empty one, to select a different scope.

Naming and length checks support JavaScript/TypeScript and common Python, Java, C#, Go, Rust, Ruby, PHP, C/C++, Swift, Kotlin, Scala, shell and PowerShell extensions. Set `source.extensions` or a rule's `extensions` array to select explicit suffixes. AST checks remain JavaScript/TypeScript tools. A name or length check cannot prove conceptual cohesion or readability.

Git inventories include tracked and untracked nonignored files, skipping tracked deletions and generated/dependency/runtime directories. Ignored working trees are not recursively visited. Non-Git roots use an iterative filesystem walk with generated/dependency exclusions. Symlink/junction traversal refuses. A repository-root `.gitignore` is interpreted by Git; non-Git roots do not acquire Git's ignore semantics.

## Explicit debt baseline

Select `tooling.lint.baseline` and `tooling.lint.ratchet: no-new-or-worse` in the tooling topic when introducing a reviewed debt gate. The baseline path is repository-relative and remains separate from policy. A missing or invalid selected baseline refuses; normal lint never creates or refreshes one. Explicit capture stores numeric debt and rule-version bindings at that selected path.

```text
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt"
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt" --apply --dry-run
stavel lint baseline --target . --instruction "Owner reviewed the existing lint debt" --apply
stavel lint --target .
```

The baseline command outputs a standard mutation plan. Its source/configuration hashes protect the preview from changed inputs. Use the checked `--apply --dry-run` and `--apply` paths after review, or save the printed plan as UTF-8 JSON and use the normal `apply --plan FILE` workflow. Keep the resulting baseline in version control when that matches repository policy; plan previews and journals retain their ordinary ownership.

A baseline stores length/maximum width per rule/file and other findings by rule/file/message/count. Baselines bind active rule versions and effective policy. Existing 640-line debt can remain at 640 under a 500-line limit, while 641 lines or a newly violating file fails the selected gate. An explicitly selected baseline makes new/worsened findings errors, including findings whose underlying severity is warning. Accepted debt, active diagnostics and resolved entries are reported separately.

`stavel lint baseline --tighten --target . --instruction "Owner reviewed reduced debt"` previews reduced allowances and removes resolved debt. It refuses new or worsened findings. Policy and rule-version changes require deliberate reconciliation with the selected baseline. Normal lint never silently accepts growth or rewrites debt. Tool/configuration failures cannot become accepted baseline debt.

## Staged review and lifecycle advice

`stavel lint --staged --target .` selects added/modified/copied/renamed staged paths. Current tools inspect working bytes, so the command refuses when selected paths also have unstaged changes. Partial scans do not mark unrelated baseline entries resolved, and baseline capture/tightening requires a full scan.

The `lifecycle-consistency` tool warns when an active governed artifact has a nonempty fully checked checklist, or a draft/planned artifact has checked items. Metadata `kind` must match its configurable `kinds` selection; ordinary guides do not acquire execution semantics from checkboxes. It ignores fenced examples and template directories. It never edits state, approves work, closes a packet or infers completion from checkboxes. Review the actual evidence before changing lifecycle records.

## Documentation and semantic source rules

Documentation rules share taxonomy roots, `documentation.exceptions` (basenames or repository-relative globs), global `ignore` and rule `exclude` globs. Metadata checks skip configured template roots and fixed README/index files. Archive delivery semantics use metadata kind; only legacy documents without kind fall back to a typed suffix. Disabling typed naming therefore preserves lifecycle enforcement.

`docs-impact` needs mappings of `{domain, source: [globs], docs: [globs]}`; an enabled rule without mappings reports incomplete configuration. Supply changed paths through the API/options or select a valid `baseRef`. Mapped document changes satisfy the mechanical assessment; otherwise a changed review record can attest `Docs-reviewed`, `Docs-needed` (`yes`, `no`, or `deferred`), `Docs-updated`, `Reason` and `Tracking`. No/deferred needs rationale; deferred also needs tracking. `attestationSources` selects Markdown globs, defaulting to `.changeset/**` and `docs/**`. Native mdcomposer metadata can instead declare `docsImpact: {domains: [domain], needed: no, reason: rationale}`. This checks recorded assessment, not its semantic truth, and requires no Changesets installation.

`api-client-usage` supports `apiClientModule`, `queryModules`, `queryHooks`, `allowedExports`, `forbiddenTransports`, `forbidRawFetch` and `requireQueryCallbacks`. Query modules are explicitly selected; React Query is one supported choice. `callbackAllowlist` excuses callback placement only. The previous `allowlist` option also has this narrow meaning for this rule. `transportAllowlist` independently permits raw fetch/forbidden transports for matching files. Rule `exclude` deliberately excludes every concern. Import/callback analysis is a bounded AST heuristic, not complete interprocedural analysis.

`frontend-i18n-copy` detects Unicode letters in JSX text and selected literal attributes; punctuation, digits and translated expressions are ignored. `copyAttributes` selects attribute names. Technical strings containing letters may still need scoped exclusions; this is not universal localization validation. `api-error-codes` requires explicit `roots` or `include` globs identifying API error contexts and supports `properties` (or singular `property`) to detect literal error codes. It does not infer that arbitrary domain properties named code are API failures. `frontend-error-surfaces` supports `errorIdentifiers`, `errorProperties`, `forbiddenHelpers` and `forbidStringCoercion`; defaults inspect err/error, message, toErrorMessage/getErrorMessage and String(error). Select applicable scopes and patterns; these checks do not claim comprehensive data-flow analysis.
