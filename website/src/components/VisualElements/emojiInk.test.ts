import assert from 'node:assert/strict';
import test from 'node:test';
import { EMOJI, OPENMOJI_VIEWBOX_SIZE } from './emojiAssets.ts';
import { EMOJI_INK } from './emojiInkData.ts';
import { emojiInk, emojiInkFit, emojiInkPoint } from './emojiInk.ts';

const VIEWBOX = OPENMOJI_VIEWBOX_SIZE;
const assets = Object.values(EMOJI);

test('every catalog asset has a measured ink box', () => {
  for (const asset of assets) assert.ok(EMOJI_INK[asset.file], asset.file);
});

test('ink boxes have area and stay near the viewBox', () => {
  // OpenMoji art may overdraw its own viewBox by a few units (1FA99 starts at -1.29);
  // the fit contains the ink regardless, so only a gross outlier is a measurement bug.
  for (const [file, ink] of Object.entries(EMOJI_INK)) {
    assert.ok(ink.w > 0 && ink.h > 0, `${file} empty`);
    assert.ok(ink.x > -8 && ink.y > -8, `${file} starts far outside`);
    assert.ok(ink.x + ink.w < VIEWBOX + 8, `${file} overflows far right`);
    assert.ok(ink.y + ink.h < VIEWBOX + 8, `${file} overflows far bottom`);
  }
});

test('unmeasured assets fail loudly instead of drawing at a wrong size', () => {
  assert.throws(() => emojiInk({ file: 'FFFF.svg', label: 'unknown' }));
});

test('the fit contains every ink in the box and centres it', () => {
  for (const asset of assets) {
    for (const size of [16, 24, 32, 48, 104]) {
      const ink = emojiInk(asset);
      const fit = emojiInkFit(asset, size);
      const longestSide = ink.w >= ink.h ? fit.width : fit.height;
      assert.ok(
        Math.abs(longestSide - size) < 1e-9,
        `${asset.file} at ${size}: ${longestSide}`
      );
      assert.ok(fit.width <= size + 1e-9 && fit.height <= size + 1e-9);
      assert.equal(fit.width >= fit.height, ink.w >= ink.h);
      const centreX = fit.dx + (ink.x + ink.w / 2) * fit.scale;
      const centreY = fit.dy + (ink.y + ink.h / 2) * fit.scale;
      assert.ok(Math.abs(centreX - VIEWBOX / 2) < 1e-9, asset.file);
      assert.ok(Math.abs(centreY - VIEWBOX / 2) < 1e-9, asset.file);
    }
  }
});

test('shrink keeps the ink centred and scales it inside the same box', () => {
  const asset = EMOJI.agent;
  const full = emojiInkFit(asset, 24);
  const half = emojiInkFit(asset, 24, 0.5);
  assert.ok(Math.abs(half.width - full.width / 2) < 1e-9);
  assert.ok(Math.abs(half.height - full.height / 2) < 1e-9);
  const ink = emojiInk(asset);
  assert.ok(
    Math.abs(half.dx + (ink.x + ink.w / 2) * half.scale - VIEWBOX / 2) < 1e-9
  );
});

test('a native point maps to its ink position inside the box', () => {
  // The ink centre is the box centre; an ink corner is half the ink extent away.
  const asset = EMOJI.gear;
  const ink = emojiInk(asset);
  const centre = emojiInkPoint(asset, 32, {
    x: ink.x + ink.w / 2,
    y: ink.y + ink.h / 2,
  });
  assert.ok(Math.abs(centre.x - 16) < 1e-9);
  assert.ok(Math.abs(centre.y - 16) < 1e-9);
  const fit = emojiInkFit(asset, 32);
  const left = emojiInkPoint(asset, 32, { x: ink.x, y: ink.y + ink.h / 2 });
  assert.ok(Math.abs(left.x - (16 - fit.width / 2)) < 1e-9);
});
