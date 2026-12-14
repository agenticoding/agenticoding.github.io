import React from 'react';

import { AgentNode, type AgentNodeProps } from './ActorNodes';
import { DIAGRAM_ICON_SIZE } from './diagramScale';
import { GearNode, type GearSpin } from './GearNode';
import {
  workingAgentGeometry,
  type WorkingAgentSatellite,
  type WorkingAgentSlot,
} from './workingAgentGeometry';
import styles from './WorkingAgentNode.module.css';

export type WorkingAgentActivation = {
  activeMs: number;
  cycleMs: number;
  delayMs: number;
  turnScale?: number;
};

export type WorkingAgentNodeProps = AgentNodeProps & {
  activation?: WorkingAgentActivation;
};

const DEFAULT_AGENT_SIZE = DIAGRAM_ICON_SIZE.actor;

/** One class per orbit slot: it carries the gear's phase and direction. */
const SATELLITE_CLASSES: Record<WorkingAgentSlot, string> = {
  primary: styles.satellitePrimary,
  secondary: styles.satelliteSecondary,
  tertiary: styles.satelliteTertiary,
};

/** The gear satellites, not the robot, set both extents, so this value grows with
    the robot: callers that must fit a tall slot read it to place the node. */
export function workingAgentVisualHeight(agentSize: number) {
  return workingAgentGeometry(agentSize).visualHeight;
}

/** The robot, plus gears orbiting its ink outline. `x`/`y` is the robot's ink centre,
    which is also the frame's centre — see `workingAgentGeometry`. */
export function WorkingAgentNode({
  x,
  y,
  size = DEFAULT_AGENT_SIZE,
  activation,
}: WorkingAgentNodeProps) {
  const { robot, satellites } = workingAgentGeometry(size);

  return (
    <g>
      <AgentNode x={x + robot.x} y={y + robot.y} size={size} />
      {satellites.map((satellite) => (
        <GearNode
          key={satellite.slot}
          x={x + satellite.x}
          y={y + satellite.y}
          size={satellite.size}
          className={gearClassName(satellite, activation)}
          spin={gearSpin(satellite, activation)}
        />
      ))}
    </g>
  );
}

function gearClassName(
  satellite: WorkingAgentSatellite,
  activation?: WorkingAgentActivation
): string {
  const modeClassName = activation
    ? styles.satelliteWindowed
    : styles.satellite;
  return `${modeClassName} ${SATELLITE_CLASSES[satellite.slot]}`;
}

function gearSpin(
  satellite: WorkingAgentSatellite,
  activation?: WorkingAgentActivation
): GearSpin | undefined {
  if (!activation) {
    return undefined;
  }

  const { turnScale = 1, ...spin } = activation;
  return { ...spin, turns: satellite.activeTurns * turnScale };
}
