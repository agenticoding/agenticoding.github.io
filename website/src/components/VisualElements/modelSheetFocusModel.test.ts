import assert from 'node:assert/strict';
import test from 'node:test';

import {
  nearestModelAnchor,
  type ModelAnchor,
} from './modelSheetFocusModel.ts';

/**
 * The sheets pick a model by the ink nearest the pointer, not by stacked hit
 * rects. These checks pin the two cases a dense sheet must not blur: neighbours
 * closer than a target, and a tie's stacked marks.
 */
const ink = (
  id: ModelAnchor['id'],
  x1: number,
  x2: number,
  y: number
): ModelAnchor => ({ id, x1, x2, y });

test('the nearest mark wins even when two marks sit 12px apart', () => {
  const anchors = [
    ink('fable52', 818.3, 826.3, 100),
    ink('gpt63astra', 830.5, 838.5, 100),
  ];
  assert.equal(nearestModelAnchor(anchors, 821, 100), 'fable52');
  assert.equal(nearestModelAnchor(anchors, 836, 100), 'gpt63astra');
});

test('stacked ties choose by their own y, not by declaration order', () => {
  const anchors = [
    ink('fable52', 760, 768, 95.5),
    ink('gpt63astra', 760, 768, 104.5),
  ];
  assert.equal(nearestModelAnchor(anchors, 764, 93), 'fable52');
  assert.equal(nearestModelAnchor(anchors, 764, 107), 'gpt63astra');
});

test('a printed label is a whole target, not just its centre', () => {
  const label = ink('mercury3', 700, 840, 136);
  assert.equal(nearestModelAnchor([label], 705, 136), 'mercury3');
  assert.equal(nearestModelAnchor([label], 835, 136), 'mercury3');
});

test('chrome keeps the drawing static: no model lies beyond the reach', () => {
  const anchors = [ink('deepseek41', 482, 490, 100)];
  assert.equal(nearestModelAnchor(anchors, 482, 100), 'deepseek41');
  assert.equal(nearestModelAnchor(anchors, 482, 120), null);
  assert.equal(nearestModelAnchor(anchors, 520, 100), null);
});
