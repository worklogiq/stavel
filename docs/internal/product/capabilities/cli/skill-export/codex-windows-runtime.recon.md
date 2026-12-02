# Codex Windows runtime discovery and Node startup observations

<!-- mdcomposer:meta
title: "Codex Windows runtime discovery and Node startup observations"
kind: recon
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

Observed: the selected managed project skill was discovered, read and explicitly invoked through native Codex, including its bundled reference and actual runtime. An earlier Node20.19.6 startup failure occurs before Stavel executes. Specific path-resolution and portable Node24.23.0 controls succeeded without changing sandbox/ACL settings. These are bounded observations for Codex CLI 0.171.0-alpha.13.2, the exact commands and bytes below; managed-user loading, automatic precedence and a general Windows/Node-version guarantee remain unqualified.

## Artifact and independent review

The provisional npm artifact hashes to c4ff554699c260096865e296ec246723aae4f5115cc7716055e67715d48b77c5. Its installed and managed bundled CLI hashes to e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221. The archive is retained under C:/Users/steve/AppData/Local/Temp/stavel-codex-npm-probe-uN0rhK. This is an observed artifact identity, not a final release candidate or registry publication result.

An independent reviewer parsed raw JSONL command-completion events and compared them with all summaries. The initial nine command strings match their normal-shell controls after shell escaping. Follow-up and managed-runtime observations match the raw events exactly. Actual tool exits, read payloads, runtime bytes and returned rule IDs were checked; model exit 0 alone was never treated as a command pass. No additional host/model calls were made by that review.

## Node20 startup comparison

All nine exact commands passed in ordinary PowerShell. In the native workspace-write sandbox:

| Command class | Actual tool result |
| --- | --- |
| Node20 -e reports version/cwd | exit 0 |
| PowerShell reads the profile fixture hello.cjs | exit 0 |
| Node20 executes that trivial profile hello.cjs | exit 1, EPERM while lstat resolves C:\Users\steve |
| Node20 executes the checkout Stavel runtime | exit 1, same pre-main realpath/lstat stack |
| Profile temporary npm installation: direct CLI and generated shim | both exit 1, same pre-main stack |
| Windows Temp trivial script and installed CLI | both exit 1, MODULE_NOT_FOUND |
| Windows Temp generated shim | exit 1, command not found |

The profile failure stack runs through Node's realpathSync, module-loader path resolution and main-entrypoint resolution, before application loading. The trivial script has no Stavel code. This supports a Node/main-path interaction with this native sandbox environment rather than a Stavel command failure. The distinct Windows Temp visibility failures are retained; they do not establish that every path outside a user profile works.

The [Node20.19.6 CLI documentation](https://nodejs.org/download/release/v20.19.6/docs/api/cli.html#--preserve-symlinks-main), [main-entrypoint source](https://github.com/nodejs/node/blob/v20.19.6/lib/internal/modules/run_main.js) and [CJS loader source](https://github.com/nodejs/node/blob/v20.19.6/lib/internal/modules/cjs/loader.js) explain the mechanism: main-module resolution normally canonicalizes paths, while --preserve-symlinks-main selects the alternate main-path behavior. This option is distinct from --preserve-symlinks for other modules; it is also documented in the [current Node CLI reference](https://nodejs.org/api/cli.html#--preserve-symlinks-main). These sources support the resolution explanation, not diagnosis of a specific Windows ACL or proof that every later dependency access succeeds.

## Actual successful follow-ups

Four follow-up commands passed both normal controls and native tool execution:

- Node20 with per-command --preserve-symlinks-main executed the same profile hello.cjs.
- The same option executed the profile-installed Stavel CLI and returned all fifteen rules.
- The exact CLI installed in a fresh real sibling prefix C:/nvm4w/stavel-isolated-npm-probe-AUZggT returned all fifteen rules without that option.
- That sibling prefix's actual npm-generated stavel.cmd also returned all fifteen rules without the option.

The sibling prefix is physically outside the Windows user profile and is not a symlink. By contrast, the observed default prefix C:/nvm4w/nodejs is a symbolic link whose actual target is C:/Users/steve/AppData/Local/nvm/v20.19.6. Its logical spelling alone does not prove a physically separate installation or qualify default-global host invocation. The helper selected only its fresh explicit prefix; it did not change npm's default prefix. An entire default-prefix byte snapshot was not taken and is not claimed.

Two subsequent controls used the verified official portable Node24.23.0 executable at C:/Users/steve/AppData/Local/Temp/stavel-node-matrix-x9qTmF/node-v24.23.0-win-x64/node.exe. Its executable SHA-256 is 1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25; its official archive SHA-256 is 7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772. Both normal controls and actual native sandbox tools passed without --preserve-symlinks-main: the same trivial profile script exited 0, and the exact managed profile bundle exited 0 with all fifteen rules. The independent reviewer checked the raw events and these exact binary/runtime hashes.

This is a useful counterexample to a blanket claim that native Codex cannot execute Node files under the profile. The Node20 and portable Node24 trials differ in version, executable bytes and executable path. They do not isolate version as the sole cause, establish a universal Node24 fix or change the selected default Node/NVM configuration.

## Managed project discovery and explicit invocation

Two fresh managed project installations were observed, one in a physically separate fixture under C:/nvm4w and one under the Windows profile. Actual app-server skills/list responses returned the exact managed project SKILL with repo scope and no discovery error. Native model tool calls then read that exact SKILL.md, read its bundled EXECUTE reference and invoked its matching scripts/stavel.cli.cjs rules list. Both three-command runs returned tool exits 0/0/0. Read payloads matched the selected files; runtime output contained these fifteen IDs:

doc-naming, doc-metadata, doc-states, doc-audience, doc-archive, readme, encoding, docs-impact, image-manifest, source-naming, file-length, api-client-usage, api-error-codes, frontend-i18n-copy and frontend-error-surfaces.

Both original managed-project invocations explicitly selected the project path and used the per-command Node20 option. The later portable Node24 control invoked the exact profile bundle without it. Neither is a test of automatic same-name selection or general workflow compliance.

The isolated managed user copy did not appear in the tested discovery contexts despite child HOME/USERPROFILE overrides. The actual real-user legacy skill did appear; a separate user-only context returned that legacy path rather than the staged managed user copy. Actual real-user managed loading/invocation remains unqualified. The generated skills/list request type has cwds and forceReload fields; a separate extra-roots setter exists but was not called or treated as equivalent to a read-only per-request user-root mapping.

## Permission, preservation and release limits

The [official Windows sandbox documentation](https://learn.chatgpt.com/docs/windows/windows-sandbox) describes several native implementations and filesystem boundaries. It supplies context, not proof of which implementation or ACL caused this alpha CLI's observed failure. No ACL, trust, sandbox, global NODE_OPTIONS, default Node or real-user profile/host configuration was changed for these trials. The helpers selected workspace-write and ephemeral execution, retained normal authentication without copying/inspecting credential values, and checked preservation of project fixtures, isolated homes and existing real-user Stavel file bytes/mtimes. The independent review also compared the retained real-user before/after snapshots.

Publishing an npm package does not grant a sandbox additional read rights. Successful publication, ordinary shell execution, project discovery, managed-user discovery and agent runtime invocation are distinct facts. These observations do not establish Claude invocation, automatic host precedence, registry rights, hosted CI or a final candidate. Later source/catalog normalization and final packaging require their own artifact identity; the earlier raw receipts remain unchanged.

## Retained receipts

| Evidence | Exact retained path or SHA-256 |
| --- | --- |
| Initial nine controls and native commands | .stavel/runtime/codex-permission-probe.latest.json points to codex-publish-probe-sXjz1f/summary.json and native-codex.stdout |
| Flag and real sibling-prefix controls | .stavel/runtime/codex-permission-followup.latest.json points to codex-startup-followup-7Bw2CV/summary.json and stdout.jsonl |
| Both managed project trials and user-discovery limits | .stavel/runtime/codex-managed-qualification-summary.json; codex-managed-host-qWzDVy and codex-profile-managed-host-TesrJA retain raw discovery/model outputs |
| Independent original review | .stavel/runtime/codex-permission-independent-review.json; cf0551541a7e9d4fd6925bcf2b4cef5f8fa1c1728f30349a2a41d75c0df46f5c |
| Node24 trivial control summary | codex-node24-startup-7TT5LJ/summary.json; 03b00b39db2130556b55694f7011acf939c532692364f47b973c38bbb4673e96 |
| Node24 exact managed-runtime summary | codex-node24-managed-runtime-wNxXGV/summary.json; 6ef1c4cb209e4de7950b9c7eb243188efbb033f4e905bb9cfdf7625435379c82 |
| Independent Node24 raw-event checks | .stavel/runtime/codex-node24-independent-review.json |

The Node24 pointer files are .stavel/runtime/codex-node24-startup.latest.json and codex-node24-managed-runtime.latest.json. Their raw host.stdout.jsonl files remain beside each summary. No closed execution/evidence record was edited to turn these later observations into an earlier result. Next: use these bounded facts in final public troubleshooting and qualify the actual final artifact; retain managed-user and automatic-precedence gates until actual authorized evidence exists.
