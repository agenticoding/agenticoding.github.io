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

export interface EmojiRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** `rect` (fork the asset's viewBox) mapped through the canonical ink fit into px, in
    a nominal `size` box whose origin is (x, y). Every rectangle query — ink, body,
    anchor — shares this one transform, so geometry and the rendered glyph agree. */
function rectThroughFit(
  fit: EmojiInkFit,
  rect: { x: number; y: number; w: number; h: number },
  x: number,
  y: number,
  size: number
): EmojiRect {
  const unit = size / OPENMOJI_VIEWBOX_SIZE;
  return {
    left: x + (rect.x * fit.scale + fit.dx) * unit,
    top: y + (rect.y * fit.scale + fit.dy) * unit,
    width: rect.w * fit.scale * unit,
    height: rect.h * fit.scale * unit,
  };
}

/** The asset's measured ink box, in px, when drawn at (x, y, size). */
export function emojiInkBox(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): EmojiRect {
  return rectThroughFit(emojiInkFit(asset, size), emojiInk(asset), x, y, size);
}

/** Centre of the asset's ink box: the optical anchor of the glyph. */
export function emojiInkCenter(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): { x: number; y: number } {
  const box = emojiInkBox(asset, x, y, size);
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** Largest ink radius: half the box's longer side, in px. */
export function emojiInkRadius(asset: EmojiAsset, size: number): number {
  const box = emojiInkBox(asset, 0, 0, size);
  return Math.max(box.width, box.height) / 2;
}

/** The body box when the asset declares one (the agent's head without ears/antenna),
    else the ink box. Neighbours orbit the body, not the wider ink. */
export function emojiBodyBox(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): EmojiRect {
  const ink = emojiInk(asset);
  return rectThroughFit(emojiInkFit(asset, size), ink.body ?? ink, x, y, size);
}

export function emojiBodyCenter(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): { x: number; y: number } {
  const box = emojiBodyBox(asset, x, y, size);
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
