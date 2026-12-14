import assert from 'node:assert/strict';
import test from 'node:test';

import { EMOJI, type EmojiAsset } from './emojiAssets.ts';
import { emojiBodyBox, emojiInkBox, type EmojiRect } from './emojiInk.ts';
import {
  workingAgentGeometry,
  type WorkingAgentPart,
} from './workingAgentGeometry.ts';

// The three sizes the book actually renders: compact tiles, standard tiles, and the
// agent slot inside the four-jobs board.
const ICON_SIZES = [24, 32, 48] as const;

function inkOf(asset: EmojiAsset, part: WorkingAgentPart): EmojiRect {
  return emojiInkBox(asset, part.x, part.y, part.size);
}

function centreOf(box: EmojiRect) {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function overlaps(a: EmojiRect, b: EmojiRect) {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  );
}

/** Distance from a box's centre to its outline along `angle`. */
function outlineReach(box: EmojiRect, angle: number) {
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  return Math.min(
    cos > 1e-6 ? box.width / 2 / cos : Infinity,
    sin > 1e-6 ? box.height / 2 / sin : Infinity
  );
}

test('every gear clears the robot outline without detaching', () => {
  for (const size of ICON_SIZES) {
    const { robot, satellites } = workingAgentGeometry(size);
    const body = emojiBodyBox(EMOJI.agent, robot.x, robot.y, robot.size);
    const bodyCentre = centreOf(body);

    for (const satellite of satellites) {
      const gearInk = inkOf(EMOJI.gear, satellite);
      const gearCentre = centreOf(gearInk);
      const dx = gearCentre.x - bodyCentre.x;
      const dy = gearCentre.y - bodyCentre.y;
      const distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const gearRadius = Math.min(gearInk.width, gearInk.height) / 2;
      const gap = distance - outlineReach(body, angle) - gearRadius;

      assert.ok(
        gap > 0,
        `${size}px: the ${satellite.slot} gear sinks ${(-gap).toFixed(2)}px into the robot`
      );
      assert.ok(
        gap <= 1.6,
        `${size}px: the ${satellite.slot} gear floats ${gap.toFixed(2)}px off the robot`
      );
    }
  }
});

test('the robot body is the node centre at every icon size', () => {
  for (const size of ICON_SIZES) {
    const { robot } = workingAgentGeometry(size);
    const centre = centreOf(
      emojiBodyBox(EMOJI.agent, robot.x, robot.y, robot.size)
    );
    assert.ok(
      Math.hypot(centre.x, centre.y) < 0.01,
      `${size}px: the robot sits at (${centre.x}, ${centre.y})`
    );
  }
});

test('the frame is the symmetric ink envelope, so centring it centres the robot', () => {
  for (const size of ICON_SIZES) {
    const { robot, satellites, visualWidth, visualHeight } =
      workingAgentGeometry(size);
    const inks = [
      inkOf(EMOJI.agent, robot),
      ...satellites.map((satellite) => inkOf(EMOJI.gear, satellite)),
    ];
    const halfWidth = visualWidth / 2;
    const halfHeight = visualHeight / 2;
    const right = Math.max(...inks.map((ink) => ink.left + ink.width));
    const left = Math.min(...inks.map((ink) => ink.left));
    const bottom = Math.max(...inks.map((ink) => ink.top + ink.height));
    const top = Math.min(...inks.map((ink) => ink.top));

    assert.equal(Math.max(right, -left), halfWidth);
    assert.equal(Math.max(bottom, -top), halfHeight);
    for (const ink of inks) {
      assert.ok(ink.left >= -halfWidth && ink.left + ink.width <= halfWidth);
      assert.ok(ink.top >= -halfHeight && ink.top + ink.height <= halfHeight);
    }
  }
});

test('the node halves with the robot, so one spec serves every size', () => {
  const small = workingAgentGeometry(24);
  const large = workingAgentGeometry(48);

  assert.ok(Math.abs(small.visualWidth * 2 - large.visualWidth) < 0.01);
  assert.ok(Math.abs(small.visualHeight * 2 - large.visualHeight) < 0.01);
  assert.ok(Math.abs(small.robot.x * 2 - large.robot.x) < 0.01);
  assert.ok(Math.abs(small.robot.y * 2 - large.robot.y) < 0.01);
  small.satellites.forEach((satellite, index) => {
    const doubled = large.satellites[index];
    assert.equal(doubled.slot, satellite.slot);
    assert.equal(satellite.size * 2, doubled.size);
    assert.ok(Math.abs(satellite.x * 2 - doubled.x) < 0.01);
    assert.ok(Math.abs(satellite.y * 2 - doubled.y) < 0.01);
  });
});

test('gears stay subordinate to the robot and keep clear of each other', () => {
  for (const size of ICON_SIZES) {
    const { robot, satellites } = workingAgentGeometry(size);
    assert.deepEqual(
      satellites.map((satellite) => satellite.slot),
      ['primary', 'secondary', 'tertiary']
    );

    const gears = satellites.map((satellite) => inkOf(EMOJI.gear, satellite));
    for (const satellite of satellites) {
      assert.ok(
        satellite.size < robot.size,
        `${size}px: the ${satellite.slot} gear outgrows the robot`
      );
      assert.equal(satellite.size % 4, 0);
      assert.ok(satellite.size >= 8, `${size}px: gear too small to read`);
    }
    for (let i = 0; i < gears.length; i += 1) {
      for (let j = i + 1; j < gears.length; j += 1) {
        assert.ok(!overlaps(gears[i], gears[j]), `${size}px: gears collide`);
      }
    }
  }
});
