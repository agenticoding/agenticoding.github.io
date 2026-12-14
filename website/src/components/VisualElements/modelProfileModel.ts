/**
 * Derivation rules for the model profile sheet: which boards are comparable, how a
 * value maps to a ruler, and how a label avoids its neighbour. Pure functions so the
 * figure can stay a drawing and the rules stay testable.
 */
import {
  BENCHMARKS,
  MODEL_CARDS,
  type BenchmarkId,
  type BenchmarkUnit,
  type EvalTag,
  type ModelCardData,
  type ModelId,
  type RateRange,
} from './modelCardData.ts';
import { JOB_LABEL, type JobId } from './benchmarkJobs.ts';
import { JOB_TICKS } from './modelSheetGeometry.ts';

export type PlottedMark = {
  id: ModelId;
  mark: string;
  /** Kept with the mark so a label can print the maker's logo beside the name. */
  provider: string;
  value: number;
  tag: EvalTag;
  /** Earlier model generation the reading belongs to, when the card's own model
   * has no published result on this board. */
  earlierGeneration?: string;
};

/** Suffix on a value read from an earlier generation of the card's model. */
export const EARLIER_MARK = '\u2021';

/** Key wording for the same mark. Kept short so it fits a phone key row. */
export const EARLIER_KEY = `${EARLIER_MARK} earlier model`;

export type PlottedBoard = {
  id: BenchmarkId;
  label: string;
  unit: BenchmarkUnit;
  domain: readonly [number, number];
  /** Carried with the row so the sheet can tick which jobs it serves. */
  jobs: readonly JobId[];
  /** A failure-rate board reverses its ruler, so the better score still lands
   * further right. Normalised here, so no sheet tests for `undefined`. */
  lowerIsBetter: boolean;
  source?: { label: string; href: string };
  marks: readonly PlottedMark[];
};

/** Every board at least one card reports, in declaration order. The figure draws
 * this list, so no published row can be missing from the sheet. */
export function allBoards(
  cards: readonly ModelCardData[] = MODEL_CARDS
): PlottedBoard[] {
  return (Object.keys(BENCHMARKS) as BenchmarkId[]).flatMap((id) => {
    const marks = cards.flatMap((card) => {
      const row = card.evals.find((entry) => entry.benchmark === id);
      if (!row) return [];
      return [
        {
          id: card.id,
          mark: card.mark,
          provider: card.provider,
          value: row.value,
          tag: row.tag,
          ...(row.earlierGeneration
            ? { earlierGeneration: row.earlierGeneration }
            : {}),
        },
      ];
    });
    if (marks.length === 0) return [];
    const board = BENCHMARKS[id];
    return [
      {
        id,
        label: board.label,
        unit: board.unit,
        domain: board.domain,
        jobs: board.jobs,
        lowerIsBetter: board.lowerIsBetter === true,
        source: board.source,
        marks,
      },
    ];
  });
}

/** Boards two or more cards have run: a row here is a comparison. */
export function sharedBoards(
  cards: readonly ModelCardData[] = MODEL_CARDS
): PlottedBoard[] {
  return allBoards(cards).filter((board) => board.marks.length >= 2);
}

/** Boards only one card has run: a row here is that card's single claim. */
export function singleCardBoards(
  cards: readonly ModelCardData[] = MODEL_CARDS
): PlottedBoard[] {
  return allBoards(cards).filter((board) => board.marks.length === 1);
}

/** The two chapter sheets. Coding gets its own sheet because it holds the most
 * boards; everything else stays together so the chapter does not grow a fourth
 * figure. */
export type BenchmarkSheetId = 'coding' | 'other';

/** Coding boards, in declaration order. LiveBench is absent on purpose: its
 * stored row is the multi-task overall, not its coding category. The row keeps
 * its coding tick and sits with the cross-task boards. */
const CODING_BOARDS = new Set<BenchmarkId>([
  'tbench41',
  'frontiercode',
  'frontierswe',
  'deepswe11',
  'tbench40',
  'tbenchScience',
  'deepswe1',
  'swebenchAtlas',
  'swebenchPro',
  'cursorbench',
]);

/** One sheet's rows, split by reader count. A board belongs to exactly one
 * sheet, so no published row is drawn twice. */
export function sheetBoards(
  sheet: BenchmarkSheetId,
  cards: readonly ModelCardData[] = MODEL_CARDS
): { shared: PlottedBoard[]; claims: PlottedBoard[] } {
  const boards = allBoards(cards).filter(
    (board) => CODING_BOARDS.has(board.id) === (sheet === 'coding')
  );
  return {
    shared: boards.filter((board) => board.marks.length >= 2),
    claims: boards.filter((board) => board.marks.length === 1),
  };
}

export type SharedBand = {
  kind: 'percent' | 'failure' | 'elo';
  boards: PlottedBoard[];
};

/** The shared rows split into one band per ruler: capability percentages, the
 * failure rate that reverses its ruler, and the Elo rating. Every shared board
 * lands in exactly one band, so a band split cannot drop a published row. */
export function sharedBands(boards: readonly PlottedBoard[]): SharedBand[] {
  const percent = boards.filter(
    (board) => board.unit === 'percent' && !board.lowerIsBetter
  );
  const failure = boards.filter((board) => board.lowerIsBetter);
  const elo = boards.filter((board) => board.unit === 'elo');
  if (failure.some((board) => board.unit !== 'percent')) {
    throw new Error('sharedBands: the failure band holds a non-percent board');
  }
  if (percent.length + failure.length + elo.length !== boards.length) {
    throw new Error('sharedBands: a shared board belongs to no band');
  }
  return [
    { kind: 'percent', boards: percent },
    { kind: 'failure', boards: failure },
    { kind: 'elo', boards: elo },
  ].filter((band) => band.boards.length > 0) as SharedBand[];
}

/** The quotient a published reading supports: its one row's points over its
 * task cost. An estimate supports no single quotient — its bounds give a span,
 * so this returns undefined instead of a misleading low end; surfaces that can
 * show the span call `pointsPerDollarRange`. */
export function pointsPerDollar(card: ModelCardData): number | undefined {
  const reading = card.intelligence;
  return reading?.provenance === 'published'
    ? reading.score / reading.costPerTask
    : undefined;
}

/** The full scenario span: lowest score over highest cost to highest score over
 * lowest cost. A scenario envelope, not a confidence interval. Published
 * readings have no band, so they return undefined. */
export function pointsPerDollarRange(
  card: ModelCardData
): readonly [number, number] | undefined {
  const reading = card.intelligence;
  return reading?.provenance === 'estimated'
    ? [
        reading.scoreRange[0] / reading.costPerTaskRange[1],
        reading.scoreRange[1] / reading.costPerTaskRange[0],
      ]
    : undefined;
}

/** One decimal: the quotient is derived, so extra digits claim precision the
 * inputs do not carry. */
export function formatPoints(value: number): string {
  return value.toFixed(1);
}

/** The two inputs, so a reader can check the plotted quotient. `/task` names
 * the divisor as cost per index task, never a rate per million tokens. */
export function pointsInputs(card: ModelCardData): string {
  const reading = card.intelligence;
  if (!reading) return '';
  return reading.provenance === 'estimated'
    ? `${reading.scoreRange[0]}–${reading.scoreRange[1]} ÷ ${formatUsd(reading.costPerTaskRange[0])}–${formatUsd(reading.costPerTaskRange[1])}/task`
    : `${reading.score} ÷ ${formatUsd(reading.costPerTask)}/task`;
}

/** Evenly spaced ticks across a board's domain. The axis prints the fractions a
 * reader needs; the domain stays the only source of its endpoints. */
export function axisTicks(
  domain: readonly [number, number],
  fractions: readonly number[]
): number[] {
  const [min, max] = domain;
  return fractions.map((fraction) => min + fraction * (max - min));
}

/** The scale a board prints, e.g. `0–100%` or `Elo 1100–1400`. A failure-rate
 * board prints its bounds in drawn order, so the descending pair is itself the
 * cue that the ruler runs the other way. */
export function domainLabel(board: {
  unit: BenchmarkUnit;
  domain: readonly [number, number];
  /** Absent reads as a rising ruler: the common case, and the old call shape. */
  lowerIsBetter?: boolean;
}): string {
  const [min, max] = board.domain;
  const [lo, hi] = board.lowerIsBetter ? [max, min] : [min, max];
  return board.unit === 'elo' ? `Elo ${lo}–${hi}` : `${lo}–${hi}%`;
}

/** Value to x on a board's ruler. A failure-rate board reverses the ruler, so a
 * better score sits further right, as on every other row. One direction source:
 * every row, axis and bar places a value through this function. */
export function boardScale(
  board: Pick<PlottedBoard, 'domain' | 'lowerIsBetter'>,
  x1: number,
  x2: number
): (value: number) => number {
  const fraction = linearScale(board.domain);
  return board.lowerIsBetter
    ? (value) => x2 - fraction(value) * (x2 - x1)
    : (value) => x1 + fraction(value) * (x2 - x1);
}

/** Ticks in drawn left-to-right order. The reversed board hands them over
 * descending, so the axis keeps its first label at the left edge. */
export function boardTicks(
  board: Pick<PlottedBoard, 'domain' | 'lowerIsBetter'>,
  fractions: readonly number[]
): number[] {
  const ticks = axisTicks(board.domain, fractions);
  return board.lowerIsBetter ? [...ticks].reverse() : ticks;
}

/** How many boards each card alone reports, in card order, so the tally under the
 * single-card ledger follows the data instead of a written count. */
export function claimTally(
  boards: readonly PlottedBoard[],
  cards: readonly ModelCardData[] = MODEL_CARDS
): { card: ModelCardData; count: number }[] {
  return cards.flatMap((card) => {
    const count = boards.filter((board) =>
      board.marks.some((mark) => mark.id === card.id)
    ).length;
    return count === 0 ? [] : [{ card, count }];
  });
}

/** Value as a fraction of a linear domain. */
export function linearScale(domain: readonly [number, number]) {
  const [min, max] = domain;
  return (value: number) => (value - min) / (max - min);
}

/** Value as a fraction of a logarithmic domain; input must stay positive. */
export function logScale(domain: readonly [number, number]) {
  const [min, max] = domain;
  const lo = Math.log10(min);
  const span = Math.log10(max) - lo;
  return (value: number) => (Math.log10(value) - lo) / span;
}

/** Three decimals below a cent, so a cache-read rate keeps its published figure. */
export function formatUsd(value: number): string {
  return `$${value < 0.01 ? value.toFixed(3) : value.toFixed(2)}`;
}

/** One currency symbol per range: $0.15–0.30, never $0.15–$0.30. */
export function formatRate(rate: RateRange): string {
  const low = formatUsd(rate.low);
  return rate.high === undefined
    ? low
    : `${low}–${formatUsd(rate.high).slice(1)}`;
}

/** Scores keep the precision their board prints: one decimal for a percent,
 * a whole number for Elo. */
export function formatScore(value: number, unit: BenchmarkUnit): string {
  return unit === 'elo' ? String(Math.round(value)) : value.toFixed(1);
}

/** A score with its earlier-generation mark, so every sheet and table prints the
 * same suffix. */
export function scoreText(
  value: number,
  unit: BenchmarkUnit,
  earlier: boolean
): string {
  return `${formatScore(value, unit)}${earlier ? EARLIER_MARK : ''}`;
}

/** Conservative width estimate for SVG text (0.6em per character, as the shared
 * text wrapper uses). */
export function textWidth(text: string, size: number): number {
  return text.length * size * 0.6;
}

/** Distance between two key items. */
const KEY_GAP = 20;

/** Where one job's key entry sits: its hairline, then its word. */
function keyJobItems(jobs: readonly JobId[], start: number) {
  let x = start;
  const items = jobs.map((job) => {
    const item = { job, x, label: JOB_LABEL[job] };
    x += JOB_TICKS.width + 4 + textWidth(item.label, 9.5) + KEY_GAP;
    return item;
  });
  return { items, end: items.length > 0 ? x - KEY_GAP : 0 };
}

/** The sheet key's layout: provenance first, then the jobs a tick can mean. The
 * jobs stay on the key's line while they fit beside provenance and drop to a
 * second line when they do not, so a phone never loses a word. */
export function keyLayout({
  jobs,
  width,
  markSize,
  earlier = false,
}: {
  jobs: readonly JobId[];
  /** Right edge the key may use. */
  width: number;
  /** Width of one provenance square: the key measures itself from it. */
  markSize: number;
  /** Show the earlier-generation entry when the sheet prints the mark. */
  earlier?: boolean;
}) {
  const independentTextX = markSize + 6;
  const vendorX =
    independentTextX + textWidth('independent run', 9.5) + KEY_GAP;
  const vendorTextX = vendorX + markSize + 6;
  let provenanceEnd = vendorTextX + textWidth('vendor-reported', 9.5);
  let earlierTextX: number | undefined;
  if (earlier) {
    earlierTextX = provenanceEnd + KEY_GAP;
    provenanceEnd = earlierTextX + textWidth(EARLIER_KEY, 9.5);
  }
  const inline = keyJobItems(jobs, provenanceEnd + KEY_GAP);
  const wraps = inline.end > width;
  const placed = wraps ? keyJobItems(jobs, 0) : inline;
  return {
    independentTextX,
    vendorX,
    vendorTextX,
    earlierTextX,
    wraps,
    items: placed.items,
  };
}

/** 0 = above the rule, 1 = below it, 2 = one step lower. */
export type LabelTier = 0 | 1 | 2;

export type LabelCell = { center: number; width: number };

/**
 * Greedy tier assignment for labels that sit on the same rule. A label takes the
 * highest tier whose last label it clears; marks arrive in x order, so one forward
 * pass is enough. Close marks fall to the next tier instead of overlapping.
 */
export function placeLabels(cells: readonly LabelCell[], gap = 6): LabelTier[] {
  const rightEdge: number[] = [Number.NEGATIVE_INFINITY, -Infinity, -Infinity];
  return cells.map(({ center, width }) => {
    const left = center - width / 2;
    const free = rightEdge.findIndex((edge) => left > edge + gap);
    const tier = (free === -1 ? 2 : free) as LabelTier;
    rightEdge[tier] = Math.max(rightEdge[tier], left + width);
    return tier;
  });
}

/** Keep a label inside the plot: its centre may move, its mark may not. */
export function clampLabelCenter(
  center: number,
  width: number,
  min: number,
  max: number
): number {
  const half = width / 2;
  return Math.min(Math.max(center, min + half), max - half);
}
