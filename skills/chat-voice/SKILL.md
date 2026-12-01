---
name: chat-voice
description: "Use when a chat speaks or listens: dictation into the composer, microphone and recording states, speech-to-text transport, reading replies aloud, or their tests."
---

# Add voice to a conversation

Voice input here means dictation: the user speaks, the words land in the draft, and the user
sends them. Voice output reads a reply aloud. Start from the composer [chat-design](../chat-design/SKILL.md) specified and the
transport the backend offers. The [reference preview](../../work/design/chat/README.md#voice-input)
implements every state below with the shared tokens and runs on the template's speech service
(`speech/`: GigaAM recognition, Piper voices; [running](../../docs/running.md#speech-service)).
Start it with `docker compose --profile speech up -d speech`. Gleam's vehicle workspace is the
product precedent: server transcription, a send after three seconds of silence, and the answer
read aloud by the server voice.

## Decide the contract first

| Decision | Default | Change it when |
| --- | --- | --- |
| Where the words go | A pause sends the recognized question and its answer is read aloud; the finish control puts the words into the draft instead | Precise wording matters more than speed (forms, codes): never send on silence. Say which applies in the prompt shown while listening. |
| Who recognizes speech | The product backend: record mono audio, post it, receive text | A throwaway prototype may use the browser Web Speech API, which relies on a network service and is missing in Firefox. |
| When recording stops | Three seconds after the last voiced frame, the finish control or a 60 s limit; Escape and the trash control cancel | Noisy rooms: raise the voice-activity margin before lengthening the pause. |
| What a failure means | The take is dropped and the previous draft returns | Never: typed text survives every voice error. |

Record the contract in the screen spec and `frontend/DESIGN.md`. Show the microphone only when
`getUserMedia` exists in a secure context (HTTPS or localhost) and the backend reports
recognition available, so every visible control works.

## Build the states

The composer owns one voice state at a time: `idle`, `starting`, `listening`, `transcribing`.
The field stays in place and turns read-only; the voice strip takes a second row in place of
the send tools, so the bottom edge and the draft stay where the user left them.

- **Starting.** Request the microphone inside the click handler (Safari requires the user
  gesture), move focus to the finish control, keep it inactive and label the wait for
  permission. The field asks the user to speak only once the microphone records.
- **Listening.** Outline the composer in `--chat-live` (status danger by default) in this
  state only. Show a
  pulsing dot, the elapsed time as `role="timer"`, and a waveform driven by the input level
  from an `AnalyserNode`. Bars scale with `transform` only, sample on a fixed step, and rise
  faster than they fall. Interim words, when the recognizer provides them, fill the read-only
  field.
- **Transcribing.** Release the microphone at once: stop every track and close the audio
  context. Dim the waveform, keep cancel available, and give the finish control the standard
  delayed spinner with `aria-busy`.
- **Back to idle.** After a pause, send the recognized question as the user's message. After
  the finish control, insert the text, announce it in a polite live region, and return focus
  to the field with the caret at the end. Cancel restores the draft and focuses the microphone.
  Escape cancels wherever focus is. Switching threads, closing the pane, opening a source and
  hiding the tab also cancel. A recording started or cancelled from the keyboard swaps the
  strip without motion.

Each failure becomes one line under the composer naming the cause and the next step:

| Cause | Typical source |
| --- | --- |
| Permission denied | `NotAllowedError`, `SecurityError`, recognizer `not-allowed` |
| No microphone | `NotFoundError`, `OverconstrainedError` |
| Microphone lost | a track that ends mid-take |
| Microphone busy | `NotReadableError`, `AbortError` |
| Nothing heard | level never crossed the voiced threshold, empty transcript, `no-speech` |
| Recognition unavailable | backend 5xx or timeout, recognizer `network` or `service-not-allowed` |

Typing or a new attempt dismisses the line. Each start takes a new attempt number, and results
from an earlier attempt are dropped. The transcript and other controls stay still while
recording. Specify the strip's entrance with [motion-spec](../motion-spec/SKILL.md); reduced
motion stops the pulse and keeps the level bars.

## Read answers aloud

The same skill covers voice output: the user hears a reply instead of reading it.

- Put a speak toggle with a fixed name beside copy in the reply's actions; `aria-pressed`
  carries the state. While a reply plays, a strip above the composer says so and offers a
  44 px stop, Escape stops it, the sentence being read is highlighted, and the transcript
  follows it until the user scrolls.
- Speak what copy writes, shaped for the ear: prose sentences, list items, the doubts with
  their confidence, and one summary sentence per chart, table, scale or statistics block.
  Say units, single letters and ordinals as words (`Intl` long units, «а», «бэ», «первый»; Piper reads a bare «Б» as «п»), drop citation markers without
  leaving a space before punctuation, and skip code. Split at clauses and then words under
  ~160 characters; Chrome's network voices stop after about 15 s of one utterance.
- One reply plays at a time. Sending, stopping, switching threads, closing the pane, starting
  a recording and leaving the page end playback; playback cancels a recording.
- Any utterance error ends the session, including `interrupted` from the system. Keep the
  utterances referenced until they finish, and cache voices on `voiceschanged`.
- When the question was dictated and sent unchanged, read the answer automatically. Typing
  into the draft turns that off. Keep the flag on the pending turn and unlock speech with a
  silent utterance in the send gesture, so an answer that arrives later can still play on iOS.
- Choose the voice by the reply's language, preferring a local one. Report a missing voice or
  a failed playback in the composer's problem line, where it is visible. With a server voice
  (Gleam's `ServerVoiceContext`), fetch audio per sentence and prefetch the next; fall back to
  the browser engine per language.

## Wire it in the React starter

Follow Gleam's split at
[8f43cf1](https://github.com/GoatWhistle/gleam/tree/8f43cf1/frontend/src): capture, resampling,
WAV encoding and voice activity in `shared/audio/`; the take lifecycle and attempt numbers in
[`shared/hooks/use-voice-recorder.ts`](https://github.com/GoatWhistle/gleam/blob/8f43cf1/frontend/src/shared/hooks/use-voice-recorder.ts);
the queries and the error mapping in `entities/speech/`; the waveform in
`shared/ui/data-display/voice-wave/`; the composer states in the chat feature (Gleam's
[voice input](https://github.com/GoatWhistle/gleam/blob/8f43cf1/frontend/src/features/vehicle-workspace/voice-input/voice-input.tsx)).
The finish control is `Button` with `pending`.

Gleam's transport is the default contract. `GET /api/v1/speech` reports `available` and the
languages. `POST /api/v1/speech/transcriptions?language=<code>` takes the clip as a raw
`audio/wav` body (mono, 16 kHz, cut 0.6 s after the last voiced frame) and returns
`text` and `duration_ms`, with 413 for an oversized clip, 422 for invalid audio and 503 when
recognition is down. openapi-fetch serializes bodies as JSON, so pass
`bodySerializer: () => wav` with the `Content-Type` header. A clip with no voiced audio fails
as "nothing heard" before upload.

Read the clock tick and the wave step with `motionMs` from `--delay-*` tokens in
`tokens/motion.css` (Gleam: `--delay-clock`, `--delay-wave-step`). `ts-timings` resolves file
constants, so a named millisecond constant passed to a timer still fails.

## Prove it

In Chromium, launch with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`
and grant `microphone`; the fake device plays an audible tone. In the product suite, add them
to `launchOptions.args` of the `chromium` and `android` projects in `playwright.config.ts`. For
silence, replace `getUserMedia` with a stream from
`AudioContext.createMediaStreamDestination()`; for denial, reject with a `NotAllowedError`
`DOMException`. WebKit has no fake capture device: cover its voice states with these stubs or
record the gap. Route the transcription request to return text, a 5xx and a slow response;
[server-cases.mjs](../chat-review/server-cases.mjs) feeds a tone burst through `getUserMedia`
to reach the silence stop offline. For the real engines, synthesize a question with the
voice, pad it with silence and pass it as `--use-file-for-fake-audio-capture`;
[live-voice.mjs](../chat-review/live-voice.mjs) does this against the running speech service
and asserts recognition, the automatic send and playback to the end.
For playback, replace `speechSynthesis` and `SpeechSynthesisUtterance` in an init script with a
queue that fires `onstart` and `onend` on a timer, as `fakeSpeech` in
[reply-cases.mjs](../chat-review/reply-cases.mjs) does, and assert the spoken texts, the
highlighted unit and the stop paths.

The voice work is done when finish, Escape, closing mid-recording, silence, denial, the limit,
two quick starts and each transport outcome pass in the product spec. The preview check in
[chat-review](../chat-review/SKILL.md) exercises the composer states, the limit and the
cancellation races against the reference, and its `voice-cases.mjs` shows the stubs; transport
outcomes exist only in the product. Report emulation and physical devices
separately: a real phone, its keyboard and Bluetooth headsets need a manual pass.
