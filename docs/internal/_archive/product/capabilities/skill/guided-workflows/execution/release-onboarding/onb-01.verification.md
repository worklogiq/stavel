# Current-feature public onboarding verification

<!-- mdcomposer:meta
title: "Current-feature public onboarding verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: implementation and focused checks complete; independent integration review and full-suite results belong to the integration owner. This record does not close the packet. Environment: Windows PowerShell, Node 20.19.6, task branch docs/workflow-ideas-research with existing concurrent working-tree changes. No commit, push, host skill replacement or publication occurred.

## Requirement evidence

| Requirement | Implementation | Evidence and result | Limit |
| --- | --- | --- | --- |
| Short, truthful first use | [README](../../../../../../../../../README.md), [installation](../../../../../../../../public/installation.guide.md) | Built help, checkout commands, local artifact and isolated npm global installation exercised successfully | Public registry publication remains deferred; host-managed setup/update commands are not claimed delivered by this slice |
| Contributor routing and package inclusion | [CONTRIBUTING](../../../../../../../../../CONTRIBUTING.md), package files allowlist, [filename policy](../../../../../../../process/naming-conventions.policy.md) | Packed CONTRIBUTING and every new guide are present; 58 local links/anchors across extracted entrypoints/guides resolve | Root host-name exception is bounded; generalized naming/default profiles and pinned baseline are unchanged |
| Public configuration, workflow and troubleshooting | [public index](../../../../../../../../public/index.md), its four new guide owners, existing configuration/product owners | Repository structural check passes; actual inspect/questions/config/status/IDEA/work/init/doctor exercised | Structural success and doctor review-required findings do not establish semantic acceptance or agent compliance |
| Preserve reusable adopter and skill boundaries | [portable navigation owner](../../../../../../../dev/portable-public-guides.overview.md), explicit catalog source/target mapping, [origins](../../../../../../../dev/framework-origins.overview.md) | Actual adopter plan/apply/check and physically relocated exported skill plan/apply/check pass | Publisher contribution policy and new publisher guides are excluded from adopter/standalone asset membership |
| Preserve recommended workflow | README Mermaid block | Exact block comparison passes, including TASK proposed and REVIEW / CLOSE wording | Renderer/source evidence is owned separately by onb-02 |

## Defining mechanisms

The source/package public index advertises publisher installation and contributor documentation. Copying that expanded index into an adopter originally produced missing links to publisher guides and root CONTRIBUTING. The correction is an explicit catalog source change, from the publisher index to docs/internal/dev/portable-public-guides.overview.md, retaining the docs/public/index.md target. This generic owner links only catalog-owned public CLI/skill guidance and the framework index. The existing planner rebases its source-relative links to actual adopter destinations; the export retains its source layout and complete referenced assets. Real adoption and adoption using a physically moved export both checked clean, rather than relying on file-list inspection alone.

README and CONTRIBUTING carry public metadata so audience checks recognize inbound public links. CONTRIBUTING routes the source AGENTS entrypoint through its repository URL, which does not assume AGENTS is included in the npm archive. Its local framework guidance links public owners rather than filled internal architecture, profile or release drafts. Adding only CONTRIBUTING to the package allowlist preserves the package version and dependencies.

## Checks actually performed

Commands ran against the existing built CLI; this agent did not rebuild shared outputs while another implementation lane was active. The temporary verification helpers and JSON receipts are local scratch under .stavel/runtime, not portable assets or lifecycle authority.

| Check | Actual result |
| --- | --- |
| node dist/stavel.cli.cjs check --target . | Exit 0, no diagnostics after correcting root audience metadata and portable navigation |
| node .stavel/runtime/verify-onb01.mjs | Exit 0; 24 actual CLI invocations checked with explicit expected exit codes |
| inspect and questions on an empty isolated target | Both exit 0; recursive byte snapshot unchanged |
| config explain on this repository | Exit 0; resolves committed directory entrypoint and pinned baseline |
| plan, apply --dry-run, apply, check on an isolated adopter | All exit 0; dry-run byte snapshot unchanged; generic public navigation has no publisher CONTRIBUTING route |
| init on the raw low-level adoption-plan output | Expected exit 2/incomplete: product document and work registry are absent. This demonstrates partial setup is distinct from healthy guided initialization |
| init --answers FILE --apply --json on a separate isolated target, check, repeated init --json | All exit 0; repeat reports already-initialized with identical recursive file bytes |
| status, status --json, idea --preview, idea capture/retry, work list, status | All exit 0; preview writes nothing; capture reports captured; matching request-ID retry changes no bytes |
| doctor --json on the guided-init target | Exit 0, state review-required; semantic review remains explicit |
| export-skill; move entire export; run relocated scripts/stavel.cli.cjs plan/apply/check from outside the checkout | All exit 0; relocated adopter navigation remains generic with valid links |
| npm pack --ignore-scripts --json --pack-destination .stavel/runtime | Exit 0; creates local artifact without invoking the shared build |
| npm pack --dry-run --ignore-scripts --json | Exit 0; 386 entries at this snapshot, including CONTRIBUTING, four new guides and generic portable navigation source |
| node .stavel/runtime/verify-onb01-package.mjs | Exit 0; extracted README/CONTRIBUTING/public index/four guides validate 58 local links and heading anchors; offline global install into temporary prefix succeeds |
| Temporary prefix/stavel.cmd --help | Exit 0 through actual generated Windows shim |
| Installed package runtime inspect in two independent temporary repositories | Both exit 0 and select their actual target; neither repository gains package.json or node_modules |
| git diff --check | Exit 0; CRLF normalization notices do not indicate whitespace errors |

The first expanded-index check failed public-audience metadata validation and the parallel guard/init trial exposed the missing adopter links. Both defects were corrected and the checks above rerun. A verification helper initially expected a complete guided setup from low-level plan/apply; actual incomplete evidence was retained and a separate real guided-init trial added. No failed runtime outcome is represented as a successful complete setup.

## Snapshot identities and preserved inputs

- CLI used: dist/stavel.cli.cjs SHA-256 86d318f230b88847fd2b506e1bf0e608e642c8b5b2054f84b125c5fd3ae078ee.
- Trial artifact SHA-256 7a0df52c17f795aa0c74d721b6f4907c14465c5892be99a272e0e2c47136897b. It is a provisional local snapshot, not a release qualification for later concurrent code changes.
- Committed baseline SHA-256 remains 172c71ed3b25ab789d743c9e039dc2394e96a91b536f308fb034f2835298940d.
- public-onboarding.design.md remains d1fc6d3a263318cb3918329e45d40b7efdcaa98b395ae24e6f8ecd478082e38f.
- first-npm-release.requirements.md remains 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b.
- first-npm-release.test-plan.md remains 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d.

## Review and next actions

The integration owner must review the source/package/adopter boundary, run the required complete npm test and npm run check after the coordinated build, record actual results, and update packet checks/status through supported operations. This agent deliberately did not run the full suite or alter packet manifests, execution machine blocks, capability status or source tests. Final installer/init documentation is a separate dependent slice and must reflect actually implemented host behavior. Source instructions, accepted policy, original Mermaid, source design hashes and baseline pin remain preserved.

## Independent integration acceptance

On 2026-12-01 the integration owner reviewed the entrypoint/public-guide changes and catalog source/target boundary against actual adopter and relocated-export evidence. The later installation-guide link points to the implemented managed CLI without claiming future init integration. Final npm test passed: 439 total, 438 passed, zero failed, one existing Windows permission-dependent skip, 175.282 seconds. npm run check passed with zero diagnostics. Earlier failed/passing runs remain in the overarching execution record. The five current-feature checks pass; onb-04/onb-05 and host/init acceptance remain separate incomplete endpoints.
