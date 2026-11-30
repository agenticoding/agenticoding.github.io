import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {
  EMOJI,
  OPENMOJI_VIEWBOX_SIZE,
  type EmojiAsset,
  emojiSrc,
} from './emojiAssets';
import { emojiInkFit, emojiInkTransform } from './emojiInk';

export interface OperatorNodeProps {
  x: number;
  y: number;
  size?: number;
}
export interface AgentNodeProps {
  x: number;
  y: number;
  size?: number;
}
// ── OperatorNode ─────────────────────────────────────────────────────────────
export function OperatorNode({ x, y, size = 40 }: OperatorNodeProps) {
  return <EmojiImage asset={EMOJI.operator} x={x} y={y} size={size} />;
}

// ── EmojiImage ────────────────────────────────────────────────────────────────
// <image> isolates external SVG internals from the parent diagram document.
export interface EmojiImageProps {
  asset: EmojiAsset;
  x: number;
  y: number;
  size?: number;
  /** Lightens the ink inside the nominal `size` box without moving the box, so a
      caller can match weight to its neighbours while the reserved icon column (and
      therefore the text column) stays put. 1 = ink fills the box. */
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function EmojiImage({
  asset,
  x,
  y,
  size = 40,
  scale = 1,
  className,
  style,
}: EmojiImageProps) {
  const base = useBaseUrl('/img/emoji');
  // The box is the nominal size; the ink inside it is contained and centred (see
  // `emojiInk`), so equal boxes always read as equal glyphs.
  const fit = emojiInkFit(asset, size, scale);
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={`0 0 ${OPENMOJI_VIEWBOX_SIZE} ${OPENMOJI_VIEWBOX_SIZE}`}
      aria-label={asset.label}
      className={className}
      style={style}
    >
      <g transform={emojiInkTransform(fit)}>
        <image
          href={emojiSrc(base, asset)}
          width={OPENMOJI_VIEWBOX_SIZE}
          height={OPENMOJI_VIEWBOX_SIZE}
        />
      </g>
    </svg>
  );
}

// ── AgentNode ─────────────────────────────────────────────────────────────────
export function AgentNode({ x, y, size = 40 }: AgentNodeProps) {
  return <EmojiImage asset={EMOJI.agent} x={x} y={y} size={size} />;
}

// ── AuthorWaveNode ────────────────────────────────────────────────────────────
// 🙋🏻‍♂️ The author greeting the reader, on the about page. A hero-sized OpenMoji
// actor; animations act on the class the caller passes.
const AUTHOR_SIZE = 104;

export function AuthorWaveNode({ className }: { className?: string }) {
  return (
    <EmojiImage
      asset={EMOJI.wavingAuthor}
      x={0}
      y={0}
      size={AUTHOR_SIZE}
      style={{ display: 'block' }}
      className={className}
    />
  );
}
