# Audiobook audio pipeline — OpenRouter TTS runbook

Turns the book's Markdown/MDX into two-speaker narrated MP3s with per-segment timestamps, using
**Gemini TTS via OpenRouter** (`google/gemini-3.8-flash-tts`) and **Gemini ASR via OpenRouter**
(`google/gemini-3.5-transcribe`).
The shipped edition is dialogue-only: every chapter is a two-speaker conversation authored per
`DIALOGUE_GUIDE.md`.

```
dialogue/<id>.json ─→ render ─→ master ─→ verify ─→ encode ─→ manifest.json + <id>.mp3
```

Everything is local-only, human-triggered tooling. Nothing here runs in CI or ships with the
website build; it only writes files under `website/audio/` and `website/static/audio/`.

## Sources of truth

- `website/docs/*.mdx` plus `website/chapters.ts` (ordering) remain canonical; the audio
  legitimately lags the text.
- **Markdown headings only.** Docusaurus's `doc.toc` and the dialogue extractor both read the
  markdown AST, so a JSX-rendered heading is invisible to both. Components must never render
  `<h1..6>` or `<Heading as="hN">`; figure and card titles are captions (`<p>`/`<figcaption>`).
  Enforced by `website/src/navigation/docHeadingContract.test.ts`; see `DIALOGUE_GUIDE.md`
  "Structure mapping".
- Figures and code blocks each gain a required, audio-only `narration` — a plain-string prop on
  figure components, `narration="..."` in the fence meta for code. It is the long-form spoken
  explanation of what is shown and is never rendered.
- Figures backed by `*Model.ts` data derive their spoken sentences from that data, so spoken
  numbers cannot drift from drawn numbers.

## Requirements

- Node 24 (native `.ts` execution; the stages import `website/src/audiobook/*.ts` directly).
- `ffmpeg` / `ffprobe` on `PATH`.
- An OpenRouter key for `--build` and `--verify`, resolved by `report.mjs` in this order:
  1. `OPENROUTER_API_KEY` environment variable, or
  2. `pi auth print-api-key --provider openrouter` (pi's stored credential; never read from disk here).
  - Never commit the key, never add it to CI. `--list`, `--lint` and `--source` need no key.
- Providers are reached over HTTPS with the Node `fetch` API — no SDK dependency.

## Commands

Run from `website/`:

```
npm run audio:list            -- [--all | --chapter <id>] # status table, no network
npm run audio:dialogue:lint   -- --chapter <id>           # structure + drift + chunk cap
npm run audio:dialogue:source -- --chapter <id>           # canonical blocks + critical terms
npm run audio:build           -- (--chapter <id> | --all) [--dry-run] [--force]
npm run audio:verify          -- (--chapter <id> | --all)
```

`--dry-run` prints the cache plan (hits/misses, character count) without network or writes.
`--force` re-renders even cached chunks. `--all` skips chapters without a committed dialogue script
(audio lags the text) and isolates failures per chapter.

## Configuration (single source of truth)

`website/src/audiobook/config.ts` (`AUDIO_CONFIG`) holds every knob that changes rendered audio; the
cache key is derived from it, so changing one value re-renders affected audio instead of mixing takes.

- **Model** `google/gemini-3.8-flash-tts`; **ASR** `microsoft/mai-transcribe-2.5` (both via OpenRouter).
- **Dialogue voices** `alex: Kore` (instructor), `sam: Charon` (senior engineer) — the historic host
  personas (voice *names*, from the 30 Gemini prebuilt voices — `assertRenderConfig` rejects anything
  else).
- **Per-turn input cap** 3500 chars: each turn is one TTS request, so an over-long turn fails loudly
  instead of exceeding the model's per-request limit.
- **Encode** 44.1 kHz mono 64 kbps MP3. Source PCM is raw 24 kHz/16-bit/mono.

### Gates (`AUDIO_CONFIG.gates`)

A chapter is only encoded when every gate passes; `--verify` re-checks cached audio without re-encoding.

| Gate | Value | Scope |
| --- | --- | --- |
| WER vs. ASR | ≤ `0.1` | per dialogue chunk |
| Critical terms (numbers, acronyms, identifiers, flags) | all present | per dialogue chunk |
| Integrated loudness | window `−25..−18` dB | chapter |
| True peak | ≤ `-3` dBFS | chunk and chapter |
| Segment RMS floor | ≥ `-45` dB | chunk (catches truncated/empty takes) |

Loudness is a **window with a ceiling**, not a ± target: a fixed target and the true-peak ceiling are
jointly unsatisfiable for this material, so the master holds a single scalar gain under both ceilings
(`lufsMinDb`/`lufsMaxDb` in `config.ts`). WER comes from a fresh `microsoft/mai-transcribe-2.5`
transcript (biased with the unit's required terms via `keyterms`), never forced alignment — alignment
forces the known text onto the audio, so it can never reveal a substitution. Term matching folds ASR
orthography (glued dates, spoken identifiers) in `wer.ts`.

## Stages

- **render**: one OpenRouter `/audio/speech` call per turn, cached under the frozen per-turn key. Sends
  the turn text with the voice its role is bound to (Kore/Charon); OpenRouter returns raw 24 kHz
  16-bit mono PCM (sample rate/channels in `Content-Type`, validated). Turn boundaries are exact, so
  no ASR alignment is needed. There is no pace/delivery directive: the model's natural, energetic
  delivery is preferred (a "measured/unhurried" instruction reads as sluggish). Audio is the raw
  response body; an empty or non-PCM response is a hard error, never a cached "complete" take.
- **master**: raw TTS is hot (true peaks near 0 dBFS), so the chapter is normalized once — EBU R128
  measurement, then a single scalar `volume` gain held under both the true-peak ceiling and the book's
  loudness ceiling, each targeted half a dB under its gate. Chunk spans are byte offsets, so
  normalization must not change the length.
- **verify**: per turn, `transcribe` (no word timestamps) → WER + critical terms, plus
  `ebur128`/`astats` loudness/peak/RMS; the chapter carries the integrated-loudness gate.
- **encode**: `libmp3lame` → `static/audio/<id>.mp3` with ID3v2.3 chapters per heading section, then the
  manifest entry (`marks` = one per segment; the player resolves each anchor at runtime).

Each turn is its own request, so turn boundaries are exact (marks need no alignment); the WER pass never
asks for word timestamps.

## Artifacts

```
website/audio/dialogue/<id>.json    committed two-speaker script
website/audio/.cache/<key>.pcm      gitignored raw PCM take
website/audio/.cache/<key>.json     gitignored request (provenance)
website/audio/.cache/report-<id>.json  gitignored verification report
website/static/audio/<id>.mp3       published audio
website/static/audio/manifest.json  published model/voices/loudness/marks per chapter
```

PCM is written **last** so its presence marks the entry cached. A cache key covers one turn's text + TTS model + ASR model + voices; an unchanged take is never paid for twice.

## Dialogue scripts

Every chapter takes the dialogue path; a chapter without a committed
`website/audio/dialogue/<id>.json` cannot be rendered. The dialogue shape, roles, anchors and authoring
rules are in `DIALOGUE_GUIDE.md`.

## Cost

OpenRouter is pay-per-use. Gemini 3.8 Flash TTS bills $0.50/M input tokens and $9/M audio-output tokens;
the ASR model measured ~$0.30 per audio-hour in smoke tests. `--dry-run` reports the not-cached character
count before you spend anything. `--all` renders the whole book from scratch and runs for hours — verify
a chapter first, then launch it deliberately.

## Known limitations

- **TTS is non-deterministic** (no `seed`). The cache freezes one take; verification occasionally catches
  a real pronunciation flake (e.g. "coding" → "coating"). `--build` already re-rolls: a chunk that fails
  the gate has its cache entry dropped and is re-rendered, up to 3 attempts per chapter — a chapter that
  still fails is reported, never encoded. `--force` re-renders **every chunk of the chapter** (it is not
  per-segment); to redo a single take, delete its `.pcm`/`.json` cache entry and re-run `--build`.
- The transcribe inline-audio ceiling (~20 MB) is why dialogue chunks are capped; both the chunk cap and
  the TTS `finishReason` guard are enforced, not assumed.
