import type { ModelId } from './modelCardData';

/**
 * One model's ink in one row. `x1..x2` is the whole span a pointer may aim at:
 * an 8px square, a range bar, or a printed label. The hover test reads these
 * spans, so a label needs no invisible rect of its own.
 */
export type ModelAnchor = {
  id: ModelId;
  x1: number;
  x2: number;
  y: number;
};

/** How far from its ink a pointer still selects a model. An 8px square with a
 * 14px reach is a ~36px target. Nearest-anchor wins, so two marks 12px apart
 * stay distinct and a tie's stacked marks choose by their own y. */
export const MODEL_REACH = 14;

function intervalDistance({ x1, x2 }: ModelAnchor, x: number) {
  if (x < x1) return x1 - x;
  if (x > x2) return x - x2;
  return 0;
}

/** The model whose ink is nearest the pointer, or null when the pointer rests on
 * chrome (a bare track, the axis, an empty rail). */
export function nearestModelAnchor(
  anchors: readonly ModelAnchor[],
  x: number,
  y: number
): ModelId | null {
  let nearest: ModelId | null = null;
  let nearestDistance = Infinity;
  for (const anchor of anchors) {
    const distance = Math.hypot(intervalDistance(anchor, x), y - anchor.y);
    if (distance <= MODEL_REACH && distance < nearestDistance) {
      nearest = anchor.id;
      nearestDistance = distance;
    }
  }
  return nearest;
}
