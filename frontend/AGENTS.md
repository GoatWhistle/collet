# Frontend rules

These rules override any skill's recommendations. The repo-wide rules in the
[root `AGENTS.md`](../AGENTS.md) apply too. On 5 December 2026 the user replaced the Vite app with
Next.js and shadcn/ui, light and dark themes, Three.js scenes with own GLSL shaders and motion everywhere;
this file records that decision.

## 1. Hard limits

- A `.ts/.tsx/.css` file is at most 250 lines; split by responsibility. At most 20 source files
  per folder. Generated `src/lib/api/schema.gen.ts` and vendored `src/components/ui/` are exempt.
- No comments in code, CSS or config. Exceptions: `// biome-ignore <rule>: <reason>` and
  `@ts-expect-error <reason>`.
- Named exports only. Default exports only where Next.js requires them (`page.tsx`, `layout.tsx`,
  `not-found.tsx`, `error.tsx`, `loading.tsx`, `next.config.ts`).
- Identifiers, file names, dictionary keys and logs are English. Cyrillic lives only in
  `src/lib/i18n/locales/ru/`.

## 2. Stack

- Next.js 16 App Router (read `node_modules/next/dist/docs/` before using an API you have not
  used here), React 19, TypeScript strict with `noUncheckedIndexedAccess`.
- UI: shadcn/ui (`radix-nova` style, Radix primitives) in `src/components/ui/`, added with
  `npx shadcn@latest add <name>`; Tailwind CSS 4; icons `lucide-react`; motion `motion/react`.
- 3D: `three`, `@react-three/fiber`, `@react-three/drei` helpers only for controls and layout.
  Every surface uses our own GLSL ES 3.00 shaders from `src/components/three/shaders/` through the
  factories in `src/components/three/materials/`; no `MeshStandardMaterial` or HDR files. Scenes
  render inside `SceneCanvas`, which checks WebGL2 and shows its fallback without it.
- Data: TanStack Query hooks in `src/lib/api/queries/` over `openapi-fetch` and the generated
  schema (`npm run api:types` with the backend running). Components never call `fetch` directly.
  The browser talks to `/api/v1/*`; the route `src/app/api/[...path]/route.ts` proxies it to
  `API_UPSTREAM` (default `http://localhost:8000`).
- No mocks: screens show only data the backend returned. A missing endpoint shows `ErrorState`
  with retry. No fixtures, fake arrays or `initialData` literals.
- Lint and format: Biome (`npm run lint`). No frontend tests and no scripted browser journeys;
  `npm run shots` only renders PNGs for visual review.

## 3. Structure

```text
src/
  app/            routes; a page composes features, no own logic; api/[...path] proxy
  features/<name> one user scenario per folder with its components and hooks
  components/ui   shadcn components (vendored)
  components/three  shaders, materials, stage, machine models, part model
  components/layout  header, providers
  components/states  ErrorState, ConfirmDelete, NoWebgl
  lib/api         client, schema.gen.ts, queries
  lib/i18n        locales/{ru,en}/<ns>.json, resources.ts, translate, provider, formatters
```

Features do not import each other; pages wire them. Shared pieces move to `components/`.

## 4. Texts

- RU by default and EN. Every UI string comes from `src/lib/i18n/locales/{ru,en}/<ns>.json`
  through `useT().t("ns.path", vars)`; keys are typed, so a typo fails typecheck. Plurals are
  objects with `one`, `few`, `many`, `other` and a numeric `count` var.
- No literal text in JSX, `aria-label` or `placeholder`. Numbers, dates and sizes go through
  `formatNumber`, `formatDate`, `formatSize` from `@/lib/i18n`.
- Errors render through `errorKey(error)`: `errors.api.<code>`, else `errors.kind.<kind>`; the
  backend `message` never reaches the UI. Backend text (LLM output, case data) renders as is.
- Copy is minimal: a title, one short line where needed, labels. No separators made of dashes,
  dots or pipes.
- Every page sets its title with `useDocumentTitle`.

## 5. Visual system

See `DESIGN.md` (revision r4, the instrument system). Light and dark themes: a surface ladder
(`bg-canvas`, `bg-sunken`, `bg-surface-1..4`), bevel and elevation tokens, `panel`, `panel-glass`,
`well`, `eyebrow` and the other utilities in `src/app/styles/`, one font family (Geist). One signal
accent (`--signal`, T1 cyan; `text-signal-ink` for text on either theme) for selection and live state, `--success`, `--warning`, `--danger` for status. Colours only through
CSS variables and Tailwind theme classes; 3D colours come from `--scene-*` tokens via
`scenePalette()`. Status is never colour alone: icon or word. Fewer words: no captions, counts or
labels that do not change what the engineer does; no backend codes on screen.

## 6. Motion

- UI transitions with `motion/react`: under 300 ms, ease-out, exits faster than entries, no
  springs with overshoot on UI chrome. Layout changes use `layout`/`AnimatePresence`.
- 3D motion is continuous and purposeful: machines move their real axes, parts travel the route.
  Values ease with exponential smoothing in `useFrame`; never allocate objects every frame.
- `prefers-reduced-motion`: `MotionConfig reducedMotion="user"` softens UI motion; scenes slow
  idle motion and keep state changes.

## 7. Accessibility

- Contrast at least 4.5:1 for text and 3:1 for UI parts. Touch targets at least 44 px on phones.
- Visible `:focus-visible` everywhere. Every 3D interaction has a DOM equivalent (a button list
  or tabs) reachable by keyboard; canvases are decorative (`aria-hidden`) or labelled images.
- Layout works from 375 px.

## 8. Verify

`npm run verify` runs the rule script, typecheck, lint and the production build. Then, with the
stand running, `npm run shots -- --base http://localhost:5173 --routes "/,/runs/new" --themes light,dark` and look at
every PNG. Report the routes captured and give the person a hand-check list.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
