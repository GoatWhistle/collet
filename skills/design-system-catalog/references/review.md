# Review the design in a browser

Use the catalog's existing preview command when available. For a static catalog, from the
repository root run `python -m http.server 4173 --bind 127.0.0.1 --directory work/design`,
then open `http://127.0.0.1:4173/design-system.html`. Choose an available port if occupied;
share the actual URL. Check that the intended content loads after a full reload.

## Capture the first view

On a fresh clone, run `npm ci` and `npx playwright install chromium` in `frontend/`, or use
`CHROME_PATH` to select an installed Chrome binary with the frontend dependencies in place.
From the repository root:

```sh
node skills/design-system-catalog/scripts/review.mjs http://127.0.0.1:4173/design-system.html
```

The command opens Chromium at 375 and 1440 CSS pixels. Widths up to 480 use a touch phone
profile. The command saves screenshots and a JSON report in
`work/design/review/`, and fails on page errors, horizontal overflow, broken loaded images or
axe violations in the frontend's WCAG A/AA rules. Use `--widths 1440,1920` for a desktop-only surface or `--out`
for another capture directory. Pass the catalog's real deep link for a particular section,
theme or language and a distinct output directory to compare revisions or states. The report
records the actual document language, declared theme and embedded frame count. The axe pass
checks the host document. Exercise embedded widgets separately and scan their own page when
available. Each run covers the state it visited.

For a large single-page catalog, pair a section's deep link with `--scope '#section-id'` to
review its accessibility during iteration. The report names the selected scope. Check the
whole document for cross-section issues before sharing the revision.

## Exercise the product decisions

For a multistep P0, keep a short, repeatable browser check with the catalog sources. Assert the
selected object, visible consequence of the main action and result after retry. Use accessible
names or roles to drive it. Run it against the same revision you share with the user.

- Start at the mobile or desktop entry the jury will use. Select an object, trigger the
  central action and inspect its result. Change objects and verify that context-specific
  values, conversation and pending actions follow the selection.
- At the critical transition introduce the representative failure, preserve valid input,
  recover, and repeat the action. For a data surface compare value, unit, timestamp and
  provenance before and after changing context.
- Use Tab, arrows where the widget requires them, Enter and Escape. Check focus visibility,
  modal containment, return to the trigger, announced status and recovery from 404. Toggle
  supported themes and locales; inspect long labels at narrow width. Exercise reduced motion
  and an interrupted transition. Check the state change still reads.
- Open the screenshots and inspect copy wrapping, cropping, hierarchy, focus and contrast
  on the actual object. Repeat the affected sequence after a fix. Record the route, conditions,
  expected and observed outcome, and any remaining limitation. Label a simulated microphone,
  device or network path explicitly. Test real hardware or a screen reader separately when
  claiming that coverage.
