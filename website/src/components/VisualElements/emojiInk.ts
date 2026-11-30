/** Optical sizing for OpenMoji art.
 *
 * An asset's ink does not fill its 72-unit viewBox, and the empty margin differs per
 * asset: ink spans 40–73 units across the catalog. Drawing the VIEWBOX at the token
 * size therefore makes two emojis in equal boxes read as different sizes (a monitor
 * fills the box, a robot occupies two thirds of it). Every consumer positions and
 * sizes the INK instead — contained in the nominal box and centred — so one token
 * yields one optical size and the nominal box is also the glyph's outer bound.
 */
import { OPENMOJI_VIEWBOX_SIZE, type EmojiAsset } from './emojiAssets.ts';
import { EMOJI_INK, type EmojiInk } from './emojiInkData.ts';

export type { EmojiInk };

/** Ink box of an asset, in the asset's own viewBox units. Throws instead of drawing
    an unmeasured asset: a silent fallback would reintroduce the size drift. */
export function emojiInk(asset: EmojiAsset): EmojiInk {
  const ink = EMOJI_INK[asset.file];
  if (!ink) {
    throw new Error(
      `No ink box for ${asset.file}. Run: npm run measure:emoji-ink`
    );
  }
  return ink;
}

export interface EmojiInkFit {
  /** `translate(dx dy) scale(scale)` in the asset's viewBox space: centres the ink in
      the box and stretches its longer side to the box. */
  scale: number;
  dx: number;
  dy: number;
  /** Ink size in px inside a nominal box of `size`. */
  width: number;
  height: number;
}

/** Contains the ink in a `size` box. `shrink` keeps the ink centred and scales it
    down, so a caller can lighten a glyph without moving its reserved column. */
export function emojiInkFit(
  asset: EmojiAsset,
  size: number,
  shrink = 1
): EmojiInkFit {
  const ink = emojiInk(asset);
  const span = Math.max(ink.w, ink.h);
  const scale = (OPENMOJI_VIEWBOX_SIZE / span) * shrink;
  const centre = OPENMOJI_VIEWBOX_SIZE / 2;
  return {
    scale,
    dx: centre - (ink.x + ink.w / 2) * scale,
    dy: centre - (ink.y + ink.h / 2) * scale,
    width: (ink.w / span) * size * shrink,
    height: (ink.h / span) * size * shrink,
  };
}

/** The fit as an SVG `transform`, rounded so built markup stays stable. */
export function emojiInkTransform({ scale, dx, dy }: EmojiInkFit): string {
  return `translate(${round(dx)} ${round(dy)}) scale(${round(scale)})`;
}

/** A point authored in the asset's viewBox, in px from the nominal box origin — the
    mapping a caller needs when it anchors to a feature inside the art (a fingertip,
    a gear axis) rather than to the box. */
export function emojiInkPoint(
  asset: EmojiAsset,
  size: number,
  point: { x: number; y: number }
): { x: number; y: number } {
  const fit = emojiInkFit(asset, size);
  const unit = size / OPENMOJI_VIEWBOX_SIZE;
  return {
    x: (point.x * fit.scale + fit.dx) * unit,
    y: (point.y * fit.scale + fit.dy) * unit,
  };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
