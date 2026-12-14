import assert from 'node:assert/strict';
import test from 'node:test';

import { JOB_ORDER, jobsPresent } from './benchmarkJobs.ts';
import { BENCHMARKS } from './modelCardData.ts';

const everyBoard = Object.values(BENCHMARKS);

test('every board names the jobs it serves, once each', () => {
  for (const board of everyBoard) {
    assert.equal(
      new Set(board.jobs).size,
      board.jobs.length,
      `${board.label} repeats a job`
    );
    for (const job of board.jobs) {
      assert.ok(JOB_ORDER.includes(job), `${board.label}: unknown job ${job}`);
    }
  }
});

test('a board can serve more than one job, and some serve none', () => {
  assert.ok(
    everyBoard.some((board) => board.jobs.length > 1),
    'at least one board reads as evidence for two jobs'
  );
  assert.ok(
    everyBoard.some((board) => board.jobs.length === 0),
    'at least one board serves no job'
  );
});

test('only the jobs a given set of boards claims are slotted, in tile order', () => {
  const boards = everyBoard.filter((board) => board.jobs.includes('frontend'));
  assert.deepEqual(jobsPresent(boards), ['backend', 'frontend']);
  assert.deepEqual(jobsPresent(everyBoard), JOB_ORDER);
  assert.deepEqual(jobsPresent([]), []);
});
