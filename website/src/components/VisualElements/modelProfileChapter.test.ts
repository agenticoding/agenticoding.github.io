import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { MODEL_CARDS, VALUE_DOMAIN } from './modelCardData.ts';
import {
  formatPoints,
  pointsInputs,
  pointsPerDollar,
  pointsPerDollarRange,
} from './modelProfileModel.ts';

const chapter = readFileSync(
  new URL('../../../docs/selecting-production-llms.mdx', import.meta.url),
  'utf8'
);
const card = (mark: string) => {
  const result = MODEL_CARDS.find((entry) => entry.mark === mark);
  assert.ok(result, mark);
  return result;
};
const includes = (text: string) =>
  assert.ok(chapter.includes(text), `Chapter must contain: ${text}`);

test('chapter mercury scenario bounds, not measurements or ranking', () => {
  const mercury = card('Mercury');
  const reading = mercury.intelligence;
  assert.ok(reading && reading.provenance === 'estimated');
  assert.deepEqual(reading.scoreRange, [30, 34]);
  assert.deepEqual(reading.costPerTaskRange, [0.55, 0.65]);
  assert.deepEqual(pointsPerDollarRange(mercury), [30 / 0.65, 34 / 0.55]);
  // An estimate has no scalar quotient to print in prose.
  assert.equal(pointsPerDollar(mercury), undefined);
  assert.equal(pointsInputs(mercury), '30–34 ÷ $0.55–$0.65/task');
  // Approved scenario bounds appear in prose and narration.
  includes('30–34 points');
  includes('$0.55–$0.65 per task');
  includes('46.2–61.8 points per dollar');
  includes('actual results may fall outside');
  // The figure draws the scenario as a range whose endpoints derive from the
  // assumed inputs; the chapter names the same bounds. "Drawn as a range" is
  // literal only while the span fits the printed axis.
  const range = pointsPerDollarRange(mercury)!;
  includes(
    `${formatPoints(range[0])}–${formatPoints(range[1])} points per dollar`
  );
  includes('drawn as a range on the value ruler');
  assert.ok(
    range[0] >= VALUE_DOMAIN[0] && range[1] <= VALUE_DOMAIN[1],
    'the drawn span must fit the printed axis'
  );
  // Bounds are scenario limits: not measurements, not confidence intervals.
  includes('scenario');
  assert.ok(
    /not .*measurement/i.test(chapter),
    'Chapter must say the bounds are not measurements'
  );
  assert.ok(
    /not .*confidence interval/i.test(chapter),
    'Chapter must say the bounds are not confidence intervals'
  );
  // No ranking of Mercury against the other cards.
  assert.ok(
    /do not rank|does not rank|no ranking/i.test(chapter),
    'Chapter must state the bounds do not rank the cards'
  );
  assert.ok(
    !/Mercury (ranks|beats|outperforms|is the best|wins)/i.test(chapter),
    'Chapter must not rank Mercury above the other cards'
  );
  for (const mark of ['DeepSeek', 'Astra', 'Fable']) {
    includes(`${mark} ${formatPoints(pointsPerDollar(card(mark))!)}`);
  }
  includes("author's estimate");
  includes('personal experience');
});

test('chapter narration distinguishes comparisons, claims, and the reversed ruler', () => {
  includes('results for more than one candidate');
  includes('one-card claims');
  includes('Sycophancy Eval on a reversed ruler where lower is better');
  includes('A missing mark means no published result');
});
