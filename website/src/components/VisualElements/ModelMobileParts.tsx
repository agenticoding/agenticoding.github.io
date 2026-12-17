import clsx from 'clsx';

import { JOB_LABEL, JOB_TONE, type JobId } from './benchmarkJobs.ts';
import { tileToneVars } from './diagramTileLayout.ts';
import type { EvalTag } from './modelCardData';
import { EARLIER_KEY } from './modelProfileModel';
import { ProviderMark } from './modelProfileMarks';
import styles from './modelProfileMobile.module.css';

export type MobileTick = {
  percent: number;
  label: string;
};

/** A model's maker mark in HTML flow; it keeps the shared SVG mark vocabulary. */
export function ModelLogo({
  provider,
  size = 14,
}: {
  provider: string;
  size?: number;
}) {
  return (
    <svg
      className={styles.logo}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <ProviderMark provider={provider} size={size} />
    </svg>
  );
}

/** One hairline per job, in the sheet's slot order, so a board still reads by
 * the same colour slots as the desktop key. */
export function MobileJobTicks({
  jobs,
  present,
}: {
  jobs: readonly JobId[];
  present: readonly JobId[];
}) {
  return (
    <span className={styles.jobTicks} aria-hidden="true">
      {present.map((job) => (
        <span
          key={job}
          className={styles.jobTick}
          style={{
            background: tileToneVars(JOB_TONE[job]).stroke,
            visibility: jobs.includes(job) ? 'visible' : 'hidden',
          }}
        />
      ))}
    </span>
  );
}

/** The sheet key in HTML flow: provenance, earlier-generation mark, then jobs. */
export function MobileSheetKey({
  jobs = [],
  earlier = false,
}: {
  jobs?: readonly JobId[];
  earlier?: boolean;
}) {
  return (
    <ul className={styles.key}>
      <li className={styles.keyItem}>
        <span className={clsx(styles.square, styles.solid)} />
        independent run
      </li>
      <li className={styles.keyItem}>
        <span className={clsx(styles.square, styles.open)} />
        vendor-reported
      </li>
      {earlier ? <li className={styles.keyItem}>{EARLIER_KEY}</li> : null}
      {jobs.map((job) => (
        <li key={job} className={styles.keyItem}>
          <span
            className={styles.jobTick}
            style={{ background: tileToneVars(JOB_TONE[job]).stroke }}
          />
          {JOB_LABEL[job]}
        </li>
      ))}
    </ul>
  );
}

/** A band's scale labels. Ticks arrive in drawn order, so a reversed board
 * prints its descending range left to right. */
export function MobileAxis({ ticks }: { ticks: readonly MobileTick[] }) {
  return (
    <div className={styles.axis} aria-hidden="true">
      {ticks.map((tick) => (
        <span key={`${tick.label}-${tick.percent}`}>{tick.label}</span>
      ))}
    </div>
  );
}

/** One row track: a marker or a scenario span sits on the board's own ruler. */
export function MobileTrack({
  ticks,
  markerPercent,
  range,
  tag,
}: {
  ticks: readonly MobileTick[];
  markerPercent?: number;
  range?: readonly [number, number];
  tag?: EvalTag;
}) {
  return (
    <div className={styles.trackWrap} data-track="">
      <span className={styles.trackLine} />
      {ticks.map((tick) => (
        <span
          key={`${tick.label}-${tick.percent}`}
          className={styles.gridTick}
          style={{
            left: `${tick.percent}%`,
            transform:
              tick.percent === 0
                ? undefined
                : tick.percent === 100
                  ? 'translateX(-100%)'
                  : 'translateX(-50%)',
          }}
        />
      ))}
      {range ? (
        <span
          data-range=""
          className={styles.rangeSpan}
          style={{
            left: `${range[0]}%`,
            width: `${Math.max(range[1] - range[0], 0)}%`,
          }}
        />
      ) : markerPercent === undefined ? null : (
        <span
          data-marker=""
          className={clsx(
            styles.marker,
            tag === 'I' ? styles.solid : styles.open
          )}
          style={{ left: `${markerPercent}%` }}
        />
      )}
    </div>
  );
}
