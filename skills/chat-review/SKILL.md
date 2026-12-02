---
name: chat-review
description: "Use when testing a chat in the browser on desktop and phones, or chasing a reported chat defect in layout, drafts, retry, voice or token fit."
---

# Review the conversation in a browser

Pick the reported defect or the supported product journey and enter through its real entry
point, including the object that opened a dock or widget. Run every row the product supports.
For API-backed products, [frontend-e2e](../frontend-e2e/SKILL.md) arranges records and
interrupts a request inside the test; retry then reaches the real backend.

| Exercise | What to observe |
| --- | --- |
| Open an empty thread, type two lines and send | One focus indicator. The composer keeps its bottom edge before and after the first answer. Enter, Shift+Enter and composition input have distinct effects. |
| Read a long thread, from a short reply through its widest content | Text, chart and table share the content inset. Code scrolls horizontally from the keyboard. The page fits the viewport. Time and copy are reachable by hover, keyboard and touch without moving the reply. Headers stay on one line. |
| Copy a rich response and open its source | Pasted plain text keeps values, units, list order and code. Returning from the referenced object restores the thread, draft and reading position. |
| Drag a desktop divider, then use its keyboard controls | Both limits hold. In a floating widget, the upper edge changes height and the side edge changes width. The opposite edge stays anchored. Returning from expanded view restores the size and conversation. |
| Write different drafts in two threads, close and reopen, then reload | Each draft returns to its own thread under the product's persistence policy, and data saved by the previous release still loads. Dismissing history restores focus. A new conversation starts empty. |
| Fail a turn, retry it and send a follow-up | Exactly one outgoing message and one eventual reply per turn. The failed item is replaced in place. An answer arriving after thread navigation stays in its originating thread. |
| Open each citation, then copy one reply and the whole conversation | The source opens at the cited rows or quoted words, highlighted, numbered and in view, and the citation is marked open. On a phone, Back returns to the citation. Both copies keep citations, quotes, statistics, doubts and values in plain text. |
| Play a reply aloud, stop it, then ask by voice | The playback strip appears with its stop, Escape and a new message end playback, the read sentence is highlighted and followed, units are spoken as words, and markers are skipped. One reply plays at a time. A voice question gets its answer read automatically. A missing voice is reported under the composer. |
| Dictate, finish, cancel with Escape, close the pane while recording, deny the microphone, record silence | The states and failure lines from [chat-voice](../chat-voice/SKILL.md): the draft survives every failure, the microphone is released, focus lands on the field or the microphone. |
| Switch theme with the hack's tokens | Every surface, bubble, mark and focus ring follows the tokens in both themes, axe reports no contrast violation, and the preview prints `Missing tokens: none.` ([chat-design](../chat-design/SKILL.md#fit-the-hacks-design-system)). |
| Interrupt a transition, then repeat with reduced motion | The last user action wins. Focus lands on a visible control and earlier messages stay still. |

Inspect the empty, populated, failed and recording views at desktop width, at the narrowest
supported pane width, and on touch Android and iOS profiles; for product changes, in each
supported locale and theme. Open the phone keyboard over the composer and inspect the bottom
inset. Then read the rendered thread against
[Keep it quiet](../chat-design/SKILL.md#keep-it-quiet): each repeated identity, label or fact
and each control away from its task is a defect.

## Run the preview check

Start `python3 work/design/chat/preview.py` from the repository root (add
`--port 4187 --frontend <path>` for another token set). After `npm ci` and
`npx playwright install chromium webkit` in `frontend/`, run from there:

```sh
node ../skills/chat-review/check-preview.mjs [port]
```

Each profile prints the case groups it passed. Desktop Chromium runs all of them: the theme
toggle, copy, axe in every state, and the voice edges from `voice-cases.mjs` (a recognizer that
ends itself, cancel before the microphone opens, a thread switch, a lost microphone and the
one-minute limit), `server-cases.mjs` (server recognition and voice on stubbed routes) and `reply-cases.mjs` (citations, the source highlight, conversation copy, playback and automatic reading after a voice question). Emulated Android skips the toggle, copy, axe and edges; emulated iOS WebKit
runs with reduced motion and without voice, and on Linux needs
`sudo npx playwright install-deps webkit`.
With the speech service up, `node ../skills/chat-review/live-voice.mjs [port]` runs the same loop
on the real GigaAM and Piper engines and prints what was recognized and how much audio played.
The check asserts the template's fixtures and Russian strings, so a hack that replaces them
updates the expectations in the same change. Network behavior belongs to the product's own
Playwright spec.

The review is done when every row in scope has passed on each profile, the quiet read finds
zero defects, and you have inspected the running surface yourself. Report a link to the thread
and placement, emulation and physical-device evidence separately, and for each defect the
input, viewport and failing interaction, repeated after the fix.
