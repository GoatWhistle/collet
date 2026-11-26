# What the system must explain

Use the sheet as a design conversation with the P0 scenario. For each relevant family identify
its screen, its owner in code, and the example or transition a reviewer can inspect. Group
unused families in one brief scope note with the reason. Keep planned concepts visibly distinct
from an interactive sample and from behavior verified in the running product.

| Family | Decision to capture | What the reviewer should be able to inspect |
| --- | --- | --- |
| Surface and meaning | Map the brand palette to canvas, raised and sunken surfaces, selection, focus, action and statuses across the supported themes. Define what the accent means. | The same busy or failed object on both backgrounds, with a non-color signal. Show text and icon contrast against their actual surface. |
| Type and layout | Assign roles for headings, body, labels, values, units, source references and identifiers. Specify local fonts, weights, Cyrillic/Latin coverage, spacing, radii, borders, elevation and layer order. | An annotated domain component with spacing and baseline measurements read from candidate tokens. Show page, raised panel and overlapping sheet together to make depth legible. |
| Identity | Define how wordmark, isolated symbol and lockup are used, their protected space and small-size treatment. Reuse supplied masters. | Mark on actual header and tab, icon at favicon size, masked app icon, link/social card with a real title; show alternative backgrounds and local asset/licence sources. |
| Controls and selection | Assign button hierarchy and pending behavior. Specify validation, checkbox versus radio versus switch, ordinary select versus searchable list, and action-menu consequences. | Enter invalid input, fix it with the value retained, select by keyboard, run an action, dismiss the menu and regain focus. Include disabled and busy states with an explanation where needed. |
| Navigation and feedback | Define tabs, deep links, back behavior, dialog versus sheet, tooltips, notifications and their priority. Choose when to retain old content during refresh. | Open an overlay from a real object; show header, backdrop, underlying focus behavior, cancellation and return. Show loading, empty, partial/stale, error and recovery on the same surface. Include a working exit from 404. |
| Domain and data | Identify the list item, detail, status vocabulary, relationships, units, freshness, evidence and next action. Explain how to distinguish unknown, zero, stale and conflicting values. | Follow one object across list, detail and result. Where relevant, inspect a chart at a timestamp, its source reading and associated event/snapshot. Add a raw log or terminal only when the workflow needs it. |
| Conversation and documents | When in scope, define roles of speakers, delivery lifecycle, attachment limits, voice, citation provenance and review/confirmation of a draft. | Preserve the selected object and input through queued/failed delivery and retry. Open the cited evidence, return to the reply, edit a draft, and observe what confirmation changes. |
| Capture and live input | When in scope, specify permission, unavailable device, capture, preview, retake, attach, cancellation, active/listening and interrupted states. | Exercise the local sample sequence. Distinguish recorded, simulated and future behavior in the catalog. Preserve prior work if permission is denied or the stream drops. |
| Motion and access | Name each meaningful trigger, property, duration/easing token, interruption and reduced-motion equivalent. Specify focus order/return, accessible names, status announcements, touch targets and behavior at narrow widths. | Replay a real state transition, interrupt it, then repeat with reduced motion and keyboard. Read the timing from its token. Walk the mobile P0 end to end where the product ships on phones. |

## Derive the domain family afresh

In a diagnostics product the selected vehicle owns the scanner connection, fault, timestamped
readings and draft work order. A disconnected scanner changes which action is available and
whether readings can be trusted. Those relationships shape layout and recovery.

For a timetable planner, the corresponding chain might be a class, a room conflict, competing
booking evidence and a revised timetable. Show both time intervals on one scale, preserve the
selected class while a room is reselected, and show what happens if the slot was just taken.
The data shape and recovery action justify a different composition even with the same controls.

Record the project's chain in one line. For its critical transition write **starting object,
trigger, visible change, retained context, recovery, source of truth**. Use that same transition
in the spec, the catalog and the product acceptance check.
