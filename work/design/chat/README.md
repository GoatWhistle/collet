# Chat interaction preview

Run `python3 work/design/chat/preview.py` from the repo root. Open [the long conversation](http://127.0.0.1:4186/?thread=review#page), [a new chat](http://127.0.0.1:4186/?start=new#page) or [your last conversation](http://127.0.0.1:4186/). The server listens on loopback.

## Render it in a hack's design system

The chat reads only the shared token vocabulary of the starter: semantic colours, space, radius, type, layers, elevation and motion. [chat.tokens.css](chat.tokens.css) maps them to chat roles at zero specificity, so a product overrides any `--chat-*` role from its own token files without touching the chat. For example, `--chat-incoming` sets the incoming bubble surface. Gleam already defines it.

```sh
python3 work/design/chat/preview.py --port 4187 --frontend ../gleam/frontend
```

`--frontend` points at any frontend with `src/shared/styles/tokens/`. The server imports every token file there, the `@fontsource*` fonts listed in its `package.json` and installed in its `node_modules`, and its `public/favicon.svg` as the product mark. Its startup lines list what it found and every token the chat reads that the frontend lacks, ending with `Missing tokens: none.` when the set is complete. Light and dark follow the system until the toggle in the top bar is used. The choice is kept in browser storage. The template, Gleam and Innoglobal token sets were reviewed this way.

## Try the surfaces

The navigation links open a [dedicated chat](http://127.0.0.1:4186/#page), a [right-hand panel](http://127.0.0.1:4186/#side) and a [floating widget](http://127.0.0.1:4186/#widget). They share a conversation and drafts. The sidebar, panel and widget have independent draggable edges on desktop. Each accepts arrow keys, Home and End. The widget starts with its launcher on phones.

- Open **runs.csv** below a reply. On desktop, read the source alongside the same conversation. Drag the divider or focus it and use the arrow keys.
- In the floating widget, drag the upper edge to change height and the left edge to change width. The lower-right corner stays anchored. Focus the upper handle and use Up, Down, Home or End to adjust height from the keyboard.
- Write a draft, close the chat and use the launcher. The draft and thread survive the round trip. Each conversation owns its draft. Browser storage keeps them on reload. A conversation with an unsent draft is marked in history.
- Open **Условия сравнения** in history and retry the failed reply. **Исходные измерения** answers with a table. Copying either attachment includes its values as text.
- Open **Разбор измерений** to read 18 exchanges about the same measurements. They cover a verdict with citations, a comparison chart, mean bars with spread, a source table, a scale, statistics, highlighted doubts, a list, steps, code and a quotation. Retry the final question to get the handoff summary.
- The copy button in the header copies the whole conversation as plain text, with citations and block values.
- On a phone, history, the conversation and the source take turns occupying the viewport. Enter sends, Shift+Enter inserts a newline and an IME composition keeps ownership of Enter.

## Answer anatomy

Each reply opens with its answer in one sentence and adds at most the blocks its question needs.

| Block | When a reply uses it | Behaviour |
| --- | --- | --- |
| Citations and sources | A claim rests on a document | Numbered markers attached to the word they support and a numbered list under the reply, the only block with a rule above it. Each opens the document with the cited rows or the quoted words highlighted and tagged with the same number; the open citation is filled in the chat. On a phone, Back or «Назад к ответу» returns to the citation. |
| Chart, means, table | Relationship, spread or exact values | Values are written on the marks; the means chart draws each mean as the series mark on a minimum-to-maximum line. Every figure has a text equivalent for screen readers, copy and speech. |
| Statistics | Several numbers the reader will compare | A definition list with labels above values. No tiles, borders or decoration. |
| Scale | Where one value falls between agreed thresholds | The header states the band, the value sits on the marker, equal bands show their ranges, and `role="meter"` carries the text value. |
| Doubts | The agent is unsure what the evidence supports | A tinted note with the confidence in the conclusion and the concrete gaps. It names what is unknown, not generic caveats. |

Every assistant reply can be read aloud from the speaker next to copy. While it plays, a strip above the composer says so and offers «Остановить»; Escape stops it too. The sentence being read is highlighted, and the transcript follows it until the user scrolls. Speech reads sentences, list items and the doubts with their confidence, says units, single letters and ordinals as words ("9 секунд у бэ", «Первый:»), checked by feeding Piper's audio back into GigaAM, and gives one summary sentence for each chart, table, scale and statistics block. Citation markers and code are skipped. One reply plays at a time. Sending a message, stopping, switching threads, closing the chat or starting a recording ends playback, and playback cancels a recording. A question sent right after dictation gets its answer read automatically; the send unlocks speech for browsers that require a gesture. A missing Russian voice or a failed playback is reported in the line under the composer. With the speech service running, each piece is synthesized by Piper (`ru_RU-denis-medium`) on the server, the next one is fetched while the current one plays, and stopping aborts the browser's pending requests. Without it the browser's speech synthesis reads the same pieces.

## Voice input

The microphone button sits next to send whenever the page runs in a secure context with `getUserMedia` and a recognizer is available. It works like Gleam: speak, pause for about three seconds and the question is recognized and sent, and its answer is read aloud. The detector's hangover makes pauses from roughly 2,8 s count as the end, so a long breath inside a question can split it. The finish button stops early and puts the words into the draft for editing instead.

| State | What the composer shows |
| --- | --- |
| Starting | The field turns read-only and the strip says it is waiting for the microphone. Focus moves to the finish button, which stays inactive until recording begins. |
| Listening | A red outline, the prompt to speak in the field, a live dot, the elapsed time and a waveform driven by the microphone level. Voice activity detection stops the take three seconds after the last voiced frame. Recording stops itself after a minute. |
| Transcribing | The waveform dims, the label changes and the finish button shows a spinner after the standard delay. |
| Done | After a pause, the recognized question is sent and its answer is read aloud; the clip keeps 1,5 s after the last voiced frame so quiet endings survive background noise. After the finish button, the text joins the existing draft after a space and focus returns to the field with the caret at the end. A take with no speech in its first three seconds ends with the silence message. |
| Cancelled | The trash button or Escape, wherever focus is, restores the draft and returns focus to the microphone. Switching threads, closing the chat or hiding the tab also cancels. |
| Failed | One line under the composer names the cause and the next step: denied permission, a missing, busy or disconnected microphone, silence or unavailable recognition. Typing dismisses it. |

Recognition and the voice come from the template's speech service (`speech/`, GigaAM and Piper, see [running](../../../docs/running.md#speech-service)). The preview proxies it with the product backend's contract: `GET /api/v1/speech`, `POST /api/v1/speech/transcriptions?language=ru` with a 16 kHz mono WAV of the voiced part, and `POST /api/v1/speech/synthesis`. `--speech-url` points at the service (default `http://127.0.0.1:8003/v1`, or `SPEECH_URL`); the startup line reports whether recognition and voices are ready. Without the service, browsers with the Web Speech API recognize through their own cloud service and others hide the microphone. The page asks again every 15 seconds while the service is down or still loading its models. Add `speech=sample` to the URL for a fixed local phrase after any audible recording. [chat-voice](../../../skills/chat-voice/SKILL.md) covers the product side.

`node ../skills/chat-review/live-voice.mjs` from `frontend/` checks the real engines: Piper speaks a question into Chromium's fake microphone, GigaAM recognizes it, the chat sends it and plays the answer through Piper to the end. On 2026-12-02 it recognized «Покажи результаты каждого запуска.» and played 14,2 s of answer audio.

## Reference decisions to review

The empty state pairs the conversation mark with a single line of text, and the header stays untitled until the first message. A short conversation sits right above the composer. Docked beside a source, the chat header lines up with the source header. The outgoing bubble sits on the right, with the action colour and a tighter bottom-right corner. The incoming bubble sits on the left, with a tighter top-left corner. Text, chart captions and source links start at the same inset. Hovering over a message or moving keyboard focus to its actions reveals the time and copy button. On touch, tap a bubble to reveal them and tap again or outside to dismiss. See [Morrow's outgoing message](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/shared/styles/compose.module.css) and [incoming message bubble](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/shared/ui/data-display/message-bubble/message-bubble.module.css).

| Implementation inspected | What this preview tests |
| --- | --- |
| [RWB message renderer](https://github.com/GoatWhistle/rwb/blob/b24b3d5/frontend/src/features/chat/message.tsx) | A chart or table attached to the answer, with readable values and a route to its source. |
| [Morrow consultation surface](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/features/consultation/consultation-workspace/use-chat-surface.ts) and [failed reply](https://github.com/GoatWhistle/morrow/blob/492178f/frontend/src/features/consultation/failed-reply/failed-reply.tsx) | Closing the surface preserves the thread. Retrying replaces the failed reply in place. |
| [InterRAO message renderer](https://github.com/GoatWhistle/interrao/blob/df382eb/frontend/src/features/chat/ui/MessageItem.tsx) and [workspace history](https://github.com/GoatWhistle/interrao/blob/df382eb/frontend/src/pages/workspace/ui/useChatHistory.ts) | A reply can reveal the relevant workspace object. The mobile return action takes the user back to the same conversation. |
| [Gleam voice input](https://github.com/GoatWhistle/gleam/blob/8f43cf1/frontend/src/features/vehicle-workspace/voice-input/voice-input.tsx), [waveform](https://github.com/GoatWhistle/gleam/blob/8f43cf1/frontend/src/shared/ui/data-display/voice-wave/voice-wave.tsx) and [recorder](https://github.com/GoatWhistle/gleam/blob/8f43cf1/frontend/src/shared/hooks/use-voice-recorder.ts) | Recording replaces the composer tools in place, the waveform follows the real input level and each failure has its own message. |

## Motion and verification

| Trigger | Feedback |
| --- | --- |
| Open, dock or expand | The receiving pane appears from its anchored edge with the panel token (260 ms). |
| Close the panel or dismiss history | Short exit (110 ms), followed by focus return. Opening history also fades its backdrop. |
| Change threads or copy | Content or the confirmation glyph fades in with the fast token (160 ms). |
| First submission | The transcript fades in over 200 ms. The composer keeps its position and input focus in all three placements. |
| Follow-up or retry | The answer rises 4 px over 160 ms for a follow-up, 6 px over 200 ms for a retry. Earlier messages stay still. |
| Start or end a recording | The voice strip rises 4 px over 160 ms. The tools fade back in at the end. Keyboard-started or cancelled recordings switch without motion. The live dot uses the system shimmer. |
| Drag the divider | Width follows the pointer directly. Reduced motion skips entrances, exits and the live dot pulse. The waveform keeps reporting the level. |

[check-preview.mjs](../../../skills/chat-review/check-preview.mjs) exercises the design-system wiring, both themes, three placements, copy, drafts, retry and voice. The voice cases cover recording, finishing, Escape, closing mid-recording, silence, denied permission, a recognizer that ends itself, cancel before the microphone opens, a thread switch, a lost microphone and the one-minute limit. It also runs axe in every desktop state. It passed in desktop Chromium and emulated Android against the template, Gleam and Innoglobal tokens. The iOS WebKit profile needs the WebKit system libraries (`npx playwright install-deps webkit`). Physical microphones and mobile keyboards still need a device run.

For a new hack, choose the placement and identity with [chat-design](../../../skills/chat-design/SKILL.md).
Use [chat-delivery](../../../skills/chat-delivery/SKILL.md) to wire the selected interactions to the product and [chat-voice](../../../skills/chat-voice/SKILL.md) when it takes spoken input.
[Chat review](../../../skills/chat-review/SKILL.md) includes the runnable browser check and the cases to carry into the product's own tests.
