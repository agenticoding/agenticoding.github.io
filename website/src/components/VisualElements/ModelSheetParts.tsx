import type { ReactNode } from 'react';

import { JOB_TONE, type JobId } from './benchmarkJobs.ts';
import { tileToneVars } from './diagramTileLayout.ts';
import { EARLIER_KEY, keyLayout } from './modelProfileModel.ts';
import { JOB_TICKS } from './modelSheetGeometry.ts';
import {
  LOGO_SIZE,
  MARK_SIZE,
  ProviderMark,
  valueLogoX,
} from './modelProfileMarks';
import styles from './modelProfile.module.css';

// The sheet grammar: one key, one band title, one axis, one value tag. A figure
// declares which bands and rows it has; it never redraws these primitives.

/** Second key line, used only when the job entries do not fit beside provenance. */
const KEY_STEP = 14;

/** One hairline per job, in the sheet's slot columns, so a job always lands in
 * the same column and two hairlines read as "both jobs". A row with no hairline
 * serves none of the jobs the sheet keys. */
export function JobTicks({
  jobs,
  present,
  x,
  baseline,
}: {
  jobs: readonly JobId[];
  /** The slot columns this sheet draws, in order. */
  present: readonly JobId[];
  /** Left edge of slot 0. */
  x: number;
  /** Row baseline: the hairline spans the label's cap height. */
  baseline: number;
}) {
  return (
    <g>
      {present.map((job, slot) =>
        jobs.includes(job) ? (
          <rect
            key={job}
            x={x + slot * JOB_TICKS.pitch}
            y={baseline - JOB_TICKS.height + 1}
            width={JOB_TICKS.width}
            height={JOB_TICKS.height}
            style={{ fill: tileToneVars(JOB_TONE[job]).stroke }}
          />
        ) : null
      )}
    </g>
  );
}

/** The sheet's only vocabulary: result provenance, plus the jobs a tick can
 * mean. A sheet that draws no provenance mark omits the key, so a key never
 * explains a symbol the drawing lacks. */
export function SheetKey({
  y,
  width,
  jobs = [],
  earlier = false,
}: {
  y: number;
  /** Right edge the key may use. The jobs stay on the key's line while they fit
   * there, and drop to a second line when they do not. */
  width: number;
  jobs?: readonly JobId[];
  /** True when the sheet prints a reading from an earlier model generation. */
  earlier?: boolean;
}) {
  const layout = keyLayout({ jobs, width, markSize: MARK_SIZE, earlier });
  const jobY = layout.wraps ? y + KEY_STEP : y;
  return (
    <g className={styles.key}>
      <rect
        x={0}
        y={y - 7}
        width={MARK_SIZE}
        height={MARK_SIZE}
        className={styles.squareSolid}
      />
      <text x={layout.independentTextX} y={y}>
        independent run
      </text>
      <rect
        x={layout.vendorX}
        y={y - 7}
        width={MARK_SIZE}
        height={MARK_SIZE}
        className={styles.squareOpen}
      />
      <text x={layout.vendorTextX} y={y}>
        vendor-reported
      </text>
      {layout.earlierTextX === undefined ? null : (
        <text x={layout.earlierTextX} y={y}>
          {EARLIER_KEY}
        </text>
      )}
      {layout.items.map((item) => (
        <g key={item.job}>
          <rect
            x={item.x}
            y={jobY - 7}
            width={JOB_TICKS.width}
            height={JOB_TICKS.height}
            style={{ fill: tileToneVars(JOB_TONE[item.job]).stroke }}
          />
          <text x={item.x + JOB_TICKS.width + 4} y={jobY}>
            {item.label}
          </text>
        </g>
      ))}
    </g>
  );
}

/** One title format for every band: subject, then the unit its marks read
 * against. The band's axis carries the scale. */
export function BandTitle({
  x = 0,
  y,
  children,
}: {
  x?: number;
  y: number;
  children: ReactNode;
}) {
  return (
    <text className={styles.bandTitle} x={x} y={y}>
      {children}
    </text>
  );
}

type SheetAxisProps = {
  scale: (value: number) => number;
  ticks: readonly number[];
  /** Baseline of the tick labels. */
  y: number;
  /** Grid lines run between these two lines. Omit for a band without a grid. */
  top?: number;
  bottom?: number;
  format?: (tick: number) => string;
  /** `ends` keeps the first and last label inside the band. */
  anchors?: 'center' | 'ends';
};

/** The one axis. A band always announces its scale before its rows, and every
 * tick comes from the band's domain, so an axis cannot print a scale the data
 * does not have. */
export function SheetAxis({
  scale,
  ticks,
  y,
  top,
  bottom,
  format = String,
  anchors = 'center',
}: SheetAxisProps) {
  const hasGrid = top !== undefined && bottom !== undefined;
  return (
    <g>
      {ticks.map((tick, index) => {
        const x = scale(tick);
        const anchor =
          anchors === 'center'
            ? 'middle'
            : index === 0
              ? 'start'
              : index === ticks.length - 1
                ? 'end'
                : 'middle';
        return (
          <g key={tick}>
            {hasGrid ? (
              <line
                className={styles.grid}
                x1={x}
                x2={x}
                y1={top}
                y2={bottom}
              />
            ) : null}
            <text className={styles.axis} x={x} y={y} textAnchor={anchor}>
              {format(tick)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A value at the right edge of a row. The card's name travels with the number,
 * so a reader never has to read a logo as a name. */
export function SheetValue({
  right,
  y,
  provider,
  text,
}: {
  right: number;
  y: number;
  provider: string;
  text: string;
}) {
  return (
    <g>
      <g transform={`translate(${valueLogoX(text, right)} ${y - 6})`}>
        <ProviderMark provider={provider} size={LOGO_SIZE} />
      </g>
      <text className={styles.markLabel} x={right} y={y + 3} textAnchor="end">
        {text}
      </text>
    </g>
  );
}
