/**
 * Mark vocabulary shared by the model-profile sheets. The value ruler draws
 * derived ratios, the board sheets draw scores; all must read with the same
 * marks, so the primitives live here and no sheet owns them.
 */
import clsx from 'clsx';
import AnthropicLogo from '../../../static/img/model-logos/anthropic.svg';
import DeepSeekLogo from '../../../static/img/model-logos/deepseek.svg';
import InceptionLogo from '../../../static/img/model-logos/inception.svg';
import OpenAILogo from '../../../static/img/model-logos/openai.svg';

import {
  type BenchmarkUnit,
  type EvalTag,
  type SpeedProfile,
  type SpeedTag,
} from './modelCardData';
import { scoreText, textWidth, type PlottedBoard } from './modelProfileModel';
import styles from './modelProfile.module.css';

export const MARK_SIZE = 8;
export const LABEL_SIZE = 10;

/** A logo is drawn beside every model name, so a label's footprint includes it. */
export const LOGO_SIZE = 10;
const LOGO_GAP = 4;
export const LOGO_SPAN = LOGO_SIZE + LOGO_GAP;

/** Result provenance. Fill is the only channel that carries it. */
export const PROVENANCE: Record<EvalTag, string> = {
  V: 'vendor-reported',
  I: 'independent run',
};

export const SPEED_PROVENANCE: Record<SpeedTag, string> = {
  G: 'gateway p50, maker route',
  V: 'vendor-reported',
};

/** Dagger on the one reading a gateway did not measure. */
const VENDOR_SUFFIX: Record<SpeedTag, string> = { G: '', V: '\u2020' };

/** Inline SVGs carry `fill="currentColor"`; CSS masks on SVG shapes are
 * ignored by WebKit, which painted the fallback rect as a solid square. */
const PROVIDER_LOGO: Record<string, typeof AnthropicLogo> = {
  Anthropic: AnthropicLogo,
  OpenAI: OpenAILogo,
  DeepSeek: DeepSeekLogo,
  Inception: InceptionLogo,
};

/** One label for every place a speed prints, so the dagger cannot drift. */
export function speedValue(speed: SpeedProfile) {
  const digits = speed.tokensPerSecond.toLocaleString('en-US');
  return `${digits}${VENDOR_SUFFIX[speed.tag]}`;
}

export function formattedSpeed(speed: SpeedProfile) {
  return `${speedValue(speed)} tok/s`;
}

/** Value as a position on a segment. */
export function scaled(
  scale: (value: number) => number,
  x1: number,
  x2: number
) {
  return (value: number) => x1 + scale(value) * (x2 - x1);
}

export function ProviderMark({
  provider,
  size,
}: {
  provider: string;
  size: number;
}) {
  const Logo = PROVIDER_LOGO[provider];
  if (Logo) {
    return (
      <Logo
        className={styles.logo}
        width={size}
        height={size}
        aria-hidden="true"
      />
    );
  }
  return (
    <svg
      className={styles.logo}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <text className={styles.monogram} fontSize={size * 0.62} y={size * 0.85}>
        {provider.slice(0, 2).toUpperCase()}
      </text>
    </svg>
  );
}

/** A board score. Fill carries provenance. */
export function Square({ x, y, tag }: { x: number; y: number; tag: EvalTag }) {
  const half = MARK_SIZE / 2;
  return (
    <g>
      <rect
        x={x - half}
        y={y - half}
        width={MARK_SIZE}
        height={MARK_SIZE}
        className={tag === 'I' ? styles.squareSolid : styles.squareOpen}
      />
    </g>
  );
}

/** A published rate: a span with end caps, or a bare cap for a single reading. */
export function RateGlyph({
  x,
  y,
  low,
  high,
}: {
  x: number;
  y: number;
  low: number;
  high: number;
}) {
  return (
    <g>
      <line
        className={styles.rateBar}
        x1={x + low}
        x2={x + high}
        y1={y}
        y2={y}
      />
      <line
        className={styles.rateCap}
        x1={x + low}
        x2={x + low}
        y1={y - 4}
        y2={y + 4}
      />
      <line
        className={styles.rateCap}
        x1={x + high}
        x2={x + high}
        y1={y - 4}
        y2={y + 4}
      />
    </g>
  );
}

/** One reading on a ruler: a tick and its number above it. Speed and the
 * derived ratio both draw it, so one mark shape carries "a single value on this
 * scale" wherever a reader meets it. */
export function TickMark({
  x,
  y,
  text,
}: {
  x: number;
  y: number;
  text: string;
}) {
  return (
    <g>
      <RateGlyph x={x} y={y} low={0} high={0} />
      <text className={styles.markLabel} x={x} y={y - 12} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

/** Absence is written, never drawn as a zero: the gap words fill their own rail. */
export function GapText({
  x1,
  x2,
  y,
  text,
}: {
  x1: number;
  x2: number;
  y: number;
  text: string;
}) {
  return (
    <text
      className={styles.absent}
      x={(x1 + x2) / 2}
      y={y + 3}
      textAnchor="middle"
    >
      {text}
    </text>
  );
}

/** One label for the value, so every sheet that prints a score right-anchored
 * uses the same words as the tier label on a shared board. */
export function valueLabel(
  mark: PlottedBoard['marks'][number],
  unit: BenchmarkUnit
) {
  return `${mark.mark} ${scoreText(mark.value, unit, mark.earlierGeneration !== undefined)}`;
}

/** Left edge of the logo that sits in front of a right-anchored value. The
 * reserve is one step wider than `.markLabel` so the logo never touches the
 * glyphs. */
export function valueLogoX(value: string, right: number) {
  return right - textWidth(value, 10.5) - LOGO_SPAN;
}
