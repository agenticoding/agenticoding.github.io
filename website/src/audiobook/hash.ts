import { AUDIO_CONFIG, type SpeakerRole } from './config.ts';
import { dialogueTranscript } from './dialogueScript.ts';
import { sha256 } from './serialize.ts';

/**
 * Cache key from a prompt text. `prompt` must be the exact text a render request
 * sends, so editing the template or labels (see `dialogueTranscript`) re-renders
 * instead of serving a stale take. The ASR model is hashed too: the cached entry
 * also holds the transcribed words/boundaries, so a transcribe upgrade must
 * re-align instead of reusing stale alignment.
 */
export const promptCacheKey = (prompt: string): string =>
  sha256(
    JSON.stringify({
      prompt,
      modelId: AUDIO_CONFIG.modelId,
      transcribeModelId: AUDIO_CONFIG.transcribeModelId,
      speakers: AUDIO_CONFIG.speakers,
    })
  );

export function dialogueChunkCacheKey(
  turns: ReadonlyArray<{ speaker: SpeakerRole; text: string }>
): string {
  return promptCacheKey(dialogueTranscript(turns));
}

/**
 * Cache key for one turn's render request (the exact `input` sent to OpenRouter).
 * Keyed only on what changes the take — text, TTS model, voices — so a swap of
 * the ASR model reuses paid takes instead of re-rendering them.
 */
export function turnCacheKey(turn: {
  speaker: SpeakerRole;
  text: string;
}): string {
  return sha256(
    JSON.stringify({
      prompt: turn.text,
      modelId: AUDIO_CONFIG.modelId,
      speakers: AUDIO_CONFIG.speakers,
    })
  );
}
