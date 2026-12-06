# Stories during discovery and planning

<!-- mdcomposer:meta
title: "Stories during discovery and planning"
kind: guide
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-12-06
acceptance: "user:2026-12-06:resolve-architecture-and-continue"
-->

## Inputs and optional outputs

A story supplied by the user or tracker can guide EXPLORE and DESIGN before a technical design exists. Preserve its intent and link the eventual canonical requirements/design. A story is not proof that the design was accepted or implementation completed.

PLAN sets up execution from the selected design and can also produce story records, including enterprise workflows. New defaults offer generation when relevant: substantial initiatives with stakeholder coordination may benefit, while a small defect or minor VIBE iteration normally does not. Reuse an existing external story without requiring a replacement. Reuse an explicit story selection already supplied for the scope instead of asking twice. A direct request for stories controls; keep a new choice task-scoped unless made a standing rule. Input stories remain usable regardless of output-generation policy, but do not satisfy design or planning obligations by themselves.

## Repository policy

The default profile records:

```json
{
  "workflow": {
    "stories": {
      "generation": "ask-when-relevant",
      "template": "docs/internal/templates/design/story.template.md"
    }
  }
}
```

Generation has four supported values:

| Value | Behavior |
| --- | --- |
| ask-when-relevant | Offer generation when it adds useful stakeholder coordination; skip unnecessary small-work questions and redundant replacements for external stories. |
| ask | Preserve the legacy behavior: ask for this PLAN scope unless already answered. |
| always | Generate proportionate stories without asking, unless a scoped instruction overrides it. |
| never | Do not generate output stories unless a scoped instruction overrides it; input stories remain valid. |

Direct scoped user instructions and already resolved selections remain controlling. Init's optional workflow.stories.generation question selects the standing policy; it is not a per-feature story question. Profile-default preserves accepted profile settings. Aligned answers can also provide configuration.workflow.stories or an optional workflow.stories.template answer. Existing pinned profiles and explicitly selected ask/always/never values keep their meaning; selecting a new packaged default is not permission to rewrite them. Adopt ask-when-relevant explicitly through reviewed configuration or a selected baseline migration when wanted.

The CLI validates/persists these settings during answers-driven init. The agent evaluates context and uses the selected template. Packet planning cannot infer stakeholder context: for ask-when-relevant an explicit substantial: true flag offers the question, while omitted/false substantial does not; an explicit stories boolean settles it. Legacy ask still questions an unanswered scope regardless of size. No automatic external issue creation is authorized by any of these values.

## Repository-owned template

The [default story template](../templates/design/story.template.md) remains available offline in the complete installed distribution. Legacy adoptions seeded it during init even when generation was never. Lean adoption keeps specialized templates available on demand instead of copying every template. A template selected into the repository follows aligned framework-home and document-naming mappings and becomes locally customizable. Select an existing repository-relative Markdown template through workflow.stories.template when overriding it; a custom template should declare kind: template so checks recognize intentional placeholders outside the standard template folder.

Repository-owned templates are mutable seeds: preserve existing repository bytes. Ordinary skill updates do not overwrite those files. Repeated init preserves edits, while plan input hashes protect against edits after preview. The distribution fallback is not an excuse to ignore a missing explicit custom override: unsafe/missing selected repository paths refuse before generation. Changing accepted immutable configuration may still require an explicit migration rather than silently overwriting it.

## Rendering and evidence

PLAN reads the selected template and renders proportionate story files using the accepted naming and audience. Use the selected baseline's configured story artifact representation; legacy profiles retain identifier.story.md. Replace placeholders and retain actual draft/acceptance state. Link requirements, design and slice owners rather than copying their specifications or inventing another slice-status authority. Input stories may legitimately leave design/slices pending.

Template overrides can change structure and team language while preserving applicable requirements, philosophies and evidence. Story generation does not create external tracker records without authorization, accept a design, complete a slice or waive the selected substantial-feature review policy.
