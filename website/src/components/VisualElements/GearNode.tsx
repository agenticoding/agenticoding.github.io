import React from 'react';

import { EmojiImage } from './ActorNodes';
import { EMOJI, emojiInkCenter } from './emojiAssets';

export type GearSpin = {
  activeMs: number;
  cycleMs: number;
  delayMs: number;
  turns: number;
};

export type GearNodeProps = {
  /** Nominal box top-left; the glyph's ink is inset from it. */
  x: number;
  y: number;
  size: number;
  className?: string;
  spin?: GearSpin;
  style?: React.CSSProperties;
};

const GEAR_ASSET = EMOJI.gear;

export function GearNode({
  x,
  y,
  size,
  className,
  spin,
  style,
}: GearNodeProps) {
  const pivot = gearPivot(x, y, size);

  if (spin) {
    return (
      <g className={className} style={style}>
        <g transform={`translate(${pivot.x} ${pivot.y})`}>
          <g>
            <EmojiImage
              asset={GEAR_ASSET}
              x={x - pivot.x}
              y={y - pivot.y}
              size={size}
            />
            <animateTransform
              attributeName="transform"
              begin={`${spin.delayMs}ms`}
              calcMode="linear"
              dur={`${spin.cycleMs}ms`}
              keyTimes={`0;${activeSpinKeyTime(spin)};1`}
              repeatCount="indefinite"
              type="rotate"
              values={`0; ${spin.turns * 360}; ${spin.turns * 360}`}
            />
          </g>
        </g>
      </g>
    );
  }

  return (
    <g
      className={className}
      style={
        {
          ...style,
          transformBox: 'view-box',
          transformOrigin: `${pivot.x}px ${pivot.y}px`,
        } as React.CSSProperties
      }
    >
      <EmojiImage asset={GEAR_ASSET} x={x} y={y} size={size} />
    </g>
  );
}

function gearPivot(x: number, y: number, size: number) {
  return emojiInkCenter(GEAR_ASSET, x, y, size);
}

function activeSpinKeyTime({ activeMs, cycleMs }: GearSpin): string {
  return `${Math.min(1, activeMs / cycleMs).toFixed(4)}`;
}
