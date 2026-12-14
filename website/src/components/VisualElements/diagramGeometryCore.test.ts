import assert from 'node:assert/strict';
import test from 'node:test';
import {
  arrowTipTrim,
  markerAttrs,
  trimPathEnd,
} from './diagramGeometryCore.ts';
import { DIAGRAM_MARKER } from './diagramScale.ts';

// A head and its trim must be the same length in the SAME units. The trim cuts a path
// in user units; a marker sized by stroke width grows whenever the canvas renders below
// 1:1, so the tip lands past the box it points at.
test('the arrowhead is as long as its trim, in user units, at any weight', () => {
  for (const strokeWidth of [1, 1.5, 2]) {
    const attrs = markerAttrs(0, strokeWidth);
    assert.equal(attrs.markerUnits, 'userSpaceOnUse');
    assert.equal(attrs.markerWidth, arrowTipTrim(strokeWidth));
    assert.equal(attrs.markerHeight, arrowTipTrim(strokeWidth));
    assert.equal(
      attrs.viewBox,
      `0 0 ${DIAGRAM_MARKER.size} ${DIAGRAM_MARKER.size}`
    );
  }
});

test('trimPathEnd preserves terminal tangents on straight paths', () => {
  assert.equal(trimPathEnd('M 176 192 H 208'), 'M 176 192 H 196');
  assert.equal(trimPathEnd('M 180 140 V 164'), 'M 180 140 V 152');
  assert.equal(trimPathEnd('M 180 480 V 500'), 'M 180 480 V 490');
});

test('trimPathEnd does not collapse a cubic endpoint onto its control point', () => {
  assert.equal(
    trimPathEnd('M 180 140 C 180 146, 180 150, 180 156'),
    'M 180 140 C 180 146, 180 150, 180 153'
  );
});

// An elbowed tail starts on the elbow, not on whatever coordinate sits in that
// slot of the number list: with 704 > 408 the old trim EXTENDED the line by 12 and
// the arrowhead landed inside the region it pointed at.
test('trimPathEnd retracts an elbowed tail toward its own start', () => {
  assert.equal(
    trimPathEnd('M 432 344 V 376 H 704 V 408'),
    'M 432 344 V 376 H 704 V 396'
  );
  assert.equal(
    trimPathEnd('M 160 88 V 128 H 352 V 152'),
    'M 160 88 V 128 H 352 V 140'
  );
  assert.equal(trimPathEnd('M 432 376 H 160'), 'M 432 376 H 172');
  assert.equal(trimPathEnd('M 432 344 V 376 H 704'), 'M 432 344 V 376 H 692');
});
