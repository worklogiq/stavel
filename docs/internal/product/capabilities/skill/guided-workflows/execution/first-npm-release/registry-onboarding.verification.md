# Registry onboarding documentation follow-up

<!-- mdcomposer:meta
title: "Registry onboarding documentation follow-up"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

Completed the final release-readiness documentation refinement after [public onboarding verification](public-onboarding.verification.md), which remains unchanged as historical evidence. README and installation now include the exact intended registry command `npm install --global @worklogiq/stavel@0.1.0`, clearly conditional on publication, alongside the current local `.tgz` candidate-testing route. Installation also explains deliberately pinned local dependencies and the explicit skill-update sequence after choosing a published CLI version. The packaged text remains useful after publication without requiring an immediate README edit; no registry success or publication is claimed.

Actual checks: `node dist/stavel.cli.cjs init --help` and `node dist/stavel.cli.cjs skills update --help` both exited 0. `node dist/mdcomposer.cli.cjs lint all --root . --input README.md --input docs/public/installation.guide.md --json` exited 0 with no diagnostics. `git diff --check` for both files exited 0. The ignored helper `.stavel/runtime/registry-onboarding.verify.mjs` records exact commands/outputs in `.stavel/runtime/registry-onboarding.verification.json` and verifies the README Mermaid block remains byte-identical (SHA-256 `2da58dd50b6fbcd33345feb43a364429678a3fd933bc618d2e22cc298a354989`).

| Final changed file | SHA-256 |
| --- | --- |
| `README.md` | `64a69e14c3568f0d5c70579ad1e8dca18765566d2fa96eace3e0b27f7f6a4e45` |
| `docs/public/installation.guide.md` | `e2031214c06639fcd7f218363ce2632ff88e603a671d7bcc5b25ee2fc20eabbd` |

These are later documentation inputs than the preceding verification's two file hashes. Other prior edited public files remain unchanged. No code, tests, package declaration, configuration, catalog, canonical state or closed evidence was changed. Neither edited file is a portable catalog source, so this follow-up adds no portable asset change: skill-installation remains `f5a23fc76c37cf7720bf7854c0b8ab3dff3fcb8f3bf420abed0560a83b5973a2`, and the catalog remains `1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12`.

No registry command, network install, host invocation, publication or heavy trial was performed. Final integrated tests and artifact qualification must use these final package documentation bytes.
