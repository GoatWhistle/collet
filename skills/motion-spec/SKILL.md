---
name: motion-spec
description: "Use at design-system kickoff or when an interaction changes to specify durations, keyframes, page transitions, theme and language switches, and verify them in a working catalog."
---

# Specify motion for the product

Read the user journey, the supported surfaces and the current motion sources. Use
[animate](../animate/SKILL.md) to choose the treatment and the existing token scale. The
deliverable is an interaction-by-interaction section in `frontend/DESIGN.md` (or the pending
revision), a live example linked from the catalog, and a reproducible check for the accepted
behavior. Keep the implementation status beside each example.

## Document each transition

For every meaningful state change in the P0 route, write:

| Field | What must be reproducible |
| --- | --- |
| Trigger and meaning | Actual control, starting and ending state, what the user learns and which input initiates it |
| Surface and frames | The element that moves, what stays still, property and explicit from/to values, axis, distance and origin |
| Timeline | Duration token **and its resolved milliseconds** for each phase, delay, stagger, easing token and curve, whether phases overlap, total time until visual completion |
| Commit and ownership | When the actual state, URL, focus, language, title, selected object or stored preference updates; which layer owns timing and cleanup |
| Interruption and scope | Two quick actions, reversing, Back/Forward, touch, keyboard, reduced motion, missing APIs, and the behavior of any in-flight work |
| Evidence | Catalog anchor or replay action, source token path, the person's hand check and verified revision. Identify values shown as proposals. |

Compute the end of the timeline from phase start times. For a staggered group, record item
count or cap, last start and last finish. Give indefinite indicators a cycle length and stop
condition. Separate request wait, loading delay and minimum display time from animation time.
A deliberate instant change gets a 0 ms row and a reason. Read exact values from the active
review stylesheet or product tokens when writing and again when applying the design.

## Cover the complete journey

- **Navigation.** Specify entry and exit for forward and return actions, browser history,
  deep links, same-route activations and first load. Identify persistent chrome, the focus
  destination, restored scroll and the point the next action is available. Account for slow
  route loaders independently of the visual transition.
- **Theme.** Name both directions, origin and coverage of the new palette, handling of a second
  click mid-transition, keyboard and system changes, persistence and first paint. Inspect
  foregrounds, overlays and the frame between the two palettes.
- **Language.** Name translated surfaces including controls, validation, numbers, dates and
  the browser title. Specify when `lang` changes, what fades, how long labels wrap, focus,
  scroll, draft and selected entity. Switch twice while editing and return by keyboard.
- **Components and domain states.** Inventory buttons, switches, tabs, menus, dialogs, sheets,
  tooltips, toasts, validation and loading/error/retry where the product uses them. Record
  paired enter/exit values and focus return for overlays. For gestures, describe the drag,
  release, cancellation and tap alternative. For live data, identify which value updates
  immediately and which change warrants a transition. Do the same for the product's signature
  interaction. Group items only when the timing, scope and recovery really are shared.

## Make it reviewable

The [starter choreography](starter.md) includes exact timelines and a runnable reference for
page, theme and locale changes. From the repository root:

```sh
node skills/motion-spec/scripts/build.mjs
python -m http.server 4175 --bind 127.0.0.1 --directory .local/motion
```

Open `http://127.0.0.1:4175/`. The build reads the frontend's current tokens. Pass
`--css path/to/candidate.css` to append self-contained candidate token overrides, or
`--out path/to/index.html` to choose the output. The displayed times follow the computed
values and motion preference. For a new hack, demonstrate the same decisions on its own
P0 screen.

The agent builds the catalog and checks the specified values against the token sources; it does
not drive the browser. The person opens the catalog and uses each action at real speed, reverses
it mid-flight, replays it from both inputs and inspects the reduced-motion result. Run
`node --test skills/motion-spec/scripts/example.test.mjs` after changing the reference. On
approval, apply the revision to the product and give the person a short list of product actions
to repeat in a live browser: the moving property and its duration **as well as** the final
state, since a screenshot at rest proves only the latter. Record what the person checked, the
browser and whether a device was emulated.
