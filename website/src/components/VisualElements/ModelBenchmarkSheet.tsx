import clsx from 'clsx';

import { EmojiImage } from './ActorNodes';
import { jobsPresent, type JobId } from './benchmarkJobs.ts';
import ModelProfileSheet, { BoardScoreTable } from './ModelProfileSheet';
import { BOARD_EMOJI } from './modelProfileEmoji';
import { JOB_TICKS, MOBILE_SHEET, SHEET } from './modelSheetGeometry';
import {
  boardScale,
  boardTicks,
  claimTally,
  clampLabelCenter,
  domainLabel,
  EARLIER_MARK,
  scoreText,
  keyLayout,
  placeLabels,
  sharedBands,
  sheetBoards,
  textWidth,
  type BenchmarkSheetId,
  type LabelTier,
  type PlottedBoard,
  type SharedBand,
} from './modelProfileModel';
import {
  LABEL_SIZE,
  LOGO_SIZE,
  LOGO_SPAN,
  MARK_SIZE,
  ProviderMark,
  Square,
  valueLabel,
  valueLogoX,
} from './modelProfileMarks';
import {
  BandTitle,
  JobTicks,
  SheetAxis,
  SheetKey,
  SheetValue,
} from './ModelSheetParts';
import {
  ModelHoverBand,
  ModelInk,
  useModelFocus,
  type ModelAnchor,
  type ModelFocus,
} from './modelSheetFocus';
import sheetStyles from './ModelProfileSheet.module.css';
import styles from './modelProfile.module.css';

// Two bands, one rule: a board two or more cards ran is a comparison; a board one
// card ran is a claim. Coding gets the first sheet because it holds the most
// boards; the remaining jobs share the second. The bands never share a ruler, so
// a single-card value cannot read as a comparison.

const SHARED_TITLE = 'Two or more cards · %';
const CLAIM_TITLE = 'One card only · %';
const ELO_TITLE = 'Rating · Elo';
/** The band where a lower reading is better. Its subject names the polarity; the
 * axis reverses so the better score still sits further right. */
const INVERTED_TITLE = 'Failure rate · %';

const SHARED_TOP = 96;
const SHARED_ROW_H = 72;
const CLAIM_ROW_H = 24;
/** Distance from the last shared label tier to the next band rule. */
const BAND_GAP = 60;
/** Inside a shared band: rule, title, axis, first row. */
const BAND_TITLE_GAP = 24;
const BAND_AXIS_GAP = 14;
const BAND_ROW_GAP = 30;
/** Grid starts below the axis, not at it. */
const GRID_TOP_GAP = SHEET.gridTop - SHEET.axisY;
const CLAIM_TITLE_GAP = 40;
const CLAIM_AXIS_GAP = 14;
const CLAIM_TOP_GAP = 32;

const MOBILE_TOP = 72;
/** Bar span on a phone. Ends short of the right-aligned value column, which
 * holds the score and its earlier-generation mark without touching the bar. */
const MOBILE_BAR_MAX = 168;
const MOBILE_CLAIM_GAP = 24;
const MOBILE_CLAIM_TITLE_GAP = 22;
const MOBILE_CLAIM_ROW_H = 20;

type SharedBandLayout = {
  kind: SharedBand['kind'];
  boards: readonly PlottedBoard[];
  /** Rule above the band; the first band starts under the key instead. */
  ruleY?: number;
  titleY: number;
  axisY: number;
  gridTop: number;
  rowTop: number;
  rowH: number;
  gridBottom: number;
};

type DesktopLayout = {
  width: number;
  height: number;
  plotX: number;
  plotRight: number;
  keyY: number;
  bands: SharedBandLayout[];
  claimsRuleY: number;
  claimsTitleY: number;
  claimsAxisY: number;
  claimsRowTop: number;
  claimsRailX1: number;
  claimsRailX2: number;
  claimsValueRight: number;
};

/** The frame stacks one band per ruler, then the claim band. Each band measures
 * from the previous band's last row, so a row added anywhere moves the rules and
 * the bottom instead of colliding with them. */
function desktopLayout(
  shared: readonly PlottedBoard[],
  claims: readonly PlottedBoard[]
): DesktopLayout {
  const groups = sharedBands(shared);
  if (!groups.some((group) => group.kind === 'percent')) {
    throw new Error('ModelBenchmarkSheet: a sheet needs a percent band');
  }
  let last = SHARED_TOP - SHARED_ROW_H;
  const bands = groups.map((group, index) => {
    const ruleY = index === 0 ? undefined : last + BAND_GAP;
    const titleY = ruleY === undefined ? SHEET.titleY : ruleY + BAND_TITLE_GAP;
    const axisY = ruleY === undefined ? SHEET.axisY : titleY + BAND_AXIS_GAP;
    const rowTop = ruleY === undefined ? SHARED_TOP : axisY + BAND_ROW_GAP;
    const lastY = rowTop + (group.boards.length - 1) * SHARED_ROW_H;
    last = lastY;
    return {
      kind: group.kind,
      boards: group.boards,
      ruleY,
      titleY,
      axisY,
      gridTop: axisY + GRID_TOP_GAP,
      rowTop,
      rowH: SHARED_ROW_H,
      gridBottom: lastY + 44,
    };
  });
  const claimsRuleY = last + BAND_GAP;
  const claimsTitleY = claimsRuleY + CLAIM_TITLE_GAP;
  const claimsAxisY = claimsTitleY + CLAIM_AXIS_GAP;
  const claimsRowTop = claimsAxisY + CLAIM_TOP_GAP;
  return {
    width: SHEET.width,
    height: claimsRowTop + (claims.length - 1) * CLAIM_ROW_H + 16,
    plotX: SHEET.plotX,
    plotRight: SHEET.plotRight,
    keyY: SHEET.keyY,
    bands,
    claimsRuleY,
    claimsTitleY,
    claimsAxisY,
    claimsRowTop,
    claimsRailX1: SHEET.plotX,
    claimsRailX2: 760,
    claimsValueRight: SHEET.plotRight,
  };
}

type PlacedMark = {
  id: PlottedBoard['marks'][number]['id'];
  provider: string;
  x: number;
  label: string;
  left: number;
  labelWidth: number;
  tier: LabelTier;
  tag: PlottedBoard['marks'][number]['tag'];
  dy: number;
};

/** Labels on one rule: greedy tiers, so close marks fall to the next line
 * instead of printing over each other. */
function placeMarks(board: PlottedBoard, x1: number, x2: number): PlacedMark[] {
  const at = boardScale(board, x1, x2);
  const marks = board.marks.map((mark) => {
    const label = `${mark.mark} ${scoreText(mark.value, board.unit, mark.earlierGeneration !== undefined)}`;
    return {
      id: mark.id,
      provider: mark.provider,
      x: at(mark.value),
      label,
      labelWidth: textWidth(label, LABEL_SIZE),
      tag: mark.tag,
    };
  });
  const ordered = [...marks].sort((a, b) => a.x - b.x);
  const tiers = placeLabels(
    ordered.map(({ x, labelWidth }) => ({
      center: x,
      width: labelWidth + LOGO_SPAN,
    }))
  );
  const tierOf = new Map(ordered.map((mark, index) => [mark.id, tiers[index]]));
  const yOffset = new Map(
    ordered.map((mark) => {
      const tied = marks.filter((entry) => entry.x === mark.x);
      const index = tied.findIndex((entry) => entry.id === mark.id);
      return [mark.id, (index - (tied.length - 1) / 2) * 9] as const;
    })
  );
  return marks.map((mark) => ({
    ...mark,
    tier: tierOf.get(mark.id) ?? 0,
    dy: yOffset.get(mark.id) ?? 0,
    left:
      clampLabelCenter(mark.x, mark.labelWidth + LOGO_SPAN, x1, x2) -
      (mark.labelWidth + LOGO_SPAN) / 2,
  }));
}

const TIER: Record<LabelTier, { baseline: number; edge: number }> = {
  0: { baseline: -13, edge: -9 },
  1: { baseline: 22, edge: 9 },
  2: { baseline: 40, edge: 9 },
};

function BoardMark({ mark, y }: { mark: PlacedMark; y: number }) {
  const tier = TIER[mark.tier];
  const at = y + mark.dy;
  return (
    <g>
      <Square x={mark.x} y={at} tag={mark.tag} />
      <line
        className={styles.leader}
        x1={mark.x}
        x2={mark.x}
        y1={at + (mark.tier === 0 ? -5 : 5)}
        y2={y + tier.edge}
      />
      <g transform={`translate(${mark.left} ${y + tier.baseline - 8})`}>
        <ProviderMark provider={mark.provider} size={LOGO_SIZE} />
      </g>
      <text
        className={styles.markLabel}
        x={mark.left + LOGO_SPAN}
        y={y + tier.baseline}
      >
        {mark.label}
      </text>
    </g>
  );
}
function markAnchors(marks: readonly PlacedMark[], y: number): ModelAnchor[] {
  return marks.flatMap((mark) => [
    { id: mark.id, x1: mark.x - 4, x2: mark.x + 4, y: y + mark.dy },
    {
      id: mark.id,
      x1: mark.left,
      x2: mark.left + mark.labelWidth + LOGO_SPAN,
      y: y + TIER[mark.tier].baseline - 3,
    },
  ]);
}

function BoardRow({
  board,
  y,
  plotX,
  plotRight,
  rowH,
  present,
  focus,
}: {
  board: PlottedBoard;
  y: number;
  plotX: number;
  plotRight: number;
  rowH: number;
  present: readonly JobId[];
  focus: ModelFocus;
}) {
  const marks = placeMarks(board, plotX, plotRight);
  return (
    <g>
      <EmojiImage asset={BOARD_EMOJI[board.id]} x={0} y={y - 6} size={14} />
      <text className={styles.rowLabel} x={20} y={y + 4}>
        {board.label}
      </text>
      <JobTicks
        jobs={board.jobs}
        present={present}
        x={JOB_TICKS.x}
        baseline={y + 4}
      />
      <line className={styles.track} x1={plotX} x2={plotRight} y1={y} y2={y} />
      {marks.map((mark) => (
        <ModelInk key={mark.id} id={mark.id} focus={focus}>
          <BoardMark mark={mark} y={y} />
        </ModelInk>
      ))}
      <ModelHoverBand
        x={plotX}
        y={y - 24}
        width={plotRight - plotX}
        height={rowH}
        anchors={markAnchors(marks, y)}
        focus={focus}
      />
    </g>
  );
}

function ClaimRow({
  board,
  y,
  layout,
  present,
  focus,
}: {
  board: PlottedBoard;
  y: number;
  layout: DesktopLayout;
  present: readonly JobId[];
  focus: ModelFocus;
}) {
  const mark = board.marks[0];
  const at = boardScale(board, layout.claimsRailX1, layout.claimsRailX2);
  const value = valueLabel(mark, board.unit);
  const x = at(mark.value);
  const anchors: ModelAnchor[] = [
    { id: mark.id, x1: x - 4, x2: x + 4, y },
    {
      id: mark.id,
      x1: valueLogoX(value, layout.claimsValueRight),
      x2: layout.claimsValueRight,
      y,
    },
  ];
  return (
    <g>
      <EmojiImage asset={BOARD_EMOJI[board.id]} x={0} y={y - 6} size={14} />
      <text className={styles.rowLabel} x={20} y={y + 4}>
        {board.label}
      </text>
      <JobTicks
        jobs={board.jobs}
        present={present}
        x={JOB_TICKS.x}
        baseline={y + 4}
      />
      <line
        className={styles.track}
        x1={layout.claimsRailX1}
        x2={layout.claimsRailX2}
        y1={y}
        y2={y}
      />
      <ModelInk id={mark.id} focus={focus}>
        <Square x={x} y={y} tag={mark.tag} />
        <SheetValue
          right={layout.claimsValueRight}
          y={y}
          provider={mark.provider}
          text={value}
        />
      </ModelInk>
      <ModelHoverBand
        x={layout.claimsRailX1}
        y={y - 12}
        width={layout.claimsValueRight - layout.claimsRailX1}
        height={CLAIM_ROW_H}
        anchors={anchors}
        focus={focus}
      />
    </g>
  );
}

const BAND_TITLE: Record<SharedBand['kind'], string> = {
  percent: SHARED_TITLE,
  failure: INVERTED_TITLE,
  elo: ELO_TITLE,
};

/** Percent bands print quarter ticks and a grid; the Elo band prints its ends
 * only. The reversed band keeps the percent ticks, in drawn order. */
const PERCENT_FRACTIONS = [0, 0.25, 0.5, 0.75, 1] as const;

/** One band's scale: the shared axis, driven by that band's own board. */
function BandScale({
  band,
  x1,
  x2,
}: {
  band: SharedBandLayout;
  x1: number;
  x2: number;
}) {
  const board = band.boards[0];
  const percent = band.kind !== 'elo';
  return (
    <SheetAxis
      scale={boardScale(board, x1, x2)}
      ticks={boardTicks(board, percent ? PERCENT_FRACTIONS : [0, 0.5, 1])}
      y={band.axisY}
      top={percent ? band.gridTop : undefined}
      bottom={percent ? band.gridBottom : undefined}
      format={percent ? (tick) => `${tick}%` : String}
      anchors={percent ? 'ends' : 'center'}
    />
  );
}

function DesktopBand({
  shared,
  claims,
  present,
  focus,
}: {
  shared: readonly PlottedBoard[];
  claims: readonly PlottedBoard[];
  present: readonly JobId[];
  focus: ModelFocus;
}) {
  const layout = desktopLayout(shared, claims);
  const lastClaim = layout.claimsRowTop + (claims.length - 1) * CLAIM_ROW_H;
  return (
    <g>
      {layout.bands.map((band) => (
        <g key={band.kind}>
          {band.ruleY === undefined ? null : (
            <line
              className={styles.bandRule}
              x1={0}
              x2={layout.plotRight}
              y1={band.ruleY}
              y2={band.ruleY}
            />
          )}
          <BandTitle y={band.titleY}>{BAND_TITLE[band.kind]}</BandTitle>
          <BandScale band={band} x1={layout.plotX} x2={layout.plotRight} />
          {band.boards.map((board, index) => (
            <BoardRow
              key={board.id}
              board={board}
              y={band.rowTop + index * band.rowH}
              plotX={layout.plotX}
              plotRight={layout.plotRight}
              rowH={band.rowH}
              present={present}
              focus={focus}
            />
          ))}
        </g>
      ))}
      <line
        className={styles.bandRule}
        x1={0}
        x2={layout.plotRight}
        y1={layout.claimsRuleY}
        y2={layout.claimsRuleY}
      />
      <BandTitle y={layout.claimsTitleY}>{CLAIM_TITLE}</BandTitle>
      <SheetAxis
        scale={boardScale(claims[0], layout.claimsRailX1, layout.claimsRailX2)}
        ticks={boardTicks(claims[0], PERCENT_FRACTIONS)}
        y={layout.claimsAxisY}
        top={layout.claimsAxisY}
        bottom={lastClaim + 12}
        format={(tick) => `${tick}%`}
        anchors="ends"
      />
      {claims.map((board, index) => (
        <ClaimRow
          key={board.id}
          board={board}
          y={layout.claimsRowTop + index * CLAIM_ROW_H}
          layout={layout}
          present={present}
          focus={focus}
        />
      ))}
    </g>
  );
}

type MobileGroup = {
  board: PlottedBoard;
  labelY: number;
  bars: { mark: PlottedBoard['marks'][number]; y: number; width: number }[];
};

/** Stacked cards on a phone cannot show one ruler, so each marked card becomes a
 * bar from the row's own origin. The group label names the scale. A failure-rate
 * row keeps its printed value as the bar's length and anchors the bar at the
 * right, so a better score sits further right here too. */
function mobileGroup(
  board: PlottedBoard,
  startY: number
): { group: MobileGroup; nextY: number } {
  const better = (a: PlottedBoard['marks'][number], b: typeof a) =>
    board.lowerIsBetter ? a.value - b.value : b.value - a.value;
  const marks = [...board.marks].sort(better);
  const scale = boardScale(board, 0, 1);
  const group: MobileGroup = {
    board,
    labelY: startY,
    bars: marks.map((mark, index) => ({
      mark,
      y: startY + 18 + index * 16,
      width: Math.max(scale(mark.value) * MOBILE_BAR_MAX, 2),
    })),
  };
  return {
    group,
    nextY: startY + 16 + marks.length * 16 + 10,
  };
}

function MobileGroupRow({
  group,
  barX,
  present,
}: {
  group: MobileGroup;
  barX: number;
  present: readonly JobId[];
}) {
  const { board, labelY, bars } = group;
  // A row whose ruler differs from the stack's title names its own scale, so the
  // descending range is the cue that a lower score is the better one.
  const name =
    board.unit === 'elo' || board.lowerIsBetter
      ? `${board.label} · ${domainLabel(board)}`
      : board.label;
  const barLeft = barX + 72;
  const barRight = barLeft + MOBILE_BAR_MAX;
  return (
    <g>
      <text className={styles.rowLabel} x={0} y={labelY}>
        {name}
      </text>
      <JobTicks
        jobs={board.jobs}
        present={present}
        x={textWidth(name, 11) + JOB_TICKS.mobileGap}
        baseline={labelY}
      />
      {bars.map(({ mark, y, width }) => (
        <g key={mark.id}>
          <Square x={barX - 12} y={y - 4} tag={mark.tag} />
          <g transform={`translate(${barX} ${y - 8})`}>
            <ProviderMark provider={mark.provider} size={LOGO_SIZE} />
          </g>
          <text className={styles.detail} x={barX + LOGO_SPAN} y={y}>
            {mark.mark}
          </text>
          <rect
            className={styles.bar}
            x={board.lowerIsBetter ? barRight - width : barLeft}
            y={y - 5}
            width={width}
            height={5}
          />
          <text
            className={styles.markLabel}
            x={MOBILE_SHEET.plotRight}
            y={y}
            textAnchor="end"
          >
            {scoreText(
              mark.value,
              board.unit,
              mark.earlierGeneration !== undefined
            )}
          </text>
        </g>
      ))}
    </g>
  );
}

function MobileClaimRow({
  board,
  y,
  present,
  valueRight,
}: {
  board: PlottedBoard;
  y: number;
  present: readonly JobId[];
  valueRight: number;
}) {
  const mark = board.marks[0];
  const value = valueLabel(mark, board.unit);
  return (
    <g>
      <EmojiImage asset={BOARD_EMOJI[board.id]} x={0} y={y - 8} size={10} />
      <text className={styles.rowLabel} x={13} y={y + 3}>
        {board.label}
      </text>
      <JobTicks
        jobs={board.jobs}
        present={present}
        x={13 + textWidth(board.label, 11) + JOB_TICKS.mobileGap}
        baseline={y + 3}
      />
      <Square x={valueLogoX(value, valueRight) - 12} y={y} tag={mark.tag} />
      <SheetValue
        right={valueRight}
        y={y}
        provider={mark.provider}
        text={value}
      />
    </g>
  );
}

function MobileBand({
  shared,
  claims,
  present,
}: {
  shared: readonly PlottedBoard[];
  claims: readonly PlottedBoard[];
  present: readonly JobId[];
}) {
  const percent = shared.find(
    (board) => board.unit === 'percent' && !board.lowerIsBetter
  );
  if (!percent) {
    throw new Error('ModelBenchmarkSheet: a sheet needs a percent band');
  }
  const wraps = keyLayout({
    jobs: present,
    width: MOBILE_SHEET.width,
    markSize: MARK_SIZE,
  }).wraps;
  const sharedTitleY = wraps ? 54 : 40;
  let y = MOBILE_TOP;
  const groups: MobileGroup[] = [];
  // Desktop band order, so a phone reads the bands the same way round.
  for (const board of sharedBands(shared).flatMap((band) => band.boards)) {
    const placed = mobileGroup(board, y);
    groups.push(placed.group);
    y = placed.nextY;
  }
  const claimsTitleY = y + MOBILE_CLAIM_GAP;
  const claimsRowTop = claimsTitleY + MOBILE_CLAIM_TITLE_GAP;
  const height = claimsRowTop + (claims.length - 1) * MOBILE_CLAIM_ROW_H + 14;
  return (
    <svg
      className={clsx(sheetStyles.sheet, sheetStyles.mobileSheet)}
      viewBox={`0 0 ${MOBILE_SHEET.width} ${height}`}
      aria-hidden="true"
    >
      <SheetKey
        y={MOBILE_SHEET.keyY}
        width={MOBILE_SHEET.width}
        jobs={present}
        earlier={hasEarlier(shared, claims)}
      />
      <BandTitle y={sharedTitleY}>
        {`Two or more cards · ${domainLabel(percent)}`}
      </BandTitle>
      {groups.map((group) => (
        <MobileGroupRow
          key={group.board.id}
          group={group}
          barX={68}
          present={present}
        />
      ))}
      <BandTitle y={claimsTitleY}>
        {`One card only · ${domainLabel(claims[0])}`}
      </BandTitle>
      {claims.map((board, index) => (
        <MobileClaimRow
          key={board.id}
          board={board}
          y={claimsRowTop + index * MOBILE_CLAIM_ROW_H}
          present={present}
          valueRight={MOBILE_SHEET.plotRight}
        />
      ))}
    </svg>
  );
}

function DesktopSheet({
  shared,
  claims,
  present,
}: {
  shared: readonly PlottedBoard[];
  claims: readonly PlottedBoard[];
  present: readonly JobId[];
}) {
  const focus = useModelFocus();
  const layout = desktopLayout(shared, claims);
  return (
    <svg
      className={clsx(sheetStyles.sheet, sheetStyles.desktopSheet)}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      aria-hidden="true"
    >
      <SheetKey
        y={layout.keyY}
        width={layout.width}
        jobs={present}
        earlier={hasEarlier(shared, claims)}
      />
      <DesktopBand
        shared={shared}
        claims={claims}
        present={present}
        focus={focus}
      />
    </svg>
  );
}

/** A sheet whose drawing prints the earlier-generation mark keys it. */
function hasEarlier(
  shared: readonly PlottedBoard[],
  claims: readonly PlottedBoard[]
): boolean {
  return [...shared, ...claims].some((board) =>
    board.marks.some((mark) => mark.earlierGeneration !== undefined)
  );
}

const EARLIER_COPY = `A ${EARLIER_MARK} after a value marks a reading from an earlier generation of that card's model.`;

const SHEET_COPY: Record<BenchmarkSheetId, { aria: string; table: string }> = {
  coding: {
    aria: `Coding evidence in two bands. The upper band holds boards two or more cards ran, on a percentage scale; a filled square marks an independent run, an open square a vendor result. The lower band holds one-card results; each is the sole published result for its board. ${EARLIER_COPY} The bands do not compare. A missing mark means no published result.`,
    table: `Coding boards. The upper rows are comparisons; the lower rows are single-card claims. ${EARLIER_COPY} A blank cell means no published result.`,
  },
  other: {
    aria: `Boards outside the coding job, in four bands. The upper band holds the percentage comparisons; Sycophancy Eval sits alone on a reversed ruler, because a lower rate is better. AA-3D is an Elo rating in its own band. The lower band holds one-card results. ${EARLIER_COPY} The bands do not compare. A missing mark means no published result.`,
    table: `Boards outside the coding job. The upper rows are comparisons; Sycophancy Eval is a failure rate, so lower is better; AA-3D is an Elo rating; the lower rows are single-card claims. ${EARLIER_COPY} A blank cell means no published result.`,
  },
};

/** The tally a caption prints: a claim about one sheet's single-reader rows,
 * derived from the data so it cannot drift. */
export function ClaimTally({ sheet }: { sheet: BenchmarkSheetId }) {
  const tally = claimTally(sheetBoards(sheet).claims);
  return (
    <>
      Boards with one reader:{' '}
      {tally.map(({ card, count }, index) => (
        <span key={card.id}>
          {count}
          {'\u00A0'}
          {card.mark}
          {index === tally.length - 1 ? '.' : ' · '}
        </span>
      ))}
    </>
  );
}

export default function ModelBenchmarkSheet({
  sheet,
}: {
  sheet: BenchmarkSheetId;
}) {
  const { shared, claims } = sheetBoards(sheet);
  const present = jobsPresent([...shared, ...claims]);
  // Coding is one job, so its key would repeat the same tick on every row. The
  // band title already names the job; the key then explains provenance only.
  const jobs = sheet === 'coding' ? [] : present;
  return (
    <ModelProfileSheet
      ariaLabel={SHEET_COPY[sheet].aria}
      desktop={<DesktopSheet shared={shared} claims={claims} present={jobs} />}
      mobile={<MobileBand shared={shared} claims={claims} present={jobs} />}
      table={
        <BoardScoreTable
          boards={[...shared, ...claims]}
          caption={SHEET_COPY[sheet].table}
        />
      }
    />
  );
}
