import { DIAGRAM_HALF, SPACE } from './diagramScale.ts';
import { EMOJI } from './emojiAssets.ts';
import {
  emojiBodyBox,
  emojiBodyCenter,
  emojiInkBox,
  emojiInkRadius,
} from './emojiInk.ts';

/** A nominal emoji box: (x, y) is its top-left, `size` its length. */
export type WorkingAgentPart = { x: number; y: number; size: number };

export type WorkingAgentSlot = 'primary' | 'secondary' | 'tertiary';

export type WorkingAgentSatellite = WorkingAgentPart & {
  /** Names the orbit slot: callers map it to the gear's spin styling. */
  slot: WorkingAgentSlot;
  /** Full turns per animation cycle, signed for direction. */
  activeTurns: number;
};

export type WorkingAgentGeometry = {
  robot: WorkingAgentPart;
  satellites: readonly WorkingAgentSatellite[];
  /** Symmetric ink envelope about the robot's ink centre. */
  visualWidth: number;
  visualHeight: number;
};

/** Satellites orbit the robot instead of sitting at fixed offsets, so one spec
    holds at every robot size: the angle names the position, the ratio the size. */
const SATELLITE_SPECS = [
  { angleDeg: -55, sizeRatio: 1 / 2, slot: 'primary', activeTurns: 2.1 },
  { angleDeg: 32, sizeRatio: 1 / 3, slot: 'secondary', activeTurns: -2.6 },
  { angleDeg: -150, sizeRatio: 1 / 3, slot: 'tertiary', activeTurns: 3.2 },
] as const;

/** Share of the robot's size left as air between the gear teeth and the body. Sub-pixel
    at tile scales, so the gears read as mounted without cutting into the head. */
const GEAR_GAP = 0.02;
/** Below this the glyph stops reading as a gear. */
const MIN_GEAR_SIZE = SPACE['1'];

/** Lays out the working agent so its robot body is centred on the origin and every
    gear stands just clear of that body. Sizes derive from `agentSize` alone. */
export function workingAgentGeometry(agentSize: number): WorkingAgentGeometry {
  const robot = centredRobot(agentSize);
  const satellites = SATELLITE_SPECS.map((spec) =>
    satellite(robot, agentSize, spec)
  );
  const frame = inkFrame(robot, satellites);
  return { robot, satellites, ...frame };
}

function centredRobot(size: number): WorkingAgentPart {
  const bodyCentre = emojiBodyCenter(EMOJI.agent, 0, 0, size);
  return { x: -bodyCentre.x, y: -bodyCentre.y, size };
}

function satellite(
  robot: WorkingAgentPart,
  agentSize: number,
  spec: (typeof SATELLITE_SPECS)[number]
): WorkingAgentSatellite {
  const size = gearSize(agentSize * spec.sizeRatio);
  const angle = (spec.angleDeg * Math.PI) / 180;
  const centre = orbitPoint(robot, size, angle);
  return {
    x: centre.x - size / 2,
    y: centre.y - size / 2,
    size,
    slot: spec.slot,
    activeTurns: spec.activeTurns,
  };
}

/** Orbit radius = the robot body's radius at this angle plus the gear's ink radius
    plus the gap. The body is a box, not a circle, so a single radius would leave some
    gears floating and jam others into the head. */
function orbitPoint(robot: WorkingAgentPart, gearSize: number, angle: number) {
  const body = emojiBodyBox(EMOJI.agent, 0, 0, robot.size);
  const reach =
    boxRadius({ x: body.width / 2, y: body.height / 2 }, angle) +
    emojiInkRadius(EMOJI.gear, gearSize) +
    robot.size * GEAR_GAP;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
}

/** Distance from the box centre to its outline along `angle` — the silhouette a
    neighbour must clear, unlike an inscribed ellipse that cuts inside the body. */
function boxRadius(radii: { x: number; y: number }, angle: number): number {
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const alongX = cos > 1e-6 ? radii.x / cos : Infinity;
  const alongY = sin > 1e-6 ? radii.y / sin : Infinity;
  return Math.min(alongX, alongY);
}

/** Snapped to the half-step grid the diagram system allows, then floored: a gear
    smaller than this paints fewer pixels than its teeth need. */
function gearSize(size: number): number {
  const snapped = Math.round(size / DIAGRAM_HALF) * DIAGRAM_HALF;
  return Math.max(MIN_GEAR_SIZE, snapped);
}

/** Doubles the largest ink extent on each axis, so centring the frame also centres
    the robot body — the node's origin stays the robot, whatever the gears do. */
function inkFrame(
  robot: WorkingAgentPart,
  satellites: readonly WorkingAgentSatellite[]
) {
  const inks = [
    emojiInkBox(EMOJI.agent, robot.x, robot.y, robot.size),
    ...satellites.map((satellite) =>
      emojiInkBox(EMOJI.gear, satellite.x, satellite.y, satellite.size)
    ),
  ];
  const halfWidth = Math.max(
    ...inks.map((ink) => Math.max(ink.left + ink.width, -ink.left))
  );
  const halfHeight = Math.max(
    ...inks.map((ink) => Math.max(ink.top + ink.height, -ink.top))
  );
  return { visualWidth: halfWidth * 2, visualHeight: halfHeight * 2 };
}
