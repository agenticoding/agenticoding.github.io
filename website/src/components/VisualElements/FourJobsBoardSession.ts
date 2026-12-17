/**
 * How the three actors of a coding session share one art band's width.
 *
 * The agent stands in the middle of the tile with a lane pair on each side, so the
 * layout is two spans: operator → agent and agent → device. The spans are what the
 * drawing needs and what a test can check without a DOM.
 */
import { DIAGRAM_ICON_SIZE } from './diagramScale.ts';
import { workingAgentGeometry } from './workingAgentGeometry.ts';

export type SessionDevice = 'rack' | 'phone';

/** Worker-tier actor size shared by the operator and the agent. */
export const SESSION_ACTOR_SIZE = DIAGRAM_ICON_SIZE.primary;

/** The device's own width: a rack is wide, a phone is narrow. */
export const DEVICE_WIDTH: Record<SessionDevice, number> = {
  rack: 40,
  phone: 26,
};

export const SESSION_ART = {
  /** A token is centred on its rail's end, so a rail starts half a token plus a gap
      past the actor's glyph. Without the half, the first token covers the emoji. */
  laneStart: 44,
  /** Half a token plus a gap: the last resting token must clear the next actor. */
  laneEndGap: 14,
  /** The agent's frame width. The node's frame is centred on its origin, and its
      gear satellites, not the robot, set that frame. */
  agentWidth: Math.ceil(workingAgentGeometry(SESSION_ACTOR_SIZE).visualWidth),
} as const;

/** One lane pair's span, read left to right. */
export type LaneSpan = { from: number; to: number };

export type SessionBox = {
  deviceWidth: number;
  deviceX: number;
  /** The agent frame's centre: the tile's own centre. */
  agentX: number;
  /** The operator talks to the agent. */
  left: LaneSpan;
  /** The agent edits the device. */
  right: LaneSpan;
};

/** The agent takes the tile's centre and the device its right edge; each lane is
    whatever the actor and the gaps leave. */
export function sessionLayout(
  width: number,
  device: SessionDevice
): SessionBox {
  const deviceWidth = DEVICE_WIDTH[device];
  const deviceX = width - deviceWidth;
  const agentX = width / 2;
  const half = SESSION_ART.agentWidth / 2;
  const { laneStart, laneEndGap } = SESSION_ART;
  return {
    deviceWidth,
    deviceX,
    agentX,
    left: { from: laneStart, to: agentX - half - laneEndGap },
    right: { from: agentX + half + laneEndGap, to: deviceX - laneEndGap },
  };
}
