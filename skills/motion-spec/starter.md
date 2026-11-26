# Motion reference for a new hack

The working example follows a speaker opening a session, switching the interface language
and changing the theme while writing a note. Use this example to review timing. For a hack,
replace the speaker's journey with the product's P0 task and identify the revision the user
accepted. A different treatment, including an immediate update, can fit that task better.

## Three transitions to try

All times below start at the first visual frame. Each transition has one phase, zero delay,
zero stagger and the same deceleration, `--ease-out` = `cubic-bezier(0.23, 1, 0.32, 1)`.
The sample reads the actual timing tokens for its animation and its legend. Candidate CSS
can change these values together. Capturing a browser snapshot can add time before a reveal.

| Action in the specimen | Moving surface and keyframes | Timeline at starter settings | Commit, focus and interruption |
| --- | --- | --- | --- |
| Follow the session link or its return link | Incoming reading area: opacity 0 → 1 and Y +6 px (`--shift-rise`) → 0 together. The outgoing section disappears immediately. The header and timings stay in place. | 0–200 ms, `--dur-base` | The URL, visible section, title and heading focus change before the first frame. The next action is immediately available. A new action cancels the entrance. Direct links and browser Back/Forward show the destination immediately. |
| Toggle light/dark in either direction | The old viewport stays opaque. A circular clip on the new viewport grows from radius 0 to 150vmax, centred on the theme button. Both palettes keep their own foreground/background pairs. | 0–260 ms, `--dur-panel` | Store the selection on activation. Apply the latest palette in the native snapshot update. Repeated toggles skip an unfinished reveal. Missing View Transitions support applies the palette immediately. |
| Toggle RU/EN in either direction | Only the reading area fades from opacity 0.72 → 1. Global labels update in place. Text reflows directly into its final layout. | 0–160 ms, `--dur-fast` | Update the document language, localized title, time and labels before starting the fade. Keep the route, note, selection and control focus. A second action cancels the first fade and uses the latest language. |

Keyboard activation and reduced motion commit all three changes immediately (0 ms). Changing
the motion preference during playback cancels the current effect. Before first paint, the
specimen reads the saved theme or uses the system palette. System palette changes apply
immediately until the user makes a choice. Reload restores saved theme and locale.
The example uses an in-memory note, retained while navigating between sections.
Verify the actual product's draft persistence and scroll restoration against its screen spec.

## What the starter app already supplies

The example above is an independent review specimen. In the React starter, eligible router
links use the browser's old/new root crossfade with `--dur-base` (200 ms). The theme and
language segmented controls move their selection indicator. Palette and dictionary commits
already work. The circular reveal and the translated-content fade belong to the specimen
until selected and integrated for a product. Inspect the token and keyframe sources when
adapting the component patterns below.

| Interaction family | Starting values for the design review | What to inspect on the actual component |
| --- | --- | --- |
| Button press | Scale 1 → `--press-scale` (0.97) or `--press-scale-surface` (0.99). The control transition tokens provide 80 and 140 ms scale variants. | Record the variant used for press and release. Try dragging off-target and submitting twice while busy. |
| Overlay | `--motion-scale-in`: opacity 0 → 1, Y +4 px → 0, scale 0.95 → 1 in 200 ms. `--motion-scale-out`: opacity 1 → 0 and scale 1 → 0.95 in 140 ms. | Specify the anchor, backdrop timing, when focus is trapped and restored, and how Escape during entry behaves. |
| Content replacement | `--motion-swap-out`: opacity 1 → 0, Y 0 → −6 px, blur 0 → 2 px in 110 ms. `--motion-swap-in`: reverse blur and opacity, Y +6 px → 0 in 160 ms. | Identify outgoing and incoming objects. Specify sequential (270 ms total) or overlapping phases and the accessible state while both are painted. |
| A list appearing together | `--stagger` 40 ms between starts. Four items entering over 200 ms each finish at 320 ms. | Specify the maximum count and how later items appear. Repeated filtering should preserve the selected object and keyboard position. |
| Network and live updates | Skeleton delay 200 ms, minimum hold 300 ms. Spinner delay 400 ms, rotation cycle 800 ms. Existing shimmer cycle 2400 ms. | Document the start/stop condition, cached-data behavior and the reduced-motion static indicator. Request latency is measured separately. |

### Other decisions to make on the P0 path

| When the product includes… | Specify and demonstrate… |
| --- | --- |
| Tabs, filters or segmented controls | Does only the indicator move, or does the panel change too? Give each its own timeline. Switch A → B → C before B has loaded. Tie the visible selection and accessible panel to the last action. |
| A dialog, drawer or bottom sheet | Show opening, closing, backdrop and gesture release. Give the drag a distance or velocity threshold and a button alternative. Specify scroll lock, focus on open, restoration after close and what happens if the panel is reopened during exit. |
| Tooltips and notifications | Separate hover delay, entry, exit and reading time. State what dismisses the message, whether hovering or focusing pauses the timer, and how an announcement reaches a screen reader. |
| Validation or asynchronous submission | Identify the frame when the button becomes busy, when an error is announced, and what happens on a second submit. Keep field values and connect the message to the invalid field. Specify the retry and success transitions. |
| Charts, feeds or live readings | Record which value changes immediately, how a new sample enters, and how selection survives an update. Choose a static treatment for frequent updates. Give a drawn series a finite duration and a reduced-motion end frame. |
| Capture, recording or playback | Separate permission wait, listening indicator, stop acknowledgement and upload. Specify how interruptions release the microphone or camera and which state the user can recover. |

Add rows for the product's own operations. For example, if submitting a recording creates a
draft, identify the instant recording stops, when the draft appears, and how a failed upload
preserves the recording. Measure network latency separately from any visual acknowledgement.
For native page snapshots, check browser support and the lifecycle of the update callback.
[View Transition lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition)
