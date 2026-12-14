/**
 * Render — the only stage that produces audio.
 *
 * One turn per request; the take is cached under the frozen `turnCacheKey` so an
 * unchanged turn is never paid for twice. OpenRouter TTS is not deterministic, so
 * a cache miss may produce different bytes and must be a visible event.
 *
 * A request carries the turn text and its bound voice (Kore/Charon), and the API
 * returns raw 24 kHz/16-bit/mono PCM with the sample rate in Content-Type.
 */
import { AUDIO_CONFIG } from '../../website/src/audiobook/config.ts';
import { openRouterBytes, withRetry } from './report.mjs';

/** OpenRouter TTS is one voice per request: a turn and its bound voice are the request unit. */
const speechRequest = (turn) => ({
  model: AUDIO_CONFIG.modelId,
  input: turn.text,
  voice: AUDIO_CONFIG.speakers[turn.speaker],
  response_format: 'pcm',
});

/**
 * OpenRouter returns raw PCM bytes, not base64; sample rate/channels travel in
 * Content-Type. Anything other than the pipeline's native 24 kHz mono PCM fails —
 * the take is unusable and must never be cached.
 */
function decodeAudio(response, raw) {
  const type = response.headers.get('content-type') ?? '';
  const rate = Number(/rate=(\d+)/.exec(type)?.[1]);
  const channels = Number(/channels=(\d+)/.exec(type)?.[1]);
  if (rate !== AUDIO_CONFIG.sourceSampleRate || channels !== 1) {
    throw new Error(`unexpected audio format ${type}`);
  }
  if (!raw.length) throw new Error('empty audio payload');
  return raw;
}

/** One turn render: one request, one PCM take. */
export async function renderTurn(turn) {
  const request = speechRequest(turn);
  const { response, raw } = await withRetry(() => openRouterBytes('/audio/speech', request));
  return { request, pcm: decodeAudio(response, raw) };
}
