/**
 * The four jobs a board can serve, and the hue each one owns.
 *
 * Hue = kind of work, never a model. `FourJobsBoard` paints its tiles from this
 * map and the model sheets tick rows from it, so the two figures cannot drift
 * into different colour meanings.
 */
export type JobId = 'design' | 'explain' | 'backend' | 'frontend';

/** A job's hue. Deliberately narrower than `DiagramTone`: a kind of work is never
 * painted in a state colour (warning, success) or a structural role. Every value
 * is also a `TokenUnitTone`, so a job's tiles, ticks, and token trains all read
 * their colour from this one map. */
export type JobTone = 'magenta' | 'indigo' | 'cyan' | 'violet';

/** Tile order, and the slot order of every tick grid and key. */
export const JOB_ORDER = [
  'design',
  'explain',
  'backend',
  'frontend',
] as const satisfies readonly JobId[];

export const JOB_TONE: Record<JobId, JobTone> = {
  design: 'magenta',
  explain: 'indigo',
  backend: 'cyan',
  frontend: 'violet',
};

/** One name per job for the sheet key. The tick grid is four slots wide, so a
 * key entry must stay short enough to fit one line. The word is the kind of
 * work, never a session: a board can measure the work without hosting one
 * (LiveBench ticks both coding jobs). The chapter's prose uses these words, so
 * the figure and the text keep one name per job. */
export const JOB_LABEL: Record<JobId, string> = {
  design: '3D scene',
  explain: 'physics',
  backend: 'backend work',
  frontend: 'frontend work',
};

/** The jobs at least one board claims, in slot order. A sheet keys and slots
 * only these: a key never explains a symbol the drawing lacks. */
export function jobsPresent(
  boards: readonly { jobs: readonly JobId[] }[]
): JobId[] {
  return JOB_ORDER.filter((job) =>
    boards.some((board) => board.jobs.includes(job))
  );
}
