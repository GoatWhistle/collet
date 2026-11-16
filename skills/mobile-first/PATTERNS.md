# Desktop pattern → phone pattern

Every desktop element gets a phone answer from this table before code. The phone keeps every
function of the desktop; only the arrangement changes. A row with no phone answer is a design gap,
not a reason to hide the feature.

## Layout and navigation

| Desktop | Phone | Rule |
| --- | --- | --- |
| Sidebar or side panel (structure, filters, history) | Bottom navigation tab or a left drawer | Two to five top destinations → bottom tabs; secondary lists → drawer opened by a header button and an edge swipe |
| Two or three panels side by side | One panel at a time, switched by bottom tabs | The work surface (map, canvas, editor) stays mounted; panels slide over it as sheets |
| Chat or inspector column on the right | Bottom sheet with three snaps: collapsed, half, full | The surface above the sheet shrinks to the remaining height, so its own controls stay reachable |
| Header with many actions | Brand mark + title + one overflow menu (⋮) | The overflow menu lists every desktop action, grouped like the desktop menu |
| Floating toolbar on a canvas | Floating action button (+) opening a sheet of tools | Undo/redo and fit stay as one small joined group at the top |
| Hover tooltip or hover card | Tap to toggle, or show the text inline | Information reachable only by hover does not exist on a phone |
| Context menu (right click) | Long press or an explicit ⋮ on the item | The same items as desktop, with icons |
| Nested menu or submenu | One flat list with group headings | Submenus inside a sheet hide items and leave empty space |
| Modal dialog | Full-screen sheet or bottom sheet | Close by a visible button, Esc and the system back gesture |
| Data table | Cards or rows with the two most important fields; details on tap | Wide tables only inside a horizontal scroller marked as such |
| Multi-column form | One column, label above field, the primary button full width at the bottom | Inputs at least 16px text |
| Grid of cards | One column, or two when cards are small and square | Same card component, never a separate mobile card |
| Page with a hero visual | Visual on top filling the free height, the main action below the middle | The visual changes shape (horizontal → vertical) instead of shrinking into a strip |
| Legend, attribution, watermark on a map or canvas | Corner that never moves when sheets open | Licensed attribution stays visible; do not hide it behind a sheet |
| Search box in a header | Icon that expands the field across the header | Results replace the list below, not a popover |

## Controls

| Desktop | Phone | Rule |
| --- | --- | --- |
| Small icon button | 44×44 target, the icon may stay 18–20px | Joined groups share borders, separated by the system divider |
| Button with text and icon | Keep the text for the primary action; icon-only only for universal actions | A primary action never hides until the user types; it shows disabled instead |
| Example chips, quick prompts | One horizontal scroller row, or remove when the screen is crowded | Chips use the system button shape, not pills, when the system has no radius |
| Select with few options | The system `Select`, opening as a sheet of options on a phone | Never a popup that opens off-screen; native `<select>` stays forbidden by `frontend/AGENTS.md` |
| Drag and drop | Long press then drag, plus a tap alternative | Every drag has a tap path (palette tap places the element) |
| Keyboard shortcuts | Visible buttons for the same commands | Shortcuts are an accelerator, never the only path |
| Resizable panels | Snap points | The user drags the sheet handle; the snap set is fixed |

## Content

- Truncate one line with ellipsis only where the full text is one tap away (title opens rename,
  row opens detail). Vertical text and labels cut to three letters are a sign the layout is wrong:
  remove the overlay and rely on the element's own label.
- Long product copy under a heading is the first thing to cut on a phone; the heading and the
  action carry the screen.
- Counts, times and numbers use tabular figures so rows align.
- The phone uses the same icons as the desktop for the same meaning (save state, brand mark,
  status), never a variant.
