import React from 'react';
import { markerAttrs } from './diagramGeometryCore';
import { DIAGRAM_MARKER } from './diagramScale';

export * from './diagramGeometryCore';

export function ArrowMarker({
  id,
  fill,
  refX,
  strokeWidth,
}: {
  id: string;
  fill: string;
  refX?: number;
  /** The weight of the stroke this head ends; it sizes the head in user units. */
  strokeWidth?: number;
}) {
  return (
    <marker id={id} {...markerAttrs(refX, strokeWidth)}>
      <polygon points={DIAGRAM_MARKER.points} fill={fill} />
    </marker>
  );
}
