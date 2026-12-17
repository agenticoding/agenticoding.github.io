import assert from 'node:assert/strict';
import test from 'node:test';

import { DIAGRAM_ICON_SIZE } from './diagramScale.ts';
import { JOB_TILE } from './FourJobsBoardCopy.ts';
import {
  DEVICE_WIDTH,
  SESSION_ACTOR_SIZE,
  SESSION_ART,
  sessionLayout,
  type SessionDevice,
} from './FourJobsBoardSession.ts';

/**
 * The two coding tiles put three actors and two lane pairs in one band. The agent
 * takes the tile's centre and the device its right edge, so each lane is what is
 * left — and the lanes carry the figure's payload. These checks hold every tile
 * width and device to the budget; the browser contract holds the drawing to the band.
 */
const DEVICES = Object.keys(DEVICE_WIDTH) as SessionDevice[];
const ART_WIDTHS = [JOB_TILE.mobileWidth, JOB_TILE.desktopWidth].map(
  (width) => width - JOB_TILE.padding * 2
);
/** Below this the token train fuses: three units at a third of the lane each. */
const MIN_LANE = 64;
const AGENT_HALF = SESSION_ART.agentWidth / 2;

test('both actors use a sanctioned icon tier and clear the first lane', () => {
  assert.ok(Object.values(DIAGRAM_ICON_SIZE).includes(SESSION_ACTOR_SIZE));
  assert.ok(SESSION_ART.laneStart >= SESSION_ACTOR_SIZE);
});

test('the agent takes the tile centre, between the operator and the device', () => {
  for (const width of ART_WIDTHS) {
    for (const device of DEVICES) {
      const box = sessionLayout(width, device);
      assert.equal(
        box.agentX,
        width / 2,
        `${device} at ${width}px: the agent left the centre`
      );
      assert.ok(
        box.agentX - AGENT_HALF > SESSION_ART.laneStart,
        `${device} at ${width}px: the agent touches the operator's column`
      );
      assert.ok(
        box.agentX + AGENT_HALF < box.deviceX,
        `${device} at ${width}px: the agent touches the device`
      );
    }
  }
});

test('each side of the agent keeps a lane long enough for the traffic', () => {
  for (const width of ART_WIDTHS) {
    for (const device of DEVICES) {
      const { left, right } = sessionLayout(width, device);
      for (const lane of [left, right]) {
        const length = lane.to - lane.from;
        assert.ok(
          length >= MIN_LANE,
          `${device} at ${width}px: a lane shrinks to ${length}px`
        );
      }
    }
  }
});

test('the lanes span the whole gap: past the operator to the device', () => {
  for (const width of ART_WIDTHS) {
    for (const device of DEVICES) {
      const box = sessionLayout(width, device);
      assert.equal(box.left.from, SESSION_ART.laneStart, 'left lane start');
      assert.equal(
        box.right.to,
        box.deviceX - SESSION_ART.laneEndGap,
        'right lane end'
      );
      assert.equal(
        box.deviceX + box.deviceWidth,
        width,
        `${device}: the device must stay flush with the art's right edge`
      );
    }
  }
});

test('the three actors and both lanes fit the narrowest tile', () => {
  const narrowest = Math.min(...ART_WIDTHS);
  const needed = [
    SESSION_ART.laneStart,
    MIN_LANE,
    SESSION_ART.agentWidth,
    MIN_LANE,
    Math.max(...Object.values(DEVICE_WIDTH)),
    SESSION_ART.laneEndGap * 2,
  ].reduce((sum, part) => sum + part, 0);
  assert.ok(needed <= narrowest, `needs ${needed}px of ${narrowest}px`);
});
