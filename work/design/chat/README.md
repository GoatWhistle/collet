# Chat interaction preview

Run `python work/design/chat/preview.py` from the repo root. Open [the long conversation](http://127.0.0.1:4186/?thread=review#page), [a new chat](http://127.0.0.1:4186/?start=new#page) or [your last conversation](http://127.0.0.1:4186/). The server listens on loopback. The specimen uses the README mark, system UI typography, project semantic colours and motion tokens. The control symbols are local to the chat.

## Try the surfaces

The navigation links open a [dedicated chat](http://127.0.0.1:4186/#page), a [right-hand panel](http://127.0.0.1:4186/#side) and a [floating widget](http://127.0.0.1:4186/#widget). They share a conversation and drafts. The sidebar, panel and widget have independent draggable edges on desktop. Each accepts arrow keys, Home and End. The widget starts with its launcher on phones.

- Open **runs.csv** below a reply. On desktop, read the source alongside the same conversation. Drag the divider or focus it and use the arrow keys. Home and End select its limits.
- Expand the conversation, enter a draft, close the chat and use the chat launcher. The draft and thread survive the round trip. Each conversation owns its draft. Browser storage also retains them on reload.
- Open **Условия сравнения** in history. Retry the failed reply and compare it with the original question. **Исходные измерения** uses a table instead of a chart. Copying either attachment includes its values as text.
- Open **Разбор измерений** in history to read 18 exchanges about the same measurements. Scroll from the initial verdict through a chart, source table, code, repeat plan and report quotation. Retry the final question to get the handoff summary. Copying a reply includes its list, code or quotation.
- On a phone, history, the conversation and the source take turns occupying the viewport. Enter sends, Shift+Enter inserts a newline and an IME composition keeps ownership of Enter.

Two overlapping speech balloons identify the chat in the header, launcher and favicon. The README mark identifies the project in the history and source headers. Russian sample copy uses neutral entities A and B. Both the chart and table derive from the same three synthetic runs in `measurements.js`. Replies and retries run locally. A product backend, model streaming, network recovery and authenticated history are outside this review build.

## Reference decisions to review

The empty state pairs the conversation mark with a single line of text. The composer remains anchored when sending. The outgoing bubble sits on the right, with the action colour and a tighter bottom-right corner. The incoming bubble sits on the left, with a tighter top-left corner. Text, chart captions and source links start at the same inset. Hovering over a message or moving keyboard focus to its actions reveals the time and copy button. On touch, tap a bubble to reveal them and tap again or outside to dismiss. The transcript keeps its position. See [Morrow's outgoing message](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/shared/styles/compose.module.css) and [incoming message bubble](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/shared/ui/data-display/message-bubble/message-bubble.module.css).

| Implementation inspected | What this preview tests |
| --- | --- |
| [RWB message renderer](https://github.com/GoatWhistle/rwb/blob/b24b3d5/frontend/src/features/chat/message.tsx) | A chart or table attached to the answer, with readable values and a route to its source. |
| [Morrow consultation surface](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/features/consultation/consultation-workspace/use-chat-surface.ts) and [failed reply](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/features/consultation/failed-reply/failed-reply.tsx) | Closing the surface preserves the thread. Retrying replaces the failed reply in place. |
| [InterRAO message renderer](https://github.com/GoatWhistle/interrao/blob/df382eb/frontend/src/features/chat/ui/MessageItem.tsx) and [workspace history](https://github.com/GoatWhistle/interrao/blob/df382eb/frontend/src/pages/workspace/ui/useChatHistory.ts) | A reply can reveal the relevant workspace object. The mobile return action takes the user back to the same conversation. |

## Motion and verification

| Trigger | Feedback |
| --- | --- |
| Open, dock or expand | The receiving pane appears from its anchored edge with the product panel token (260 ms). |
| Close the panel or dismiss history | Short exit (110 ms), followed by focus return. Opening history also fades its backdrop. |
| Change threads or copy | Content or the confirmation glyph fades in with the fast token (160 ms). |
| Open a new thread | The mark and caption fade in together (160 ms). Reduced motion presents both immediately. |
| First submission | The transcript fades in over 200 ms. The composer keeps its position and input focus in all three placements. |
| Follow-up or retry | The answer rises 4 px over 160 ms for a follow-up, 6 px over 200 ms for a retry. Earlier messages stay still. |
| Drag the divider | Width follows the pointer directly. Reduced motion skips the entrance and exit effects. |

Reviewed at 1440 × 900 in Chromium and 375 × 812 in WebKit emulation. The interaction pass covered clipboard on desktop, keyboard and pointer resizing, close/reopen, mobile history dismissal, draft recovery on reload, new threads, multiline input and retry. Reduced motion was checked separately in Chromium. Axe reported zero violations in the full conversation, docked conversation, closed surface and phone history states after transitions settled. Physical mobile keyboard behavior still needs a device run.

For a new hack, choose the placement and identity with [chat-design](../../../skills/chat-design/SKILL.md).
Use [chat-delivery](../../../skills/chat-delivery/SKILL.md) to wire the selected interactions to the product.
[Chat review](../../../skills/chat-review/SKILL.md) includes a runnable browser check for this specimen and the cases to carry into the product's own tests.
