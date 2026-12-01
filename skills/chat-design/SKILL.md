---
name: chat-design
description: "Use when designing a product chat: placement, fit to a hack's design tokens, bubbles, rich replies and empty state, or cutting repetition and visual noise."
---

# Design a product conversation

Start with one question a user would actually ask about a particular object, what they need to
see in the reply and what they do next. Record that exchange and its return path in the screen
spec and in `frontend/DESIGN.md`: the placement and chat parts under Components, the exchange
in the jury's working scenario, the transitions in Interaction timelines. Use
[frontend-design](../frontend-design/SKILL.md) on that screen. The plain-JS
[preview](../../work/design/chat/README.md) is the reference for every decision below.

## Choose the placement

| User's task | Desktop | Phone |
| --- | --- | --- |
| Revisit and compare several conversations | Dedicated page with thread history | Conversation first. History opens separately and returns to the selected thread. |
| Ask about an open record, chart or file | Resizable side panel with the object alongside it | A source opens in its own view. Returning restores the thread and draft. |
| Ask a quick question from another screen | Launcher and floating widget with close and expand | Open a full-height conversation from the launcher. Closing restores the underlying task. |

Use the placements the brief calls for, entered from the action or object that owns the
question. A resizable pane drags by its visible handle, takes arrow keys, Home and End on its
separator, and stops at widths where the conversation and the source both stay usable.

## Fit the hack's design system

The chat wears the hack's identity. Its CSS reads the shared token vocabulary plus the
`--chat-*` roles that [chat.tokens.css](../../work/design/chat/chat.tokens.css) maps at zero
specificity, so any role the product sets wins. In a hack's repository
`python3 work/design/chat/preview.py` renders its own `frontend/` tokens, fonts and
`public/favicon.svg` mark. Add `--port 4187 --frontend <path>` for another frontend, or for a
scratch directory whose `src/shared/styles/tokens/` holds an unapplied candidate. The startup
lines list the token files and fonts it loaded and every token the chat reads that the hack
lacks. Add each missing name to the hack's token files until the line reads
`Missing tokens: none.`: a missing token silently drops its style.

Set a role only where the default mapping fails the product: a brand colour too loud for long
outgoing text, a radius scale too sharp for speech balloons, an incoming surface that vanishes
on the canvas. A role that differs per theme goes in both theme blocks of `semantic.css`, the
only token file `theme-parity` allows to scope themes (Gleam sets `--chat-incoming` there). The
`contrast` rule checks semantic pairs only, so axe in the browser proves an overridden pair such
as `--chat-outgoing-text` on `--chat-outgoing`.

## Compose the conversation

- Give the conversation its own mark, coloured by `--chat-mark-*`, in the header, launcher and
  empty state.
- Center the chat mark and one short localized invitation above the composer. The first send
  replaces it with the transcript. The composer keeps the same bottom edge in both states, and
  a short thread sits right above it.
- Align incoming bubbles left and outgoing right. The tighter `--chat-bubble-tail` corner marks
  the speaker within one continuous outline. Group a question with its answer and separate
  turns with more space than the parts of one turn.
- Let a one-line answer fit its text; a table or chart takes the reading width. The first line,
  figure and source share one inset. Time and copy appear on hover or keyboard focus; on touch,
  a tap reveals and dismisses them with room for the finger, keeping line breaks and reading
  position.
- Rehearse one long exchange. Use a sentence for a verdict, a table for exact values, a chart
  for a relationship, bars with spread for averages, a statistics list for numbers the reader
  compares, a banded scale for where a value falls between agreed thresholds, a list for
  choices, steps for a procedure, code for something runnable and a quotation for reusable
  wording. Include units and a recoverable failure where the scenario has them.
- Back each claim with a numbered citation attached to its word and before the period, and
  list the sources under the reply. A citation opens the exact rows or quoted words, tagged
  with its number. Separate blocks by space; the sources or attachment link is the one footer
  with a rule above it. The [answer anatomy](../../work/design/chat/README.md#answer-anatomy)
  shows each block.
- When the evidence leaves the answer open, add one doubts note: a confidence level and the
  specific gaps, each a fact the reader could check. Doubts that apply to every answer belong
  in the product's help, not in replies.
- Attachments and streaming get their own behavior when the product supports them. Spoken
  input and replies read aloud follow [chat-voice](../chat-voice/SKILL.md).
- Specify the transitions in scope with [motion-spec](../motion-spec/SKILL.md), starting from
  the preview's motion table. Panes open and close from their anchored edge, the first
  transcript animates once, later only the inserted or retried answer moves, and the divider
  tracks the pointer. Reduced motion reaches the same layout and focus target at once.

## Keep it quiet

Noise is any word, mark, colour or control a reader meets twice or does not need for the next
step. Read the rendered thread top to bottom and cut every instance:

- **Identity once per view.** Alignment and the accessible name identify the speaker inside
  the transcript. The chat mark appears once (the empty state hides the header's copy) and the
  product name stays in the workspace chrome.
- **Label once per view.** The thread title sits in the header, units in the column header or
  axis, the file name on the source link. A chart caption names only what the reply text does not.
- **One answer per reply.** A reply opens with the answer in one sentence, adds at most one
  block, and ends when the information ends. A later answer points back to a number instead of
  restating it. When an LLM writes replies, put these rules in its prompt and check them on the
  seeded questions.
- **Colour carries meaning.** The action colour marks the user's own messages, the primary
  control and the one data series the answer is about; everything else uses surface and text
  tones.
- **Controls where the task is.** The composer holds send and, when supported, the microphone.
  Retry lives on the failed reply, copy in the revealed metadata. Starter prompts appear only
  when the brief supplies real tasks for them.
- **Copy** follows section 4 of `frontend/AGENTS.md`.

## Show the decision

In the hack's repository, replace the preview's fixtures with the product's question,
object and data: seeded threads and replies in `journal.js`, the long thread in
`review-thread.js`, values in `measurements.js` and `results.js`, and the source panel and
`{{PRODUCT}}` name in `index.html`. Give the reviewer links to the long thread in each
placement in scope (`/?thread=review#page`, `#side`, `#widget`) and to the empty chat
(`/?start=new#page`).

The design is done when the preview prints `Missing tokens: none.`, both themes have been reviewed
in the hack's tokens, a quiet read finds zero repeats, and `DESIGN.md` records the placement,
each overridden role with its reason, the chat mark and the motion rows. Carry it into
[chat-delivery](../chat-delivery/SKILL.md).
