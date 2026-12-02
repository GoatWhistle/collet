# Skills catalog

All skills live in this root `skills/` directory. Claude Code discovers them through
`.claude/skills/<name>` and Codex through `.agents/skills/<name>`; both are relative symlinks to
`skills/<name>`. The links are checked in, so a fresh clone has the same skills for both agents.

Edit skills here and read their references from this canonical path. After adding, removing or
renaming a skill, run `bash .claude/scripts/sync-agents.sh` (also called by `setup.sh`) and commit
the link changes with the source. Edits to an existing skill are shared immediately. The groups
below describe their purpose; every group is discoverable from the repository root. Read
`frontend/AGENTS.md` before UI work and `presentation/AGENTS.md` before defense work. Commands and
product paths in frontend skills use `frontend/` as cwd; presentation skills use `presentation/`
as cwd unless a step names another directory. References to files outside a skill use paths
from the repository root; supporting links within a skill are relative to its canonical directory.
In vendor examples, substitute the canonical skill directory for `${CLAUDE_SKILL_DIR}` when
the host does not supply that variable. Keep the working directory indicated by the workflow.

"Manual" uses `disable-model-invocation: true` for Claude and
`agents/openai.yaml` with `policy.allow_implicit_invocation: false` for Codex. Invoke explicitly with
`/name` or `$name`; descriptions are not offered for automatic selection. Shared references may be
read by direct file pointer without invoking a manual workflow. Overlapping vendor toolkits stay manual.

## Frontend

| Skill | Mode | Use for | Origin |
| --- | --- | --- | --- |
| `impeccable` | auto | design, critique, audit, polish, harden, clarify, onboard | pbakaus |
| `ui-ux-pro-max` | auto | UX rules, a11y checks, searchable design data | ui-ux-pro-max |
| `frontend-design` | auto | aesthetic direction for new surfaces | Anthropic |
| `frontend-delivery` | auto | connect the screen spec, real API, phone interaction, audit and downstream jury materials | own |
| `frontend-e2e` | auto | write and run desktop, Android and iOS browser journeys with recovery, traces and phone evidence | own |
| [`chat-design`](chat-design/SKILL.md) | auto | choose a chat placement and review its empty state, composer, identity, bubbles, rich replies and chat tokens | own |
| [`chat-delivery`](chat-delivery/SKILL.md) | auto | connect a conversation to product data, preserving message identity, drafts and recovery across surfaces | own |
| [`chat-review`](chat-review/SKILL.md) | auto | exercise chat in the browser, including touch actions, narrow panes, long threads, retry, voice and token fit | own |
| [`chat-voice`](chat-voice/SKILL.md) | auto | dictation into the composer and replies read aloud: permission, recording, transcription, playback and failure states | own |
| `frontend-audit` | auto | the five audits before polish | own |
| `mobile-first` | auto | phone layout first: desktop-to-phone pattern map, platform rules, phone motion | own |
| `mobile-adapt` | auto | bring a desktop screen to phones: inventory, parity, pitfalls, `phone-audit.mjs` | own |
| `animate` | auto | build a new animation step by step | emilkowalski |
| `motion-spec` | auto | specify, preview and verify the timelines for pages, themes, languages and product interactions | own |
| `emil-design-eng` | auto | polish and motion philosophy | emilkowalski |
| `review-animations` | manual | strict motion review against `STANDARDS.md` | emilkowalski |
| `improve-animations` | auto | motion audit and plans | emilkowalski |
| `find-animation-opportunities` | auto | where motion is missing | emilkowalski |
| `animation-vocabulary` | auto | the name of an effect | emilkowalski |
| `break-ui` | auto | worst-case data stress test | emilkowalski |
| `fixing-motion-performance` | auto | compositor-only motion, layout thrash | ibelick |

## Presentation

| Skill | Mode | Use for | Origin |
| --- | --- | --- | --- |
| `brochure` | auto | jury handouts: format selection, shared content, product tokens, preview and print | own |
| `brochure-gatefold` | auto | quarter/half/quarter reveal, technical and business doors, team back | own |
| `brochure-zfold` | auto | equal thirds, six faces, concertina reading order and fold checks | own |
| `brochure-bifold` | auto | half-fold cover, shared inside spread and team back | own |
| `presentation` | auto | any deck or speech request: structure, text, vibe or edit; deck and speech in sync | own |
| `pitch-deck` | auto | deck from criteria and evidence, slide cards, variants | own |
| `deck-audit` | auto | can the jury answer from the deck alone | own |
| `deck-motion` | auto | slide choreography, steps, runners, counters | own |
| `deck-cover-final` | auto | animated logo cover, final slide with «Готовы к вашим вопросам» and QR assembly | own |
| `deck-design-sync` | auto | deck matches the product 1:1: tokens, fonts, radii, icons, data components | own |
| `storytelling-with-data` | auto | charts and data slides | sammcj |

## Plugins kept as plugins

`.claude/settings.json` enables `context7` (current
library docs) and `superdesign` (design canvas). The plugin versions of `impeccable`, `ui-ux-pro-max`
and `frontend-design` are disabled at project level because the vendored copies above replace them.
`/impeccable hooks status` reports detector wiring for the current project.
See [hook setup](impeccable/reference/hooks.md) for per-project settings.

## Precedence

A personal skill in `~/.claude/skills/` with the same name overrides the project one. If a personal
`impeccable` exists, update or remove it so the project version is used.

## Origins and updates

Checked against the upstream default branches on 2026-11-26. The catalog includes 20 team
workflows and 12 vendored skills. Each revision below identifies the files reviewed, including
when newer repository commits left the installed skill untouched. Team skills are maintained
on the template branch. Both agents use the invocation mode in the catalog above.

| Source | Reviewed revision | Template adaptation |
| --- | --- | --- |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c) | `64eb3de` · MIT | Seven skills. Shared controls come from the frontend and group entrances use the product's motion specification. |
| [Impeccable](https://github.com/pbakaus/impeccable/tree/2fc5e1459efbbf06d92c7306517c286bf12490cf/plugin/skills/impeccable) | skill 4.11.1 · `2fc5e14` · Apache-2.0 | Portable plugin build with its engine checksum manifest, matching notices and local discovery description. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b73ee96f8d4ff7bbc279c52dadcd907ffe23629c/.claude/skills) | `b73ee96` · MIT | One installed skill. Commands resolve from the skill's directory. Generated design tokens and HTML previews feed the project's design review. |
| [Anthropic frontend design](https://github.com/anthropics/claude-plugins-official/tree/0fbfda5a91f4adc311daca25acc99132f40f0b6e/plugins/frontend-design/skills/frontend-design) | `0fbfda5` · Apache-2.0 | Upstream skill files last changed at `44490cc`. Project discovery description retained. |
| [Storytelling with Data](https://github.com/sammcj/agentic-coding/tree/a6e5d333d2e127c9b65e3fb1386ea3d1b9d9d53b/Skills/storytelling-with-data) | `a6e5d33` · Apache-2.0 | [HTML deck and chart token integration](storytelling-with-data/VENDORED.md). |
| [Fixing Motion Performance](https://github.com/ibelick/ui-skills/tree/1a2f2bf91b18365abc102b67400f48ab1046b449/skills/fixing-motion-performance) | `1a2f2bf` · MIT | [Scope and provenance](fixing-motion-performance/VENDORED.md). |

For a refresh, compare each installed skill's subtree between the recorded revision and the
new upstream revision, including scripts, data, licenses and notices. Merge upstream changes
with the working copy. Check resource links, local command paths and the Claude/Codex invocation
settings. Run the changed tools on a temporary output directory and record the revision and
any retired source here. Use `bash .claude/scripts/sync-agents.sh` to reconcile the aliases.
