---
name: chat-design
description: "Use when choosing a product chat placement or designing its empty state, message bubbles, rich replies and composer in a reviewable prototype."
---

# Design a product conversation

Start with one question a user would actually ask about a particular object. Identify what
they need to see in the reply and what they will do next. For a product proposal, record
that exchange and its return path in the existing screen spec and the relevant chat section
of the design system. Use [frontend-design](../frontend-design/SKILL.md) on that screen.

## Choose the placement

| User's task | Desktop | Phone |
| --- | --- | --- |
| Revisit and compare several conversations | Dedicated page with thread history | Conversation first. History opens separately and returns to the selected thread. |
| Ask about an open record, chart or file | Resizable side panel with the object alongside it | A source opens in its own view. Returning restores the thread and draft. |
| Ask a quick question from another screen | Launcher and floating widget with close and expand | Open a full-height conversation from the launcher. Closing restores the underlying task. |

Use the placements the brief calls for. In the template gallery, top navigation compares
all three on the same conversation. In a product, enter from the action or object that owns
the question. For a resizable pane, make the visible handle draggable, give its separator
a keyboard range and stop at widths where the conversation and source remain usable.

## Compose the conversation

- Use the project's semantic surfaces, type, spacing, focus and motion tokens. Keep template
  examples neutral. Give the conversation its own recognizable mark in the header, launcher
  and empty state. Put the product identity in the surrounding workspace.
- Center the chat mark and one short localized invitation in the empty space above the
  composer. The first send replaces this space with the transcript. Keep the composer at
  the same bottom edge in both states.
- Use left-aligned incoming and right-aligned outgoing bubbles. A tighter corner can indicate
  the speaker while preserving one continuous outline. Give the text the full inner width.
  Keep sender identity accessible through the message's name. In this two-party layout the
  transcript needs neither repeated marks nor visible author headings.
- Let a one-line answer fit its text. A table or chart can use the available reading width.
  Align the first line, figure and source with a shared inset. Reveal time and copy on hover
  or keyboard focus. On touch, provide a tap to reveal and dismiss those actions, with room
  for the finger. Revealing metadata should preserve line breaks and reading position.
- Rehearse a single long exchange. Choose a sentence for a verdict, a table for exact values,
  a chart for a relationship, a list for choices, steps for a procedure, code for something
  runnable and a quotation for reusable wording. Include units, a source and a recoverable
  failure where the scenario supports them. Attachments, voice and streaming need their own
  behavior only when the product supports them.
- Use [motion-spec](../motion-spec/SKILL.md) for the chosen transitions. Open and close from
  the pane's anchored edge. Animate the first transcript once, then only the newly inserted
  or retried answer. The divider follows the pointer directly. Reduced motion reaches the
  same layout and focus target immediately.

## Show the decision

Run `python work/design/chat/preview.py` from the repository root to inspect
[the reference conversation](http://127.0.0.1:4186/?thread=review#side) and
[the empty chat](http://127.0.0.1:4186/?start=new#page). The
[preview guide](../../work/design/chat/README.md) maps the three placements to the inspected
RWB, Morrow and InterRAO implementations. For a new hack, show the reviewer the product's
own question, object, artwork and supported placements in its running catalog. Share a link
to that state. Carry the selected design into [chat-delivery](../chat-delivery/SKILL.md).
