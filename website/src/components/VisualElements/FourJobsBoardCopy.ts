/**
 * The jobs board's copy and tile metrics, in tile order.
 *
 * Copy lives here, not in the component, so a test can measure it against the
 * tile that draws it: the title is drawn as ONE line and each requirement as
 * ONE line, so overlong copy is silently clipped rather than wrapped.
 */
import { JOB_TONE, type JobId, type JobTone } from './benchmarkJobs.ts';
import { EMOJI, type EmojiAsset } from './emojiAssets.ts';

/** Tile metrics shared by the board's layout and the copy budget below. */
export const JOB_TILE = {
  desktopWidth: 368,
  /** The narrowest tile the board draws, so the budget is a phone's budget. */
  mobileWidth: 350,
  padding: 16,
  /** Title's left offset: the emoji column plus its gap. */
  titleInset: 34,
  /** Requirement's left offset: the dash column plus its gap. */
  needInset: 40,
  titleSize: 15,
  needSize: 13,
} as const;

/** The width a title and a requirement may occupy without clipping. */
export const TILE_TEXT_BUDGET = {
  title: JOB_TILE.mobileWidth - JOB_TILE.padding * 2 - JOB_TILE.titleInset,
  need: JOB_TILE.mobileWidth - JOB_TILE.needInset - JOB_TILE.padding,
} as const;

export type JobCopy = {
  id: JobId;
  tone: JobTone;
  icon: EmojiAsset;
  title: string;
  needs: readonly [string, string, string];
};

/**
 * Hue names the kind of work, never a model — `JOB_TONE` is the one map the
 * tiles and the sheets share. The requirement rows are capabilities, not
 * verdicts: the chapter measures each model against them later.
 *
 * The two coding titles say *pair*, because both jobs are sessions in an
 * existing codebase, not greenfield builds. Their leading need is the one that
 * separates them: backend work is proved by behavior, frontend work by a
 * reference image.
 */
export const JOB_COPY = [
  {
    id: 'design',
    tone: JOB_TONE.design,
    icon: EMOJI.triangularRuler,
    title: 'Brainstorm a 3D scene',
    needs: [
      'Build a scene from a short brief',
      'Sustain the build for hours',
      'Defend an idea when challenged',
    ],
  },
  {
    id: 'explain',
    tone: JOB_TONE.explain,
    icon: EMOJI.microscope,
    title: 'Explain a physics problem',
    needs: [
      'Get graduate-level science right',
      'Answer beyond the textbook',
      'Explain it so a PM can act',
    ],
  },
  {
    id: 'backend',
    tone: JOB_TONE.backend,
    icon: EMOJI.database,
    title: 'Pair on a backend change',
    needs: [
      'Edit an existing codebase',
      'Prove behavior with tests',
      'Turn changes around quickly',
    ],
  },
  {
    id: 'frontend',
    tone: JOB_TONE.frontend,
    icon: EMOJI.mobilePhone,
    title: 'Pair on a frontend change',
    needs: [
      'Read a screenshot as a brief',
      'Match the reference it was shown',
      'Keep layout and behavior intact',
    ],
  },
] as const satisfies readonly JobCopy[];
