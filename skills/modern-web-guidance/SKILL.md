---
name: modern-web-guidance
description: "Use when implementing or reviewing web platform features; select the relevant guide and check current API docs."
---

# Modern Web Guidance

Use the local `guides/` corpus to select a browser capability for the user's task. Search
separately for each interaction. Translate product terms into the actual UI primitive or API:
a confirmation before deletion is a dialog, a disappearing help label might be a tooltip, and
changing the palette is a theme transition.

1. Search filenames and contents with `rg --files guides` and `rg -i "popover|light dismiss" guides`
   from the skill directory. Try a concrete synonym if the first result is weak. Each filename
   is a guide ID. Begin broad reviews with [accessibility](guides/accessibility/accessibility.md),
   [layout](guides/css/css-layout.md), [forms](guides/forms/forms.md),
   [motion](guides/ui-behaviors/motion.md) or [performance](guides/performance/performance.md).
2. Read the applicable guide in full, including its pitfalls and fallback section. Follow its
   local cross-references for related behavior. Check current official browser documentation
   for the API or compatibility detail that the change relies on.
3. Follow the product's supported browsers and Baseline target. Use feature detection or the
   guide's fallback for an unavailable feature. In React use the existing shared components,
   React Router's view transitions or `withViewTransition` from `shared/motion/` as appropriate.
   Preserve component identity, SSR guards and per-instance IDs. Project TypeScript and code
   rules apply when adapting examples.
4. Exercise the affected behavior in its supported browsers. In a broad modernization audit,
   compare candidate legacy patterns with the guide and retain needed fallbacks. For an
   implementation, verify the resulting change and link the guide behind a material decision.
