# Chat visual review

2026-12-01. Scope: the local chat specimen in all three placements, its empty and populated states, and the transition between them.

| Finding | Change | Verification |
| --- | --- | --- |
| Empty conversation (revised after user review). | Centered an original two-balloon conversation mark and one line of text. Kept the composer at the bottom in all placements. | Verified the horizontal center, bottom inset and input position before and after the first typed message on desktop and emulated phone. |
| Starter branding used stock Lucide controls and loaded Inter independently of the task (2, 10). | Replaced the icon sheet with local geometric symbols, removed repeated thread glyphs and used system UI type. | Inspected rendered controls and retained accessible names. |
| White surfaces, outlined cards, side-striped errors and repeated radii obscured the transcript hierarchy (3, 11, 19). | Used neutral surfaces, grouped sender text and attachments into bubbles, moved timestamps below, expressed failure in text and gave its retry action a stable position. | Reopened history, retried the failed response and inspected both data presentations. |
| The answer gave averages without showing how the samples compared. | The plot shows the paired results on the same scale with a direct value at each endpoint. Copy includes the samples. | Opened the underlying table, checked clipboard contents and corrected wrapped two-digit values found in the first screenshots. |
| First send and follow-ups had identical motion. | A first turn changes the whole view. Subsequent turns animate the new answer only. | Chromium with standard motion, WebKit with reduced motion. Input focus stayed in the composer after sending. |

Browser checks used Playwright on loopback. The empty and populated views passed axe scans. Dragging, history, retry, close/reopen and send were exercised separately from the starter frontend suite. The latter passed 36 repository checks, 290 unit tests and 20 end-to-end cases through `npm run verify:full`. Phone coverage was emulated.

Latest review exercised short questions, multiline text and a long unbroken word at 1440 and 375 px, plus the 350 px right panel on desktop. Rechecked copying, inline tables, recovery, opening the data source, and visibility of the latest reply after sending.

The 18-exchange conversation covers lists, code, a quotation, a chart, a table and a retry. Desktop Chromium and emulated iPhone WebKit passed in all three placements. Message corners have a continuous outline. Reply text and chart captions share their left edge in every placement. The touch copy control keeps a 44 px target while its hidden row occupies 26 px. Retrying replaces the failed turn in place, and sending appends to the existing transcript. A keyboard scan found an inaccessible horizontal code scroller in the 350 px dock. After making it focusable, axe reported zero violations in that view.
