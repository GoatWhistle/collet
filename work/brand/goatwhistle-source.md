# GOATWHISTLE source mark

Inspected 2026-11-26, Europe/Moscow. The user asked to locate the team's goat in Telegram
downloads and refine it for the brochure back. The original file was opened read-only and
has not been changed.

## Current decision

The user's later correction supersedes the refinement brief below: preserve the original goat
exactly, especially its whistling action, original whistle, grey backing and soft grey waves.
`goatwhistle-mark-v2.png` is rejected and must not be used in the brochure. Do not interpret the
historical imagegen prompt as an active logo instruction.

The untouched source JPEG is the selected asset for exact visual fidelity. Native SVG tracing
was explored and rejected: the available JPEG does not yield a sufficiently faithful smooth
vector using the bounded tracing attempts. Do not substitute a traced or generated alternative.

## Source

- File: `C:/Users/mikhailkhorokhorin/Downloads/Telegram Desktop/photo_2025-09-10_20-19-13.jpg`
- Format: JPEG, 640 x 640 px, RGB, opaque white background, 26,986 bytes.
- SHA-256: `5bbfb3f2da56d3418a95e413691e9a19fdf77b88bfce2b768bf2f061a7567825`.
- The date in the filename is not a verified creation date.

This was found by filtering Telegram image metadata for compact/square candidates, then viewing
the actual source. The similarly named `goatwhistle.html` and `goatwhistle.pdf` contain a generic
green square/diamond mark; the portfolio PDF is typographic. Neither is this goat.

## Identifying features to preserve

The mark is a front-facing, friendly goat head. Two tall horns sweep outwards, with warm brown
insets. Small ears extend horizontally below the horns. The eyes are closed, with expressive
curved lids. Two rounded muzzle lobes meet at the central nose and mouth. A short, block-like
yellow/black whistle hangs below the muzzle. Sound waves appear at the lower right.

The combination of the goat's expression, horn silhouette and whistle is the identity. Replacing
it with a stock goat outline, a generic horned shield or a monogram would discard that identity.

## Superseded refinement brief

Preserve the existing proportions and cheerful expression. Rebuild the outer contour and inner
lines with crisp, balanced weights; clean the small joins around ears, muzzle and whistle.
Remove the source's blurred grey shadows and halo. Give the whistle and sound marks clean,
deliberate geometry. Retain a transparent background and provide a strong one-colour reading
for print; horn and whistle accents must remain optional, not required for recognition.

The supplied source is raster-only. No SVG was fabricated or automatically traced. The built-in
image-generation editing tool refined the original directly, preserving its identifiable contour.
A later native vector version should preserve that refined contour.

## Rejected generated refinement

Output: `docs/brand/goatwhistle-mark-v2.png`, 1254 x 1254 px, RGBA, 431,366 bytes.
SHA-256: `0b0a201c70c1105596133b9e75867133b9d3bcf7f18b1a71f1f15409c75bba3a`.

The built-in `image_gen` tool was called once with `transparent_background=true` and only the
source JPEG in `referenced_image_paths`. The prompt requested 2048 px where possible; the tool
returned 1254 px. No resizing, raster edits, tracing or background-removal scripts were applied.

The selected PNG was copied byte-for-byte from the tool's saved output:
`C:/Users/mikhailkhorokhorin/.codex/generated_images/01a2148b-be60-78d2-ac17-7452cb2cf18c/exec-63be8ad8-52ce-4066-a87c-82b8f3cf2a1f.png`.
The default output and original source both remain in place.

Inspection: opened the saved workspace PNG, confirmed an alpha range of 0..255 and transparent
margins, then rendered source and refinement side by side on a white browser canvas. The refined
asset retains the goat's expression, horns, ears, cheeks and whistle while cleaning the line
weights and replacing the blurred sound waves with two crisp arcs. Its white face interiors are
intentional; the exterior is transparent. The comparison screenshot is an ignored working
artifact at `.local/brand-inspect/refined-white.png` in the isolated worktree.

This is a high-resolution raster asset, not a vector export or a physical print proof.

## Rejected deterministic vector traces

Trial: `docs/brand/goatwhistle-mark.svg`, native paths only, 640 x 640 viewBox, 403,490 bytes.
SHA-256: `15fc5cd656cc513ce84ccceb82559b195d3a88b720eadae3104019b40d64dd81`.
It contains 1,329 paths and no embedded raster image, external references or scripts. The source's
white background was preserved. No symmetry adjustment, whistle normalization or new sound arcs
were drawn. Native XML normalization added the viewBox and accessible title and removed generator
comments; it did not alter the traced paths. The trial SVG was discarded from the deliverable
directory after visual inspection; it is not an approved logo asset.

Tool: `vtracer==0.6.15`, installed only in the isolated worktree's ignored `.local/vector-tools-313/`.
The source JPEG was passed directly to `convert_image_to_svg_py` using Python 3.13 with these
parameters:

```text
colormode=color
hierarchical=stacked
mode=spline
filter_speckle=1
color_precision=8
layer_difference=4
corner_threshold=60
length_threshold=3.5
max_iterations=10
splice_threshold=45
path_precision=3
```

Three trace settings were compared on a white Chromium canvas at the source's exact 640 x 640
size. Mean absolute RGB difference, all 409,600 pixels and three channels on a 0..255 scale:
high-colour trace 2.76055; balanced trace 3.17109; defaults 3.24157. The high-colour trace was kept
because it retains the most source detail. The comparison is a digital approximation test, not
an assertion of exact equivalence or print quality.

All initial native traces introduced edge or colour-band artifacts, especially around JPEG-softened
contours and the grey sound waves. The lowest digital error was not sufficient visual quality.
The SVG cannot restore an unavailable original vector master.

A final bounded retry tested exactly two smoother spline settings with no raster preprocessing:

| Setting | Speckle filter | Colour precision | Layer difference | Segment length | Corner / splice |
| --- | --- | --- | --- | --- | --- |
| A | 16 | 5 | 24 | 8 | 60 / 45 |
| B | 32 | 4 | 32 | 10 | 80 / 60 |

Both kept stacked colour mode, ten iterations and path precision 3. Setting A smoothed contours
but merged the original whistle's bright yellow and black details into a bar and visibly banded
the soft waves. Setting B also closed the ear negative spaces and lost the waves. Both were
rejected. No further tracing is proposed without a better original master. The unchanged JPEG
preserves the whistling action and remains the sole selected source.

Comparison screenshots in the isolated worktree: `.local/brand-inspect/goatwhistle-vector-compare.png`
for three trace settings and `.local/brand-inspect/goatwhistle-original-vs-vector.png` for the final
discarded trace beside the original, each at 640 px. The last two failed smoothing candidates
were inspected in `.local/brand-inspect/goatwhistle-smooth-compare.png`. These are browser renders
for viewing, not raster edits or proposed selections.

Official tracing project consulted: [VTracer](https://github.com/visioncortex/vtracer). The first
Python 3.14 conversion exited without output; rerunning with the installed Python 3.13 succeeded.
No source image was edited or resampled.

## Historical editing prompt for rejected v2

```text
Use case: precise-object-edit / logo-brand refinement.
Asset type: the existing GOATWHISTLE team mascot symbol for the back of a printed jury brochure.
Input image 1 is the edit target and the identity source. Refine this exact goat logo; preserve its recognizable overall silhouette, proportions, character and friendly expression.
Keep the front-facing head, two broad triangular horns sweeping upward and outward, the warm brown horn insets, small horizontal ears, curved closed smiling eye marks, the two large rounded muzzle/cheek lobes, the central nose and mouth, and the short yellow-and-black whistle directly below the mouth. Keep two sound arcs to the lower right of the whistle.
Improve only drawing craft: balanced smooth curves, a consistent bold black outline weight, optical symmetry of the face, clean joins, well-spaced negative spaces, and precise whistle details. Make the whistle unmistakably a whistle rather than teeth. Replace the old blurred grey sound marks with two crisp, evenly spaced black arcs.
Flat, clean, vector-like raster artwork with crisp high-resolution antialiasing. Solid black lines, restrained warm brown horn insets, a clear warm yellow whistle accent. Keep white interior face fills where needed; the outside background must be genuinely transparent with an alpha channel.
Square canvas, preferably 2048 x 2048 px, complete logo centred with generous transparent margins around the horns and sound arcs, no cropping. Suitable for printing a compact mark on a light brochure.
Do not change to another goat, stock icon or different mascot. No words, letters, wordmark, caption, badge, frame, patterned background, gradients, shadows, glow, blur, texture, photographic treatment or 3D. No extra horns or additional objects. Preserve the identity in the supplied image; this is a refinement, not a redesign.
```
