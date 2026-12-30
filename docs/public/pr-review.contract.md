# Reviewing a pull request locally

<!-- mdcomposer:meta
title: "PR review contract"
kind: contract
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-12-28
acceptance: "user:2026-12-28:d68deecb-e5ca-4570-9890-ad76738f28ef"
-->

This is the PR portion of the [CLI contract](framework-cli.contract.md). It applies to local review, including saved sessions. No command here opens a PR, changes work status or grants external permission.

## “Review this and open a PR”

The request answers the optional offer. Start with the intended base and full committed candidate.

```sh
stavel review pr --base origin/main --requested --json
```

Use the actual local comparison ref, such as `main` in an offline repository. Check the head, resolved base, merge base, rules, owners, blockers and every path under `basis`. Ask about optional review and pause only for `offer=true`. For `state=missing` with `offer=false` after `--requested`, perform the assessment without another question. Neither the request nor a suppressed offer counts as a pass. Repeat the check with the current request and evidence after a change or resume. A selected protected authority supplies its own decisions, even for optional review. Missing or broken selected authority cannot be replaced by local input.

Check actual behavior, tests, applicable requirements and philosophies. Report specific defects and missing evidence. Correct authorized defects and inspect the resulting candidate again. Carry the JSON assessment through the session. Pipe it on standard input or supply an external file. Neither a tracked receipt nor a service is required.

```sh
stavel review pr --base origin/main --input - --json
```

For the TypeScript API call `reviewPullRequest({root, base, requested: true})`, then `reviewPullRequest({root, base, local})`. Pass the assessment itself as `local` or CLI input. Keep the returned `handoff` for replay. Use the same scope, subject and evidence. Rerun before preparation and again before submission, including on resume. Reassess changed inputs. A dirty tree, unresolved blockers or stale evidence prevent preparation. Require `canPrepare`, separate submission permission and any required independent review. Host approval and merge authority remain separate.

## Assessment fields

- Copy `subject` exactly. Set `verdict` to `passed`, `failed` or `incomplete`. A claimed pass with missing coverage cannot succeed.
- Set `judgments` for `adherence`, `governing`, `rigor`, `burden` and `amendment`. Give each a result and specific reason. Address correctness, maintainability, documentation and unnecessary complexity. A passing judgment requires `met`.
- Include a finding for each operative rule in `basis.rules`. Give its `rule`, repository-relative `source`, SHA-256 `revision`, `section`, `location`, `observed` behavior, repository-relative `evidence`, `evidenceSha256`, `impact`, `severity`, `remediation`, `exception` and `result`. Use `met`, `unmet`, `not-checked` or justified `inapplicable`. An inapplicable observation alone cannot satisfy a required rule.
- Reconcile each changed path once in `impacts`. Use a single `path`, or group related changes by exact `paths` and directory `prefixes` ending in a slash. Explain the actual impact. Justify every `excluded` path. The report expands groups for inspection. For example, one group might read as follows.

```json
{"prefixes":["src/parser/"],"paths":["docs/syntax.md"],"disposition":"assessed","reason":"The parser and its documented grammar now reject empty fields. The whitespace and quoted-field tests still pass."}
```

When owned Git guards change, explicitly assess both the behavior and the affected assets. Inspect `basis.guard`, including actual activation. A clean clone can have intact, inactive hooks. Do not change settings to obtain a pass. Keep restricted files in scope and resolve coverage problems at their source.

## Declining and resuming

Only an explicit user decision permits an optional decline. Supply `subject`, `verdict: "declined"` and a specific `source` for that direction. Include the earlier assessment as `prior` whenever one exists for this subject. Failed or incomplete work remains unresolved. A local handoff cannot discover omitted session history or authenticate reviewer identity. Never discard a finding or simulate a decline.

Read the JSON state and blockers. Exit 0 means preparation is eligible, 2 indicates an outstanding optional choice or requested assessment, and 1 indicates refusal or an unresolved result. A successful review command confers no authority over GitHub.
