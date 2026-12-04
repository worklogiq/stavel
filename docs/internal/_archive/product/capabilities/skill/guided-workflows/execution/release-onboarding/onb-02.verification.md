# README workflow rendering verification

<!-- mdcomposer:meta
title: "README workflow rendering verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and exact input

The owner's EXECUTE instruction authorizes the local rendering check in [onb-02](./onb-02.execution-slice.md). The existing Mermaid fence was extracted from [README](../../../../../../../../../README.md) without editing it. Its body matches the selected [onboarding design](../../../../../../../product/capabilities/skill/guided-workflows/public-onboarding.design.md) after newline normalization. This evidence verifies the rendered diagram; capability and packet state updates remain the integration owner's responsibility.

The exact extracted UTF-8 body is 216 bytes, SHA-256 cec7c921cca66660d099387c6e021ac83b15d80efd5cb218941782066bb761b9. The full README at extraction was SHA-256 9dd93e6c9387aeb3b131e48371c07ef39a4a7489692f6ba386c7be2512726780; the onboarding slice may change surrounding README prose, so its final diagram body hash must remain the identity check rather than that earlier whole-file hash.

## Renderer and actual commands

The isolated local tool installation used @mermaid-js/mermaid-cli 11.12.0, Mermaid 11.17.2 and Puppeteer 23.11.1, on Node 20.19.6/npm 10.8.2. Chrome 158.0.8127.38 was already installed and was launched headlessly with an isolated scratch profile. No browser download, global npm installation or project dependency was added by this slice. The current CLI 12.2.0 requires Node >=22.13.0, so the renderer was deliberately pinned to a CLI version whose engine declaration supports the available Node runtime.

The [official Mermaid CLI documentation](https://github.com/mermaid-js/mermaid-cli) describes definition-file input and SVG/PNG output. The executed commands were equivalent to:

~~~sh
npm install --prefix .stavel/runtime/mermaid-execution/tooling --ignore-scripts --no-audit --no-fund @mermaid-js/mermaid-cli@11.12.0
node .stavel/runtime/mermaid-execution/extract-and-render.mjs
node .stavel/runtime/mermaid-execution/inspect-render.mjs
node .stavel/runtime/mermaid-execution/check-readme-links.mjs
~~~

The render script invokes the installed CLI twice with --input readme-workflow.mmd, --output readme-workflow.svg or readme-workflow.png, --puppeteerConfigFile pointing to the isolated profile/existing Chrome, white background and scale 2. Both actual CLI processes exited zero. Exact executable paths, arguments, stdout, versions and hashes are retained in .stavel/runtime/mermaid-execution/render-receipt.json. Installation warned that its bundled Puppeteer version is deprecated; this was isolated verification tooling, not shipped Stavel runtime.

## Observed rendering and visual review

The actual SVG rendered seven nodes and six links, with viewBox 0 0 900.765625 278. The PNG is 1568 by 484 pixels. The generated PNG was opened through view_image and visually inspected:

- IDEA, TASK (proposed) and EXPLORE are three distinct inputs converging on DESIGN.
- DESIGN leads to PLAN, then EXECUTE, then REVIEW / CLOSE, with correct left-to-right arrow direction.
- TASK remains explicitly proposed and uses the visibly dotted/dashed connector from the existing -.-> source; the other connectors are solid.
- All seven labels are readable. No text, boxes or arrows are clipped or overlapping. The three entrypoints are vertically separated and the main route is visually clear.

The artifacts are ignored local receipts, not new published assets:

| Artifact | SHA-256 | Size |
| --- | --- | --- |
| .stavel/runtime/mermaid-execution/readme-workflow.svg | 1c6996cd1f1aeacdcf467955a501baeb11d2b24194a609491e8b0312cef40c41 | 18,154 bytes |
| .stavel/runtime/mermaid-execution/readme-workflow.png | e5321c1806fec62d6ff5cd92fb9d5d487f99bb3f46a62d8c91b97eb5099edf90 | 25,715 bytes |

README local-link checking used the existing bundled markdownLinks operation: zero diagnostics across the initial 24 local targets, then zero across 12 targets after the independent onboarding rewrite. The source diagram hash was rechecked after rendering and after that rewrite and matched. This slice made no README correction; final repository checks and any later surrounding README links are checked by parent integration.

## Limit and handoff

Local parsing, SVG/PNG rendering and actual visual review passed. Actual GitHub rendering was not observed: the relevant branch changes remain local/uncommitted, and no commit, push, upload or publication was authorized or performed to obtain that observation. Carry the GitHub-specific rendering check into final release verification instead of treating this local renderer as proof of GitHub's current Mermaid version/output.

The source diagram is therefore locally verified within onb-02's coherent endpoint. Parent integration should record this durable evidence in the canonical slice checks/result, preserve the original Mermaid idea's capture/source identity, and retain the explicitly pending GitHub-specific check in release acceptance.

## Independent integration review

On 2026-12-01 the integration owner independently opened the generated PNG and confirmed the seven readable nodes, six correctly directed links, proposed TASK styling and unclipped layout. The exact README source digest remains the value above. npm run check passed with no diagnostics after the public-guide integration. The original Mermaid idea was completed through work update with this owning evidence; its capture/source identity was preserved. Actual GitHub rendering remains a final release acceptance check, with no remote write performed.
