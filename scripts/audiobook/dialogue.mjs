/**
 * Dialogue stream — assembles a two-speaker chapter's PCM from cached per-turn
 * takes.
 *
 * OpenRouter TTS returns one voice per request, so every turn (including the
 * spoken title) is rendered as its own request with the voice its role is bound
 * to. Turn boundaries are therefore exact — the PCM of one turn is one take — so
 * no ASR timestamp alignment is needed to slice chunks. The assembled stream keeps
 * the exact `{parts, spans, units, pcm}` shape the master/verify/encode stages
 * consume.
 */
import { rmSync } from 'node:fs';
import { AUDIO_CONFIG } from '../../website/src/audiobook/config.ts';
import { turnCacheKey } from '../../website/src/audiobook/hash.ts';
import { renderTurn } from './render.mjs';
import { cacheFile, exists, pcmDurationMs, readBytes, readJsonIfExists, table, writeFile, writeJson } from './report.mjs';
import { log } from './primitives.mjs';

/**
 * Per-turn takes arrive with near-silent (but non-zero) edges that the master's
 * gain lifts above the −50 dB join gate. Pad the take with true zeros so every
 * turn boundary lands in digital silence; the original audio is never trimmed so
 * a soft speech onset can never be clipped.
 */
const SILENCE_PAD_MS = 150;
const SAMPLES_PER_MS = AUDIO_CONFIG.sourceSampleRate / 1000;

function padSilence(pcm) {
  const pad = Buffer.alloc(SILENCE_PAD_MS * SAMPLES_PER_MS * 2);
  return Buffer.concat([pad, pcm, pad]);
}

export function segmentState(segment, force = false) {
  const cacheKey = turnCacheKey(segment);
  return { cacheKey, hit: !force && exists(cacheFile(cacheKey, '.pcm')) };
}

/** Drops a cached take (request + PCM) so a failed verification gate can be retried. */
export function discardSegment(segment) {
  const { cacheKey } = segmentState(segment);
  for (const ext of ['.pcm', '.json']) rmSync(cacheFile(cacheKey, ext), { force: true });
}

async function renderSegment(segment) {
  const { request, pcm } = await renderTurn(segment);
  const take = padSilence(pcm);
  const cacheKey = turnCacheKey(segment);
  writeJson(cacheFile(cacheKey, '.json'), { request });
  writeFile(cacheFile(cacheKey, '.pcm'), take); // PCM last: its presence marks the take cached
  return { request, pcm: take };
}

/** Renders or reads one turn and wires its exact PCM into the stream. */
async function streamSegment(segment, { force, index, offsetMs }) {
  const { hit } = segmentState(segment, force);
  const pcm = hit ? readBytes(cacheFile(turnCacheKey(segment), '.pcm')) : (await renderSegment(segment)).pcm;
  const startMs = offsetMs;
  const endMs = startMs + pcmDurationMs(pcm);
  return {
    part: { segment, pcm },
    span: { segmentId: segment.id, startMs, endMs },
    unit: { id: segment.id, kind: segment.kind, text: segment.text, partIndexes: [index] },
    endMs,
  };
}

/** Renders any missing turns and returns the full per-turn stream. */
export async function dialogueStream(script, options = {}) {
  const parts = [];
  const spans = [];
  const units = [];
  let offsetMs = 0;
  for (const [index, segment] of script.segments.entries()) {
    const next = await streamSegment(segment, { force: options.force, index, offsetMs });
    parts.push(next.part);
    spans.push(next.span);
    units.push(next.unit);
    offsetMs = next.endMs;
  }
  return { parts, spans, pcm: Buffer.concat(parts.map((part) => part.pcm)), durationMs: offsetMs, units };
}

/** Dry-run plan: one row per turn, plus the character count (the render cost). */
export function printDialoguePlan(script, options = {}) {
  const rows = script.segments.map((segment, index) => {
    const { cacheKey, hit } = segmentState(segment, options.force);
    return [`t${index}`, segment.kind, segment.text.length, `${cacheKey.slice(0, 8)} ${hit ? 'HIT' : 'MISS'}`];
  });
  console.log(table(['turn', 'kind', 'chars', 'cache'], rows));
  const misses = script.segments.filter((segment) => !segmentState(segment).hit);
  const chars = misses.reduce((sum, segment) => sum + segment.text.length, 0);
  log('plan', `${script.chapterId}: ${script.segments.length} turns, ${misses.length} to render, ~${chars} chars`);
}
