import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {
  OPENMOJI_VIEWBOX_SIZE,
  type EmojiAsset,
  emojiSrc,
} from './emojiAssets';
import { emojiInkFit, emojiInkTransform } from './emojiInk';

interface Props {
  asset: EmojiAsset;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** An emoji in HTML flow (prose, cards, buttons). Renders the same ink-contained glyph
    as `EmojiImage`, so an inline emoji and a diagram emoji read as one size. */
export default function InlineEmojiImage({
  asset,
  size = 32,
  className,
  style,
}: Props) {
  const base = useBaseUrl('/img/emoji');
  const fit = emojiInkFit(asset, size);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${OPENMOJI_VIEWBOX_SIZE} ${OPENMOJI_VIEWBOX_SIZE}`}
      aria-hidden="true"
      className={className}
      style={{
        display: 'inline-block',
        verticalAlign: '-0.2em',
        ...style,
      }}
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
