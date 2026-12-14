import assert from 'node:assert/strict';
import test from 'node:test';

import { JOB_ORDER } from './benchmarkJobs.ts';
import { JOB_COPY, JOB_TILE, TILE_TEXT_BUDGET } from './FourJobsBoardCopy.ts';
import { textWidth } from './modelProfileModel.ts';

/**
 * The jobs board draws each title as ONE line and each requirement as ONE line, so
 * copy that outgrows its tile is clipped instead of wrapped. These checks hold the
 * copy to the tile's own budget; the browser contract holds the rendered board to
 * the same rule.
 */
test('the board slots every job once, in tile order', () => {
  assert.deepEqual(
    JOB_COPY.map((job) => job.id),
    [...JOB_ORDER]
  );
});

test('every job names exactly three requirements and no row is empty', () => {
  for (const job of JOB_COPY) {
    assert.equal(job.needs.length, 3, `${job.id}: three rows`);
    for (const need of job.needs) {
      assert.ok(
        need.trim().length > 0,
        `${job.id}: an empty row states nothing`
      );
    }
  }
});

test('a title and a requirement each fit one line of their tile', () => {
  for (const job of JOB_COPY) {
    assert.ok(
      textWidth(job.title, JOB_TILE.titleSize) <= TILE_TEXT_BUDGET.title,
      `${job.id}: "${job.title}" outgrows the title line`
    );
    for (const need of job.needs) {
      assert.ok(
        textWidth(need, JOB_TILE.needSize) <= TILE_TEXT_BUDGET.need,
        `${job.id}: "${need}" outgrows its requirement line`
      );
    }
  }
});

test('every job owns its own glyph, so two tiles never share an icon', () => {
  const files = JOB_COPY.map((job) => job.icon.file);
  assert.equal(new Set(files).size, files.length, 'two jobs share an icon');
});

test('every job owns its own hue', () => {
  const tones = JOB_COPY.map((job) => job.tone);
  assert.equal(new Set(tones).size, tones.length, 'two jobs share a hue');
});
