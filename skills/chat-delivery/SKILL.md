---
name: chat-delivery
description: "Use when implementing or repairing a product chat with conversation history, drafts, a composer, message rendering or delivery and retry behavior."
---

# Deliver the chat journey

Start with the chosen placement, the screen spec, the project's shared controls and its API
contract. Follow [frontend-delivery](../frontend-delivery/SKILL.md) for the surrounding
journey. If a visual decision is open, take just that decision through
[chat-design](../chat-design/SKILL.md). The [reference preview](../../work/design/chat/README.md)
runs on local fixtures. Product history, replies and sources go through the product API.
In the React starter, keep server-backed thread queries with the owning entity, compose and
retry in the chat feature, and source navigation in the page that owns the referenced object.
All supported placements can use the same transcript and composer.

## Keep conversation state independent of its pane

- Distinguish thread identity, message identity, the draft and the current surface. A resize,
  expand, close or source visit changes the surface. It must preserve the selected thread,
  draft and messages. Give each thread its own draft. Use the project's storage policy for
  reloads and scope persistence to its workspace and user.
- Anchor the composer outside the scrolling transcript. Grow multiline input to a bounded
  height. Give the field group one visible focus indicator, disable empty sends, and keep
  focus after sending. Enter submits, Shift+Enter inserts a line and IME confirmation
  completes composition. On phones, account for the visible keyboard and safe area.
- A source action opens the actual referenced object. Preserve the thread and reading
  position for the return. Closing a pane returns focus to its opener. Dismissing phone
  history returns focus to the control or the newly selected conversation.

## Deliver one logical turn

1. On submit, capture the thread and a stable request identity. Record the outgoing text
   once. Keep a pending state attached to that turn. While it is pending, switching threads
   must leave the result bound to its original message. Guard repeated activation according to
   the API's delivery contract.
2. Render the server's supported content blocks with semantic components. Keep a code block
   keyboard-scrollable when it overflows. Give charts readable values and tables proper
   headers and units. Render text through the normal escaped text path. Resolve sources
   through their stable object IDs. Serialize the complete reply for copy, including code,
   list order and chart or table values. Announce clipboard success or failure.
3. Keep a failed turn in place with a retry control and the original question. Use the API's
   deduplication or reconciliation semantics if delivery is uncertain. A successful retry
   replaces the failed reply once. Show the missing-service state when a chat endpoint has
   yet to be implemented.
4. Append or replace only the affected turn. Keep earlier messages mounted when possible.
   Follow a user's send to the newest reply. While they read earlier messages, preserve
   their position as updates arrive. For a streaming endpoint, reconcile partial content
   by message ID and announce completion without reading out every token.

Use project dictionaries for interface copy, localized units and accessible names. Keep
speaker identity and timestamps in the message model. Where the brief requires uploads,
voice or background delivery, model the actual permissions and failure paths of that
transport. The visible controls should correspond to implemented actions.

Verify the real success, failure and return path through [chat-review](../chat-review/SKILL.md).
Report the tested route, seed or object ID, and which behaviors still depend on the stand.
