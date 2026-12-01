---
name: chat-delivery
description: "Use when building or fixing a product chat in the app: its token layer, thread and draft state, message rendering, delivery and retry."
---

# Deliver the chat journey

Start from the placement and `DESIGN.md` rows that [chat-design](../chat-design/SKILL.md)
recorded, the screen spec, the project's shared controls and its API contract. Follow
[frontend-delivery](../frontend-delivery/SKILL.md) for the surrounding journey and take an open
visual decision back to chat-design. The [reference preview](../../work/design/chat/README.md)
runs on local fixtures; in the product, history, replies and sources come from the API. In the
React starter, server-backed thread queries live with the owning entity, compose and retry in
the chat feature, and source navigation in the page that owns the referenced object. Every
supported placement reuses the same transcript and composer.

## Port the styling

1. Copy [chat.tokens.css](../../work/design/chat/chat.tokens.css) to
   `frontend/src/shared/styles/tokens/chat.css` with the overrides `DESIGN.md` records, keeping
   the `:where(:root)` selector so product token files win, and `@import` it from `global.css`.
   Move `--chat-wave-step` into `tokens/motion.css` as `--delay-wave-step`, a name `motionMs`
   accepts (Gleam uses the same).
2. Chat CSS modules read `--chat-*` roles and shared tokens only, so the next token revision
   restyles the chat without edits. Lift the preview's `color-mix()` hover and scrim values into
   `chat.css` roles, and cap bubble widths with `--prose-measure`: `css-literals` and
   `page-width` reject both forms inside modules.
3. Build bubbles, composer, metadata and failure from `shared/ui` (`Button` with `pending`,
   `Icon`, `ErrorState`, `Spinner`), adding any missing primitive there. Render the two-tone
   chat mark as a shared component. The preview's inline icons and `{{PRODUCT}}` name are
   placeholders for the product icon set and brand.
4. `npm run rules` passes with the chat in place.

## Keep conversation state independent of its pane

- Distinguish thread identity, message identity, the draft and the current surface. A resize,
  expand, close or source visit changes only the surface; the selected thread, draft and
  messages survive it. Each thread owns its draft. Persist across reloads by the project's
  storage policy, scoped to workspace and user. A storage format change migrates the previous
  key or drops it deliberately.
- Anchor the composer outside the scrolling transcript. Multiline input grows to a bounded
  height. The field group has one visible focus indicator, empty sends are disabled, and focus
  stays after sending. Enter submits, Shift+Enter inserts a line and IME confirmation completes
  composition. On phones, set `enterkeyhint="send"` on the field, add
  `interactive-widget=resizes-content` to the viewport meta in `frontend/index.html` (or track
  the visual viewport), and respect the safe area.
- A source action opens the actual referenced object and the return restores thread and
  reading position. Closing a pane returns focus to its opener. Dismissing phone history returns
  focus to its control or to the newly selected conversation.

## Deliver one logical turn

1. On submit, capture the thread and a stable request identity and record the outgoing text
   once. The pending state belongs to that turn: after a thread switch, the result still lands
   on its original message. Guard repeated activation according to the API's delivery contract.
2. Render each content block the server supports with a semantic component. An overflowing code
   block scrolls from the keyboard. Charts expose readable values and tables carry headers and
   units. Text renders as React text nodes. Citations are structured: the reply carries
   numbered references with a stable document ID, a location (rows, paragraphs, page) and an
   optional quote, and the text marks them by number. Opening one shows the document scrolled
   to the highlighted location. Doubts arrive as their own field (confidence plus gaps), never
   parsed out of prose. Copy serializes the complete reply, including citations, code, list
   order and every block's values, and announces success or failure. A header action copies
   the whole conversation the same way.
3. A failed turn stays in place with a retry control and the original question. Use the API's
   deduplication or reconciliation semantics when delivery is uncertain. A successful retry
   replaces the failed reply once.
4. Append or replace only the affected turn and keep earlier messages mounted. A user's send
   scrolls to the newest reply; while they read earlier messages, their position holds as
   updates arrive. A streaming endpoint reconciles partial content by message ID and announces
   completion once.

The message model carries speaker identity and timestamps. Spoken input follows
[chat-voice](../chat-voice/SKILL.md). Uploads or background delivery, when the brief requires
them, model that transport's real permissions and failure paths. Each visible control maps to
an implemented action.

The journey is done when the success, failure and return path of each placement in scope pass
the matching [chat-review](../chat-review/SKILL.md) rows against the real API. Report the tested
route, seed or object ID, and the behaviors that still depend on the stand.
