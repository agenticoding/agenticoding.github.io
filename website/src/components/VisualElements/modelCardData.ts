/**
 * Chart data for the four shipped checkpoints, each traceable to a primary source
 * (audited 2026-12-14). Values are numbers; every label is derived from them, so a
 * printed figure can never disagree with the stored value. Estimates are marked
 * separately from published readings.
 */
import type { JobId } from './benchmarkJobs.ts';
import type { ModelModality } from './modalityProfile';

export type ModelId = 'fable52' | 'gpt63astra' | 'deepseek41' | 'mercury3';

/** Result provenance. V = vendor-reported, I = independent run. */
export type EvalTag = 'V' | 'I';

export type BenchmarkId =
  | 'tbench41'
  | 'frontiercode'
  | 'frontierswe'
  | 'livebench'
  | 'gpqa'
  | 'aa3d'
  | 'sycophancy'
  | 'hleNoTools'
  | 'tbench40'
  | 'tbenchScience'
  | 'arcagi2'
  | 'deepswe11'
  | 'deepswe1'
  | 'swebenchAtlas'
  | 'swebenchPro'
  | 'cursorbench'
  | 'mrcr'
  | 'ifbench'
  | 'multichallenge'
  | 'browsecomp'
  | 'deepsearchqa'
  | 'tau3';

export type BenchmarkUnit = 'percent' | 'elo';

export type Benchmark = {
  label: string;
  unit: BenchmarkUnit;
  /** Plot domain, and the validity bound for every stored value. */
  domain: readonly [number, number];
  /** The jobs this board reads as evidence for. A board can serve more than one,
   * and a board that measures a range of work serves none of them. */
  jobs: readonly JobId[];
  /** Set when a lower reading is better: the board measures a failure rate.
   * Absent on every board where a higher reading is better. */
  lowerIsBetter?: true;
  /** Board that publishes the run; absent when only vendor reports supply it. */
  source?: { label: string; href: string };
};

// The boards two or more cards have run lead the record: the figure draws boards
// in declaration order and skips any board fewer than two cards share. Single-card
// boards stay here because every published row names its board.
export const BENCHMARKS: Record<BenchmarkId, Benchmark> = {
  tbench41: {
    label: 'Terminal-Bench 4.1',
    unit: 'percent',
    domain: [0, 100],
    // Terminal tasks cover work relevant to both coding jobs.
    jobs: ['backend', 'frontend'],
    source: { label: 'tbench.ai', href: 'https://www.tbench.ai/?version=4.1' },
  },
  frontiercode: {
    label: 'FrontierCode 2.0',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend', 'frontend'],
    source: {
      label: 'Cognition',
      href: 'https://cognition.com/blog/frontier-code-2.0',
    },
  },
  frontierswe: {
    label: 'FrontierSWE v2',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
    source: { label: 'FrontierSWE', href: 'https://frontierswe.com' },
  },
  livebench: {
    label: 'LiveBench 2.0',
    unit: 'percent',
    domain: [0, 100],
    // Its bug-fixing category is relevant to both coding jobs.
    jobs: ['backend', 'frontend'],
    source: { label: 'LiveBench', href: 'https://livebench.ai' },
  },
  // Vendor reports only: OpenAI's safety table and Inception's launch page.
  gpqa: {
    label: 'GPQA Diamond',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['explain'],
  },
  aa3d: {
    label: 'AA-3D',
    unit: 'elo',
    domain: [1100, 1400],
    jobs: ['design'],
    source: {
      label: 'Artificial Analysis',
      href: 'https://artificialanalysis.ai/evaluations/aa-3d',
    },
  },
  sycophancy: {
    label: 'Sycophancy Eval',
    unit: 'percent',
    domain: [0, 100],
    // A rejected idea, defended or dropped: the ability the 3D brief and any
    // explanation both need.
    jobs: ['design', 'explain'],
    // It scores how far the model yields, so a lower reading is the better result.
    lowerIsBetter: true,
    source: { label: 'Sycophancy Eval', href: 'https://sycoeval.com' },
  },
  // Two setups under one name: with tools, and without. They never share a ruler.
  hleNoTools: {
    label: 'HLE · no tools',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['explain'],
  },
  tbench40: {
    label: 'Terminal-Bench 4.0',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  tbenchScience: {
    label: 'Terminal-Bench-Science 0.1',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  arcagi2: {
    label: 'ARC-AGI-2',
    unit: 'percent',
    domain: [0, 100],
    // Abstract puzzles: no one job of this chapter.
    jobs: [],
  },
  deepswe11: {
    label: 'DeepSWE v1.1',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  deepswe1: {
    label: 'DeepSWE v1',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  swebenchAtlas: {
    label: 'SWE-bench Atlas',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  // Vendor report only: Anthropic's system card. Not the Verified split, which
  // no primary source publishes for this card.
  swebenchPro: {
    label: 'SWE-bench Pro',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend'],
  },
  cursorbench: {
    label: 'CursorBench 4.1',
    unit: 'percent',
    domain: [0, 100],
    jobs: ['backend', 'frontend'],
    source: { label: 'Cursor', href: 'https://cursor.com/cursorbench' },
  },
  // Recall over a long conversation, and a capability check: not one job.
  mrcr: { label: 'MRCR v2', unit: 'percent', domain: [0, 100], jobs: [] },
  ifbench: { label: 'IFBench', unit: 'percent', domain: [0, 100], jobs: [] },
  multichallenge: {
    label: 'MultiChallenge',
    unit: 'percent',
    domain: [0, 100],
    jobs: [],
  },
  browsecomp: {
    label: 'BrowseComp+',
    unit: 'percent',
    domain: [0, 100],
    jobs: [],
  },
  deepsearchqa: {
    label: 'DeepSearchQA',
    unit: 'percent',
    domain: [0, 100],
    jobs: [],
  },
  tau3: {
    label: 'τ³-bench Banking',
    unit: 'percent',
    domain: [0, 100],
    jobs: [],
  },
};

export type PublishedEval = {
  benchmark: BenchmarkId;
  value: number;
  tag: EvalTag;
  /** Set when the newest published reading belongs to an earlier generation of
   * the card's model (e.g. `GPT-6.2 Astra`). The card keeps the row so the board
   * still shows a published reading; the figure and table mark it as earlier
   * generation, never as a measurement of the current model. */
  earlierGeneration?: string;
};

/** A published list rate. `high` is the second published rate: peak, or the
 * standard rate when a promo is still live. */
export type RateRange = { low: number; high?: number };

export type PriceProfile = {
  input: RateRange;
  output: RateRange;
  cacheRead: RateRange;
};

/** Throughput provenance. V = the maker's own claim. G = the 50th-percentile
 * throughput the Vercel AI Gateway measured on the maker's own serving route in
 * the last hour of live traffic. Host throughput is not a spec sheet:
 * the same model reads differently per host and per hour. */
export type SpeedTag = 'V' | 'G';

export type SpeedProfile = {
  tokensPerSecond: number;
  tag: SpeedTag;
};

/** Single source for every `G` reading. Unauthenticated endpoint metrics; see
 * `/v1/models/<id>/endpoints` → `throughput_last_1h.p50`. */
export const SPEED_SOURCE = {
  label: 'Vercel AI Gateway metrics',
  href: 'https://vercel.com/docs/ai-gateway/models-and-providers/metrics',
} as const;

/** Points and task cost travel together. A published reading is one leaderboard
 * row; an estimate carries scenario bounds and never a point value, because no
 * source publishes a ratio for it and a centre would masquerade as one. */
export type IndexReading =
  | {
      provenance: 'published';
      /** Published index points at the build `INDEX_SOURCE` names. */
      score: number;
      /** USD per index task. The published weighted average counts task tokens
       * and index weights; it is not a token rate and cannot be derived from
       * `ModelCardData.price`. */
      costPerTask: number;
      /** Effort configuration affects published points. */
      config: string;
    }
  | {
      provenance: 'estimated';
      /** Scenario bounds, not measurements or a confidence interval. */
      scoreRange: readonly [number, number];
      costPerTaskRange: readonly [number, number];
      rationale: string;
    };

/** Single source for published index points and task cost on the sheets. Read
 * 2026-12-14; index points and task costs both move, so the date is part of the
 * claim. */
export const INDEX_SOURCE = {
  label: 'Artificial Analysis model leaderboards',
  href: 'https://artificialanalysis.ai/leaderboards/models',
  /** Index build the published points belong to. */
  version: '5.0.2',
  date: '2026-12-14',
} as const;

/** Plot domain, and the validity bound, for index points per dollar of task
 * cost. The ratio is this figure's own division of the two columns above. The
 * domain reaches 100 so an estimated scenario envelope plots to scale beside
 * the published cards; every stored ratio must land inside it. */
export const VALUE_DOMAIN = [0, 100] as const;

/** A card takes and emits channels from the book's one modality vocabulary, so
 * the cards' flow and the guide's flows cannot name a channel differently. */
export type { ModelModality };

export type ModelCardData = {
  id: ModelId;
  provider: string;
  /** Lane label: the card name minus the provider prefix. */
  shortName: string;
  /** Mark label on a shared board, where every label must stay short. */
  mark: string;
  price: PriceProfile;
  /** A card without a published or measured throughput stays absent. */
  speed?: SpeedProfile;
  /** Published index reading or explicitly identified estimate. */
  intelligence?: IndexReading;
  modality: {
    input: readonly ModelModality[];
    output: readonly ModelModality[];
  };
  evals: readonly PublishedEval[];
};

const FABLE_52: ModelCardData = {
  id: 'fable52',
  provider: 'Anthropic',
  shortName: 'Fable 5.2',
  mark: 'Fable',
  price: {
    input: { low: 8.0 },
    output: { low: 40.0 },
    cacheRead: { low: 0.2 },
  },
  // Maker route; same one-hour window as Astra and DeepSeek (2026-12-03).
  speed: { tokensPerSecond: 315, tag: 'G' },
  // The leaderboard's own row: 65 points at $26.54 per task, Max effort with the
  // default fallback. The row is Max, not the default high effort, where the
  // model reads 62 at $9.08 per task; task cost counts the tokens it spent.
  intelligence: {
    provenance: 'published',
    score: 65,
    costPerTask: 26.54,
    config: 'Max, default fallback',
  },
  modality: { input: ['text', 'image'], output: ['text'] },
  evals: [
    { benchmark: 'aa3d', value: 1271, tag: 'I' },
    { benchmark: 'sycophancy', value: 8, tag: 'I' },
    // System card, Nov 2026: 93.0 Pro and 74.3 DeepSWE v1.1 (mean of five trials).
    { benchmark: 'swebenchPro', value: 93.0, tag: 'V' },
    { benchmark: 'deepswe11', value: 74.3, tag: 'V' },
    { benchmark: 'cursorbench', value: 61.3, tag: 'I' },
    { benchmark: 'frontiercode', value: 50.2, tag: 'I' },
    { benchmark: 'frontierswe', value: 69.9, tag: 'I' },
    { benchmark: 'livebench', value: 84.9, tag: 'I' },
    { benchmark: 'tbench41', value: 65.8, tag: 'I' },
    { benchmark: 'arcagi2', value: 93.8, tag: 'I' },
    { benchmark: 'hleNoTools', value: 73.2, tag: 'V' },
    { benchmark: 'tbenchScience', value: 74.6, tag: 'V' },
  ],
};

// GPT-6.3 Astra released 2026-12-11; price list unchanged from 6.2. Its own
// results where published; every other board keeps the newest earlier-generation
// reading, marked `earlierGeneration` (read 2026-12-14).
const GPT_63_ASTRA: ModelCardData = {
  id: 'gpt63astra',
  provider: 'OpenAI',
  shortName: 'Astra 6.3',
  mark: 'Astra',
  price: {
    input: { low: 8.0 },
    output: { low: 40.0 },
    cacheRead: { low: 0.4 },
  },
  // Gateway reading taken 2026-12-03 on the maker route, before 6.3 shipped.
  speed: { tokensPerSecond: 113, tag: 'G' },
  // 64 points at $6.13 per task (Max): the highest index reading of the four
  // cards. A task cost, not a token rate: it says nothing about the $8.00 input.
  intelligence: {
    provenance: 'published',
    score: 64,
    costPerTask: 6.13,
    config: 'Max',
  },
  modality: { input: ['text', 'image'], output: ['text'] },
  evals: [
    // 6.3 has no AA-3D or Sycophancy Eval result; these are GPT-6.2 Astra.
    {
      benchmark: 'aa3d',
      value: 1318,
      tag: 'I',
      earlierGeneration: 'GPT-6.2 Astra',
    },
    {
      benchmark: 'sycophancy',
      value: 11,
      tag: 'I',
      earlierGeneration: 'GPT-6.2 Astra',
    },
    // OpenAI-reported GPQA Diamond, best setting tested (BenchLM, 2026-12-11).
    { benchmark: 'gpqa', value: 96.6, tag: 'V' },
    // No 6.2 or 6.3 result; the newest is the first GPT-6 Astra run.
    {
      benchmark: 'frontierswe',
      value: 65.5,
      tag: 'I',
      earlierGeneration: 'GPT-6 Astra',
    },
    // Cognition FrontierCode 2.0 board (default effort, 2026-12-11).
    { benchmark: 'frontiercode', value: 44.1, tag: 'I' },
    {
      benchmark: 'livebench',
      value: 84.9,
      tag: 'I',
      earlierGeneration: 'GPT-6.2 Astra',
    },
    // Terminal-Bench 4.1 leaderboard run (OpenAI launch table: 67.3%).
    { benchmark: 'tbench41', value: 68.2, tag: 'I' },
    {
      benchmark: 'arcagi2',
      value: 95.8,
      tag: 'I',
      earlierGeneration: 'GPT-6.2 Astra',
    },
    { benchmark: 'cursorbench', value: 67.7, tag: 'I' },
    // OpenAI launch table, Terminal-Bench-Science 0.1.
    { benchmark: 'tbenchScience', value: 78.9, tag: 'V' },
  ],
};

const DEEPSEEK_INTELLIGENCE: IndexReading = {
  provenance: 'published',
  score: 32,
  costPerTask: 0.6,
  config: '1017 Max',
};

const DEEPSEEK_V41: ModelCardData = {
  id: 'deepseek41',
  provider: 'DeepSeek',
  shortName: 'V4.1 Flash',
  mark: 'DeepSeek',
  price: {
    input: { low: 0.15, high: 0.3 },
    output: { low: 0.6, high: 1.2 },
    cacheRead: { low: 0.003, high: 0.006 },
  },
  speed: { tokensPerSecond: 252, tag: 'G' },
  // 32 points at $0.60 per task: the lowest task cost of the indexed cards.
  intelligence: DEEPSEEK_INTELLIGENCE,
  modality: { input: ['text', 'image'], output: ['text'] },
  evals: [
    { benchmark: 'deepswe11', value: 77.0, tag: 'V' },
    { benchmark: 'tbench40', value: 42.3, tag: 'V' },
    { benchmark: 'hleNoTools', value: 42.6, tag: 'V' },
    { benchmark: 'gpqa', value: 90.9, tag: 'V' },
    { benchmark: 'tbench41', value: 38.5, tag: 'I' },
    { benchmark: 'frontiercode', value: 20.2, tag: 'I' },
    { benchmark: 'livebench', value: 70.3, tag: 'I' },
    // ARC Prize, V4.1 Flash 1017 at max effort (2026-10-17).
    { benchmark: 'arcagi2', value: 78.1, tag: 'I' },
  ],
};

const MERCURY_SCORE_RANGE = [30, 34] as const;
const MERCURY_COST_RANGE = [0.55, 0.65] as const;

const MERCURY_3: ModelCardData = {
  id: 'mercury3',
  provider: 'Inception',
  shortName: 'Mercury 3',
  mark: 'Mercury',
  price: {
    input: { low: 0.1, high: 0.2 },
    output: { low: 0.35, high: 0.7 },
    cacheRead: { low: 0.01, high: 0.02 },
  },
  speed: { tokensPerSecond: 1068, tag: 'V' },
  intelligence: {
    provenance: 'estimated',
    scoreRange: MERCURY_SCORE_RANGE,
    costPerTaskRange: MERCURY_COST_RANGE,
    rationale:
      'Mercury is not indexed: its 30–34 points and $0.55–$0.65 per task are assumptions, not measurements or a confidence interval.',
  },
  modality: { input: ['text'], output: ['text'] },
  evals: [
    { benchmark: 'deepswe1', value: 46.3, tag: 'V' },
    { benchmark: 'swebenchAtlas', value: 51.1, tag: 'V' },
    { benchmark: 'gpqa', value: 89.2, tag: 'V' },
    { benchmark: 'mrcr', value: 75.5, tag: 'V' },
    { benchmark: 'ifbench', value: 76.8, tag: 'V' },
    { benchmark: 'multichallenge', value: 60.4, tag: 'V' },
    { benchmark: 'browsecomp', value: 55.2, tag: 'V' },
    { benchmark: 'deepsearchqa', value: 71.3, tag: 'V' },
    { benchmark: 'tau3', value: 30.2, tag: 'V' },
  ],
};

export const MODEL_CARDS: readonly ModelCardData[] = [
  FABLE_52,
  GPT_63_ASTRA,
  DEEPSEEK_V41,
  MERCURY_3,
];
