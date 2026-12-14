import clsx from 'clsx';
import {
  useCallback,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

import type { ModelId } from './modelCardData';
import { nearestModelAnchor, type ModelAnchor } from './modelSheetFocusModel';
import styles from './modelProfile.module.css';

export type { ModelAnchor } from './modelSheetFocusModel';

export type ModelFocus = {
  /** The model under the pointer, or null while the pointer rests on chrome. */
  hovered: ModelId | null;
  select: (id: ModelId | null) => void;
};

/** Focus is per sheet: a figure answers about its own models, never about a
 * neighbouring figure. Null is the static state. */
export function useModelFocus(): ModelFocus {
  const [hovered, setHovered] = useState<ModelId | null>(null);
  const select = useCallback((id: ModelId | null) => {
    setHovered((current) => (current === id ? current : id));
  }, []);
  return { hovered, select };
}

/** A model's ink in one row: its mark, leader, logo and printed label. Chrome
 * (axis, grid, track, board name, caption) sits outside this group, so the
 * drawing never dims; only models step back. */
export function ModelInk({
  id,
  focus,
  children,
}: {
  id: ModelId;
  focus: ModelFocus;
  children: ReactNode;
}) {
  return (
    <g
      className={clsx(
        styles.model,
        focus.hovered !== null && focus.hovered !== id && styles.modelDimmed
      )}
      data-model={id}
    >
      {children}
    </g>
  );
}

/** Pointer position in the sheet's own coordinates, so the hit test compares
 * against the geometry the marks were placed with at any rendered width. */
function pointerPoint(event: ReactPointerEvent<SVGRectElement>) {
  const svg = event.currentTarget.ownerSVGElement;
  const matrix = svg?.getScreenCTM();
  if (!svg || !matrix) return null;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
    matrix.inverse()
  );
  return { x: point.x, y: point.y };
}

/** One transparent band per row, drawn above the row's ink. Geometry picks the
 * model, so padded targets never overlap and a neighbour cannot steal a hover.
 * Touch has no hover state: a tap leaves the static drawing. */
export function ModelHoverBand({
  x,
  y,
  width,
  height,
  anchors,
  focus,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  anchors: readonly ModelAnchor[];
  focus: ModelFocus;
}) {
  return (
    <rect
      className={styles.hoverBand}
      data-hover-band=""
      x={x}
      y={y}
      width={width}
      height={height}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') {
          focus.select(null);
          return;
        }
        const point = pointerPoint(event);
        focus.select(
          point === null ? null : nearestModelAnchor(anchors, point.x, point.y)
        );
      }}
      onPointerLeave={() => focus.select(null)}
    />
  );
}
