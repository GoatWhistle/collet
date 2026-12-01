---
name: chat-review
description: "Use when browser-testing a chat on desktop and phones, investigating broken message layout, or checking drafts, resizing, copy, scroll and retry."
---

# Review the conversation in a browser

Pick the reported defect or the supported product journey. Use its real entry point,
including the object that opened a dock or widget. Run the relevant rows against the
implementation. For API-backed products use [frontend-e2e](../frontend-e2e/SKILL.md) to
arrange records, interrupt a request in the test, then let retry reach the backend.

| Exercise | What to observe |
| --- | --- |
| Open an empty thread, type two lines and send | One focus indicator. The composer stays at the bottom before and after the first answer. Enter, Shift+Enter and composition input have distinct effects. |
| Read a long thread, from a short reply through its widest content | Text, graph and table share the content inset. Code can scroll horizontally with the keyboard. The page itself fits the viewport. Time and copy can be reached by hover, keyboard and touch without moving the reply. |
| Copy a rich response and open its source | Paste into plain text and compare values, units, list order or code. Return from the referenced object to the same thread, draft and reading position. |
| Drag a desktop divider, then use its keyboard controls | The visible handle takes the drag. Both limits work. Switching placement retains the same conversation and each pane keeps its own width. |
| Write different drafts in two threads, close and reopen, then reload | Each draft returns to its own thread according to the product's persistence policy. History dismissal restores focus. New conversation starts empty. |
| Fail a turn, retry it and send a follow-up | Exactly one outgoing message and one eventual reply per turn. The failed item is replaced in place. An answer arriving after thread navigation still belongs to its originating thread. |
| Interrupt a transition and repeat with reduced motion | The last user action wins. Focus lands on a visible control and earlier messages stay still. |

Inspect the empty, populated and failed views at desktop width, at the narrowest supported
pane width, and on touch Android and iOS profiles. For product changes include the supported
locales and themes. Open the phone keyboard for the composer and inspect the bottom inset.
Record device emulation and physical keyboard evidence separately.

## Exercise the template reference

From the repository root, start `python work/design/chat/preview.py`. With the frontend
Playwright dependencies and its Chromium and WebKit browsers installed, run the following
from `frontend/`.

```sh
node ../skills/chat-review/check-preview.mjs
```

The check uses isolated browser contexts and exercises the [reference preview](../../work/design/chat/README.md)
on loopback. It covers the three placements, an empty and a long thread, draft recovery and
retry. Use the product's own Playwright spec for network behavior. Inspect the running
surface and give the user a link to the relevant thread and placement. When reporting a
defect, capture the input, viewport and failing interaction, then repeat it after the fix.
