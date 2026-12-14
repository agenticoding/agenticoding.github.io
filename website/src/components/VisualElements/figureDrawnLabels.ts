/**
 * Words a diagram draws inside its own artwork, by component name.
 *
 * A sighted reader can see them; a listener cannot. Audio that names one (see
 * `src/audiobook/drawnLabels.ts`) is reading the drawing aloud instead of voicing the
 * idea it carries — the defect class that shipped in `llm-reliability-limits`.
 *
 * This map is the single source of truth for drawn text: an entry must appear
 * verbatim, case-insensitively, in the component named by its key, and
 * `figureDrawnLabels.test.ts` fails when that stops holding. So renaming or deleting
 * drawn text must come back here — a stale entry over-protects the guard, a missing
 * one silently weakens it, and only the test makes either visible.
 *
 * List only what is actually painted on the page, in the component that paints it.
 */
export const figureDrawnLabels: Record<string, readonly string[]> = {
  ProbabilityIsNotLogicDiagram: [
    'premises',
    'entailed',
    'probable continuation',
  ],
  ErrorReasonComparisonDiagram: [
    'error funnel',
    'causal story',
    'targeted review',
    'flawless analysis',
    'wrong prediction',
    'random distribution',
    'statistical fluctuation',
  ],
  LocalChoicesGlobalCoherenceDiagram: [
    'trust earned',
    'surprise fee',
    'cart abandoned',
  ],
  // The requirement lines only: job titles are the figure's topic, not a
  // walkthrough of the drawing, so the narration may name a job.
  FourJobsBoard: [
    'Build a scene from a short brief',
    'Sustain the build for hours',
    'Defend an idea when challenged',
    'Get graduate-level science right',
    'Answer beyond the textbook',
    'Explain it so a PM can act',
    'Edit an existing codebase',
    'Prove behavior with tests',
    'Turn changes around quickly',
    'Read a screenshot as a brief',
    'Match the reference it was shown',
    'Keep layout and behavior intact',
  ],
  // Band titles only: mobile scales, board names and card names are derived from
  // the data, so they are not drawn text in the component source.
  ModelValueRuler: ['Value · pts ÷ $/task'],
  ModelBenchmarkSheet: [
    'Two or more cards · %',
    'Failure rate · %',
    'One card only · %',
    'Rating · Elo',
  ],
};
