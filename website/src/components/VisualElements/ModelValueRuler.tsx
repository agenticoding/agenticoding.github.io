import clsx from 'clsx';
import type { ReactNode } from 'react';

import ModelProfileSheet from './ModelProfileSheet';
import {
  INDEX_SOURCE,
  MODEL_CARDS,
  VALUE_DOMAIN,
  type ModelCardData,
} from './modelCardData';
import {
  axisTicks,
  clampLabelCenter,
  formatPoints,
  formatUsd,
  linearScale,
  pointsInputs,
  pointsPerDollar,
  pointsPerDollarRange,
  textWidth,
} from './modelProfileModel';
import {
  GapText,
  ProviderMark,
  RateGlyph,
  scaled,
  TickMark,
} from './modelProfileMarks';
import { BandTitle, SheetAxis } from './ModelSheetParts';
import { ModelLogo, MobileAxis, MobileTrack } from './ModelMobileParts';
import {
  ModelHoverBand,
  ModelInk,
  useModelFocus,
  type ModelAnchor,
  type ModelFocus,
} from './modelSheetFocus';
import { SHEET } from './modelSheetGeometry';
import sheetStyles from './ModelProfileSheet.module.css';
import styles from './modelProfile.module.css';
import mobileStyles from './modelProfileMobile.module.css';

// One sheet, one ruler: what a dollar spent on index tasks buys. Token rates and
// generation speeds live on the candidate cards, where each number names its
// card; this figure keeps the derived measure no single card can show.

// Ticks come from the domain, so the ruler cannot print a scale the data lacks.
const VALUE_TICKS = axisTicks(VALUE_DOMAIN, [0, 0.25, 0.5, 0.75, 1]);

// The divisor is the index page's weighted cost per task, never a token rate.
const VALUE_TITLE = 'Value · pts ÷ $/task';
// Absence is written, never drawn as a zero.
const ABSENT_VALUE = 'not indexed';

const DESKTOP = {
  width: SHEET.width,
  height: 300,
  plotX: SHEET.plotX,
  plotRight: SHEET.plotRight,
  bandY: SHEET.titleY,
  axisY: SHEET.axisY,
  laneTop: 94,
  laneH: 56,
} as const;

/** One scale, shared by the axis and every mark on it. */
const valueAt = scaled(
  linearScale(VALUE_DOMAIN),
  DESKTOP.plotX,
  DESKTOP.plotRight
);

/** A cell's ink and the spans a pointer may aim at. One owner for both: an
 * anchor can never drift from the label it describes. */
type ValueInk = { ink: ReactNode; anchors: ModelAnchor[] };

/** One published reading on the ruler: the quotient above the tick and the
 * two inputs below it, so the arithmetic stays checkable.
 */
function publishedInk(card: ModelCardData, y: number, value: number): ValueInk {
  const x = valueAt(value);
  const inputs = pointsInputs(card);
  const quotient = formatPoints(value);
  // The inputs line can be wider than the rail leaves at its ends, so it may
  // slide inside the band while the tick keeps its place.
  const inputsX = clampLabelCenter(
    x,
    textWidth(inputs, 9.5),
    DESKTOP.plotX,
    DESKTOP.plotRight
  );
  return {
    ink: (
      <g>
        <TickMark x={x} y={y} text={quotient} />
        <text
          className={styles.detail}
          x={inputsX}
          y={y + 18}
          textAnchor="middle"
        >
          {inputs}
        </text>
      </g>
    ),
    anchors: [
      { id: card.id, x1: x - 4, x2: x + 4, y },
      {
        id: card.id,
        x1: x - textWidth(quotient, 10) / 2,
        x2: x + textWidth(quotient, 10) / 2,
        y: y - 14,
      },
      {
        id: card.id,
        x1: inputsX - textWidth(inputs, 9.5) / 2,
        x2: inputsX + textWidth(inputs, 9.5) / 2,
        y: y + 14,
      },
    ],
  };
}

/** An estimate has no measured point. Its lane draws the whole scenario span
 * to scale, each bound labelled at its own end; no single quotient is printed
 * because no source publishes one. */
function estimatedInk(
  card: ModelCardData,
  y: number,
  range: readonly [number, number]
): ValueInk {
  const x1 = valueAt(range[0]);
  const x2 = valueAt(range[1]);
  const inputs = pointsInputs(card);
  const low = formatPoints(range[0]);
  const high = formatPoints(range[1]);
  const inputsX = clampLabelCenter(
    (x1 + x2) / 2,
    textWidth(inputs, 9.5),
    DESKTOP.plotX,
    DESKTOP.plotRight
  );
  return {
    ink: (
      <g>
        <RateGlyph x={x1} y={y} low={0} high={x2 - x1} />
        <text className={styles.markLabel} x={x1} y={y - 12} textAnchor="end">
          {low}
        </text>
        <text className={styles.markLabel} x={x2} y={y - 12}>
          {high}
        </text>
        <text
          className={styles.detail}
          x={inputsX}
          y={y + 18}
          textAnchor="middle"
        >
          {inputs}
        </text>
      </g>
    ),
    anchors: [
      { id: card.id, x1, x2, y },
      {
        id: card.id,
        x1: x1 - textWidth(low, 10) / 2,
        x2: x1 + textWidth(low, 10) / 2,
        y: y - 14,
      },
      {
        id: card.id,
        x1: x2 - textWidth(high, 10) / 2,
        x2: x2 + textWidth(high, 10) / 2,
        y: y - 14,
      },
      {
        id: card.id,
        x1: inputsX - textWidth(inputs, 9.5) / 2,
        x2: inputsX + textWidth(inputs, 9.5) / 2,
        y: y + 14,
      },
    ],
  };
}

/** Absence names a model too: its written gap can raise the model's ink. */
function absentInk(card: ModelCardData, y: number): ValueInk {
  const x = (DESKTOP.plotX + DESKTOP.plotRight) / 2;
  return {
    ink: (
      <GapText
        x1={DESKTOP.plotX}
        x2={DESKTOP.plotRight}
        y={y}
        text={ABSENT_VALUE}
      />
    ),
    anchors: [
      {
        id: card.id,
        x1: x - textWidth(ABSENT_VALUE, 9.5) / 2,
        x2: x + textWidth(ABSENT_VALUE, 9.5) / 2,
        y,
      },
    ],
  };
}

function valueInk(card: ModelCardData, y: number): ValueInk {
  const range = pointsPerDollarRange(card);
  if (range) return estimatedInk(card, y, range);
  const value = pointsPerDollar(card);
  return value === undefined
    ? absentInk(card, y)
    : publishedInk(card, y, value);
}

function Lane({
  card,
  y,
  focus,
}: {
  card: ModelCardData;
  y: number;
  focus: ModelFocus;
}) {
  const { ink, anchors } = valueInk(card, y);
  const name = {
    id: card.id,
    x1: 0,
    x2: 22 + textWidth(card.shortName, 12),
    y,
  };
  return (
    <g>
      {/* The track is the graph: it stays at full ink while models step back. */}
      <line
        className={styles.track}
        x1={DESKTOP.plotX}
        x2={DESKTOP.plotRight}
        y1={y}
        y2={y}
      />
      <ModelInk id={card.id} focus={focus}>
        <g transform={`translate(0 ${y - 12})`}>
          <ProviderMark provider={card.provider} size={16} />
        </g>
        <text className={styles.name} x={22} y={y + 4}>
          {card.shortName}
        </text>
        {ink}
      </ModelInk>
      <ModelHoverBand
        x={0}
        y={y - 22}
        width={DESKTOP.plotRight}
        height={DESKTOP.laneH}
        anchors={[name, ...anchors]}
        focus={focus}
      />
    </g>
  );
}

function ValueBand({ focus }: { focus: ModelFocus }) {
  const last = DESKTOP.laneTop + (MODEL_CARDS.length - 1) * DESKTOP.laneH;
  return (
    <g>
      <BandTitle y={DESKTOP.bandY}>{VALUE_TITLE}</BandTitle>
      <SheetAxis
        scale={valueAt}
        ticks={VALUE_TICKS}
        y={DESKTOP.axisY}
        top={DESKTOP.laneTop - 14}
        bottom={last + 16}
        anchors="ends"
      />
      {MODEL_CARDS.map((card, index) => (
        <Lane
          key={card.id}
          card={card}
          y={DESKTOP.laneTop + index * DESKTOP.laneH}
          focus={focus}
        />
      ))}
    </g>
  );
}

function DesktopSheet() {
  const focus = useModelFocus();
  return (
    <svg
      className={clsx(sheetStyles.sheet, sheetStyles.desktopSheet)}
      viewBox={`0 0 ${DESKTOP.width} ${DESKTOP.height}`}
      aria-hidden="true"
    >
      <ValueBand focus={focus} />
    </svg>
  );
}

const valuePercent = (value: number) => linearScale(VALUE_DOMAIN)(value) * 100;

// The phone sheet keeps the ruler: one shared scale, one marker or span per
// model. HTML reflows at any width, so the type never scales below legibility.
const MOBILE_TICKS = VALUE_TICKS.map((value) => ({
  percent: valuePercent(value),
  label: String(value),
}));

function MobileRow({ card }: { card: ModelCardData }) {
  const range = pointsPerDollarRange(card);
  const value = pointsPerDollar(card);
  const printed =
    range !== undefined
      ? `${formatPoints(range[0])}–${formatPoints(range[1])}`
      : value === undefined
        ? ABSENT_VALUE
        : formatPoints(value);
  const hasReading = value !== undefined || range !== undefined;
  return (
    <li className={mobileStyles.row}>
      <div className={mobileStyles.rowHead}>
        <ModelLogo provider={card.provider} size={14} />
        <span className={mobileStyles.modelName}>{card.shortName}</span>
        <span
          className={clsx(
            mobileStyles.value,
            !hasReading && mobileStyles.absent
          )}
        >
          {printed}
        </span>
      </div>
      {hasReading ? (
        <p className={mobileStyles.detail}>{pointsInputs(card)}</p>
      ) : null}
      {hasReading ? (
        <MobileTrack
          ticks={MOBILE_TICKS}
          markerPercent={value === undefined ? undefined : valuePercent(value)}
          range={
            range === undefined
              ? undefined
              : ([valuePercent(range[0]), valuePercent(range[1])] as const)
          }
        />
      ) : null}
    </li>
  );
}

function MobileSheet() {
  return (
    <div className={mobileStyles.sheet}>
      <p className={mobileStyles.bandTitle}>{VALUE_TITLE}</p>
      <MobileAxis ticks={MOBILE_TICKS} />
      <ul className={mobileStyles.rows}>
        {MODEL_CARDS.map((card) => (
          <MobileRow key={card.id} card={card} />
        ))}
      </ul>
    </div>
  );
}

type IndexReading = NonNullable<ModelCardData['intelligence']>;
type EstimatedIndexReading = Extract<IndexReading, { provenance: 'estimated' }>;
type PublishedIndexReading = Extract<IndexReading, { provenance: 'published' }>;

/** Estimated cells name every bound: a scenario has no single point to print. */
function EstimatedIndexCells({
  reading,
  range,
}: {
  reading: EstimatedIndexReading;
  range: readonly [number, number];
}) {
  return (
    <>
      <td>
        Assumed {reading.scoreRange[0]}–{reading.scoreRange[1]}
      </td>
      <td>
        Assumed {formatUsd(reading.costPerTaskRange[0])}–
        {formatUsd(reading.costPerTaskRange[1])}
      </td>
      <td>
        Scenario {formatPoints(range[0])}–{formatPoints(range[1])}
      </td>
      <td>Not measured</td>
    </>
  );
}

/** Published cells print the leaderboard row and the ratio this figure derives. */
function PublishedIndexCells({
  card,
  reading,
}: {
  card: ModelCardData;
  reading: PublishedIndexReading;
}) {
  const value = pointsPerDollar(card);
  return (
    <>
      <td>{reading.score}</td>
      <td>{formatUsd(reading.costPerTask)}</td>
      <td>{value === undefined ? ABSENT_VALUE : formatPoints(value)}</td>
      <td>{reading.config}</td>
    </>
  );
}

function IndexCells({ card }: { card: ModelCardData }) {
  const reading = card.intelligence;
  if (!reading) {
    return <td colSpan={4}>not indexed on {INDEX_SOURCE.label}</td>;
  }
  if (reading.provenance === 'published') {
    return <PublishedIndexCells card={card} reading={reading} />;
  }
  return (
    <EstimatedIndexCells
      reading={reading}
      range={pointsPerDollarRange(card)!}
    />
  );
}

function DataTable() {
  return (
    <table className={styles.srOnly}>
      <caption>
        Intelligence per dollar for the four model cards: Artificial Analysis
        Intelligence Index points, the weighted cost per index task, and the
        ratio this figure derives by dividing one by the other. Token rates and
        generation speeds sit on the candidate cards above. Mercury has no
        Artificial Analysis reading; its row is an illustrative scenario whose
        points, task cost and ratio are assumed ranges, not measurements or a
        confidence interval. The bounds do not rank Mercury against the other
        cards.
      </caption>
      <thead>
        <tr>
          <th scope="col">Card</th>
          <th scope="col">Index points</th>
          <th scope="col">Cost per index task</th>
          <th scope="col">Index points per dollar of task cost (derived)</th>
          <th scope="col">Effort configuration</th>
        </tr>
      </thead>
      <tbody>
        {MODEL_CARDS.map((card) => (
          <tr key={card.id}>
            <th scope="row">{card.shortName}</th>
            <IndexCells card={card} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ModelValueRuler() {
  return (
    <ModelProfileSheet
      ariaLabel="Intelligence per dollar for four model cards: Artificial Analysis Intelligence Index points divided by that page's weighted cost per index task, on a linear scale from zero to one hundred. The ratios are derived here, and task cost is not a price per million tokens. Mercury has no Artificial Analysis reading; its lane draws the assumed span of an illustrative scenario to scale between its labelled bounds, never a measured point. Those bounds are not measurements or a confidence interval and do not rank Mercury against the other cards."
      desktop={<DesktopSheet />}
      mobile={<MobileSheet />}
      table={<DataTable />}
    />
  );
}
