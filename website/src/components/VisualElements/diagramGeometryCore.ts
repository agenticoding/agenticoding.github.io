import { DIAGRAM_MARKER, DIAGRAM_STROKE } from './diagramScale.ts';

export function centerIn(size: number, childSize: number) {
  return (size - childSize) / 2;
}

/** How far a train rides from the connector it rides on: half an item, the line's
 * own stroke and a gutter. Shared so that two trains on one connector (e.g. a
 * token lane and an emoji lane) can be mirrored either side of the same rail. */
export function trainLaneOffset(
  size: number,
  strokeWidth: number,
  laneOffsetPx?: number
) {
  return laneOffsetPx ?? size / 2 + strokeWidth + 4;
}

export function markerAttrs(
  refX: number = DIAGRAM_MARKER.refX,
  markerUnits?: 'strokeWidth' | 'userSpaceOnUse'
) {
  return {
    markerWidth: DIAGRAM_MARKER.size,
    markerHeight: DIAGRAM_MARKER.size,
    refX,
    refY: DIAGRAM_MARKER.refY,
    orient: 'auto' as const,
    markerUnits,
  };
}

/** Rendered arrowhead length along the path: the marker scales with the stroke
 *  (`markerUnits` defaults to `strokeWidth`), so a thinner connector needs a
 *  shorter trim to keep the tip the same distance from its target. */
export function arrowTipTrim(strokeWidth: number) {
  return DIAGRAM_MARKER.size * strokeWidth;
}

export const DIAGRAM_ARROW_TIP_TRIM = arrowTipTrim(DIAGRAM_STROKE.connector);

// Keep a terminal segment so orient="auto" always has a usable tangent.
/** Longest trim a terminal leg may give up, as a share of its own length. */
export const MAX_TERMINAL_TRIM_RATIO = 0.5;

type Point = { x: number; y: number };

function trimPoint(end: Point, from: Point, amount: number): Point {
  const dx = end.x - from.x;
  const dy = end.y - from.y;
  const length = Math.hypot(dx, dy);
  if (!length) return end;
  const trim = Math.min(amount, length * MAX_TERMINAL_TRIM_RATIO);
  return { x: end.x - (dx / length) * trim, y: end.y - (dy / length) * trim };
}

function coord(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/\.00$/, '');
}

/** Absolute commands the kit emits, and how many trailing coordinates
 *  (the leg's own endpoint) each one rewrites. */
const LEG_COORDINATES = { H: 1, V: 1, L: 2, C: 2 } as const;

type Command = keyof typeof LEG_COORDINATES;

/** A path's final leg in absolute terms: where it starts, where it ends, and where
 *  its endpoint's coordinates begin in the source string. */
type Leg = { from: Point; to: Point; cut: number; command: Command };

function numbersIn(text: string) {
  return [...text.matchAll(/-?\d*\.?\d+/g)].map((match) => Number(match[0]));
}

/** Where the last `count` coordinates of a path start. */
function lastNumberStart(d: string, count: number) {
  return [...d.matchAll(/-?\d*\.?\d+/g)].at(-count)?.index ?? 0;
}

/** The point a command ends on. Only M/L/H/V/C exist in the kit's lanes. */
function advance(command: string, args: readonly number[], from: Point): Point {
  switch (command) {
    case 'M':
    case 'L':
      return { x: args[0], y: args[1] };
    case 'H':
      return { x: args[0], y: from.y };
    case 'V':
      return { x: from.x, y: args[0] };
    case 'C':
      return { x: args.at(-2)!, y: args.at(-1)! };
    default:
      return from;
  }
}

/** Replay a path so the last leg knows the point it is drawn FROM. Reading that
 *  point out of the whole number list by position picks a coordinate from the
 *  other axis on an elbowed tail (`… H 704 V 408` reads 704 as the start y), which
 *  flips the trim into an EXTENSION: the arrowhead lands past its target. */
function finalLeg(d: string): Leg | null {
  if (/[A-Za-z]/.test(d.replace(/[MLHVC]/g, ''))) return null;
  const commands = d.match(/[MLHVC][^MLHVC]*/g) ?? [];
  const tail = commands.at(-1);
  if (!tail) return null;
  const command = tail[0] as Command;
  const coordinates = LEG_COORDINATES[command];
  if (!coordinates) return null;
  let point: Point = { x: 0, y: 0 };
  let origin = point;
  commands.forEach((step, index) => {
    if (index === commands.length - 1) origin = point;
    point = advance(step[0], numbersIn(step), point);
  });
  const args = numbersIn(tail);
  // A cubic is trimmed from its last control point: that is the tangent the curve
  // actually leaves on, and the leg it may give up is the one it draws.
  const from =
    command === 'C'
      ? { x: args.at(-4) ?? point.x, y: args.at(-3) ?? point.y }
      : origin;
  return { from, to: point, cut: lastNumberStart(d, coordinates), command };
}

function retracted(command: Command, end: Point) {
  if (command === 'H') return coord(end.x);
  if (command === 'V') return coord(end.y);
  return `${coord(end.x)} ${coord(end.y)}`;
}

/** Pull a path's endpoint back by the rendered arrowhead, so the marker's tip —
 *  not the line's end — lands on the target. */
export function trimPathEnd(
  d: string,
  amount: number = DIAGRAM_ARROW_TIP_TRIM
) {
  const leg = finalLeg(d);
  if (!leg) return d;
  const end = trimPoint(leg.to, leg.from, amount);
  return `${d.slice(0, leg.cut)}${retracted(leg.command, end)}`;
}
