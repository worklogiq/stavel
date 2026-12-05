# Language-aware inline lint suppressions and configurable test exclusions

<!-- mdcomposer:meta
title: "Language-aware inline lint suppressions and configurable test exclusions: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-04
-->



## Original idea

<pre>for our linter, do you think we should  create a sort of "stavel ignore" comment that works // @stavel-ignore:line-width ?

or something like that.

and stuff that actually makes sense to be wide, like the ones in markdown tests, those can be ignored, imo.

Alternatively, we could just skip **/*.test.ts files ?

Follow-up question:
ok so - how many different "comment" types do we need in order to corrrectly parse that for a language agnostic system?</pre>

## Source

user:2026-12-04:inline-lint-ignore-comments

Captured: 2026-12-04T19:18:49.611Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-language-aware-inline-lint-suppressions-and-conf-51e4e705ff5d",
  "title": "Language-aware inline lint suppressions and configurable test exclusions",
  "originalText": "for our linter, do you think we should  create a sort of \"stavel ignore\" comment that works // @stavel-ignore:line-width ?\n\nor something like that.\n\nand stuff that actually makes sense to be wide, like the ones in markdown tests, those can be ignored, imo.\n\nAlternatively, we could just skip **/*.test.ts files ?\n\nFollow-up question:\nok so - how many different \"comment\" types do we need in order to corrrectly parse that for a language agnostic system?",
  "source": "user:2026-12-04:inline-lint-ignore-comments",
  "capturedAt": "2026-12-04T19:18:49.611Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "user:2026-12-04:inline-lint-ignore-comments"
}
-->

## Discussion context for later exploration

The owner requested IDEA capture only. No implementation, final syntax or test-exclusion policy is selected by this record.

- Consider narrowly scoped, rule-specific ignores for intentionally wide Markdown fixtures and generated text, with an explanatory reason. The discussed example is // @stavel-ignore-next-line:line-width -- reason; the owner's original shorter syntax remains preserved above.
- Evaluate language-aware comment tokenization feeding one shared directive parser. Text inside strings, templates, raw strings and heredocs must not act as a directive. Current language coverage includes two line-comment forms (// and #) and three block forms (/* ... */, <# ... #>, Ruby =begin/=end); language-specific nesting and lexical boundaries need explicit support. Future HTML/XML comments are another possible extension.
- Consider starting directive recognition with standalone line comments while correctly tracking surrounding strings/block comments. Keep file/glob configuration available where reliable tokenization is unavailable.
- Evaluate reason requirements, unknown-rule and unused-ignore reporting, central control of inline ignores, and explicit ratchet tightening after justified exceptions.
- Preserve the alternative of excluding **/*.test.ts from only the line-width rule through stavel.lint.json. Decide later between narrow fixture exceptions, selective file/glob exclusions and a blanket test exclusion; other enabled tools remain independent.
