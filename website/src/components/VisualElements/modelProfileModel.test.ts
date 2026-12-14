import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BENCHMARKS,
  INDEX_SOURCE,
  MODEL_CARDS,
  VALUE_DOMAIN,
} from './modelCardData.ts';
import { BOARD_EMOJI } from './modelProfileEmoji.ts';
import {
  allBoards,
  axisTicks,
  boardScale,
  boardTicks,
  claimTally,
  clampLabelCenter,
  domainLabel,
  formatPoints,
  formatRate,
  formatScore,
  EARLIER_KEY,
  keyLayout,
  linearScale,
  logScale,
  placeLabels,
  pointsInputs,
  pointsPerDollar,
  pointsPerDollarRange,
  sharedBands,
  sharedBoards,
  sheetBoards,
  singleCardBoards,
  textWidth,
} from './modelProfileModel.ts';
import { jobsPresent } from './benchmarkJobs.ts';
import { JOB_TICKS, MOBILE_SHEET, SHEET } from './modelSheetGeometry.ts';

test('the ledger splits every board into a comparison or a single claim', () => {
  assert.deepEqual(
    sharedBoards().map((board) => board.id),
    [
      'tbench41',
      'frontiercode',
      'frontierswe',
      'livebench',
      'gpqa',
      'aa3d',
      'sycophancy',
      'hleNoTools',
      'tbenchScience',
      'arcagi2',
      'deepswe11',
      'cursorbench',
    ]
  );
  assert.equal(singleCardBoards().length, 10);
  for (const board of singleCardBoards()) {
    assert.equal(board.marks.length, 1, board.id);
  }
  assert.equal(
    sharedBoards().length + singleCardBoards().length,
    allBoards().length
  );
});

test('each sheet carries every board exactly once', () => {
  const coding = sheetBoards('coding');
  const other = sheetBoards('other');
  assert.deepEqual(
    coding.shared.map((board) => board.id),
    [
      'tbench41',
      'frontiercode',
      'frontierswe',
      'tbenchScience',
      'deepswe11',
      'cursorbench',
    ]
  );
  assert.deepEqual(
    coding.claims.map((board) => board.id),
    ['tbench40', 'deepswe1', 'swebenchAtlas', 'swebenchPro']
  );
  assert.deepEqual(
    other.shared.map((board) => board.id),
    ['livebench', 'gpqa', 'aa3d', 'sycophancy', 'hleNoTools', 'arcagi2']
  );
  assert.deepEqual(
    other.claims.map((board) => board.id),
    ['mrcr', 'ifbench', 'multichallenge', 'browsecomp', 'deepsearchqa', 'tau3']
  );
  const ids = [
    ...coding.shared,
    ...coding.claims,
    ...other.shared,
    ...other.claims,
  ].map((board) => board.id);
  assert.equal(new Set(ids).size, ids.length, 'no board drawn twice');
  assert.equal(ids.length, allBoards().length, 'no board left out');
});

test('every direct coding board lands on the coding sheet', () => {
  const coding = new Set(
    [...sheetBoards('coding').shared, ...sheetBoards('coding').claims].map(
      (board) => board.id
    )
  );
  for (const board of allBoards()) {
    // LiveBench is the one coding-ticked board whose stored row is multi-task.
    if (
      board.jobs.some((job) => job === 'backend' || job === 'frontend') &&
      board.id !== 'livebench'
    ) {
      assert.ok(
        coding.has(board.id),
        `${board.id} must be on the coding sheet`
      );
    }
  }
});

test('no board sits in both figures', () => {
  const shared = new Set(sharedBoards().map((board) => board.id));
  for (const board of singleCardBoards()) {
    assert.equal(shared.has(board.id), false, board.id);
  }
});

test('axis ticks span the domain a board publishes', () => {
  assert.deepEqual(
    axisTicks([0, 100], [0, 0.25, 0.5, 0.75, 1]),
    [0, 25, 50, 75, 100]
  );
  assert.deepEqual(axisTicks([1100, 1400], [0, 0.5, 1]), [1100, 1250, 1400]);
  const elo = sharedBoards().filter((board) => board.unit === 'elo');
  assert.equal(elo.length, 1);
  assert.equal(domainLabel(elo[0]), 'Elo 1100–1400');
  assert.equal(domainLabel({ unit: 'percent', domain: [0, 100] }), '0–100%');
});

test('exactly one board measures a failure rate', () => {
  // The reversal is a property of the data, and only one board has it: a reader
  // who learns "right is better" from the other rows must be right here too.
  const inverted = allBoards().filter((board) => board.lowerIsBetter);
  assert.deepEqual(
    inverted.map((board) => board.id),
    ['sycophancy']
  );
  // Reversal moves the mark; it never rewrites the published reading.
  assert.deepEqual(
    inverted[0].marks.map((mark) => mark.value).sort((a, b) => a - b),
    [8, 11]
  );
  assert.equal(inverted[0].unit, 'percent');
  assert.deepEqual(inverted[0].domain, [0, 100]);
});

test('the reversed ruler puts the better score further right', () => {
  const board = allBoards().find((entry) => entry.lowerIsBetter)!;
  const at = boardScale(board, 0, 100);
  assert.ok(at(8) > at(11), 'the lower rate must sit further right');
  assert.equal(at(0), 100, 'zero sits at the right edge');
  assert.equal(at(100), 0, 'the worst reading sits at the left edge');
  const rising = allBoards().find((entry) => !entry.lowerIsBetter)!;
  assert.ok(boardScale(rising, 0, 100)(0) === 0, 'a normal ruler rises');
  // Ticks arrive in drawn order, so the axis keeps its first label at the left.
  assert.deepEqual(
    boardTicks(board, [0, 0.25, 0.5, 0.75, 1]),
    [100, 75, 50, 25, 0]
  );
  assert.equal(domainLabel(board), '100–0%');
});

test('the shared rows split into one band per ruler without losing a board', () => {
  const other = sheetBoards('other').shared;
  const bands = sharedBands(other);
  assert.deepEqual(
    bands.map((band) => [band.kind, band.boards.map((board) => board.id)]),
    [
      ['percent', ['livebench', 'gpqa', 'hleNoTools', 'arcagi2']],
      ['failure', ['sycophancy']],
      ['elo', ['aa3d']],
    ]
  );
  const drawn = bands.flatMap((band) => band.boards);
  assert.equal(drawn.length, other.length, 'every shared board keeps its band');
  assert.equal(new Set(drawn.map((board) => board.id)).size, drawn.length);
  assert.deepEqual(
    sharedBands(sheetBoards('coding').shared).map((b) => b.kind),
    ['percent']
  );
});

test('the single-card list counts every claim once, by card', () => {
  const boards = singleCardBoards();
  assert.equal(
    new Set(boards.map((board) => domainLabel(board))).size,
    1,
    'one scale per list'
  );
  const tally = claimTally(boards);
  assert.equal(
    tally.reduce((total, entry) => total + entry.count, 0),
    boards.length
  );
  assert.deepEqual(
    tally.map((entry) => [entry.card.mark, entry.count]),
    [
      ['Fable', 1],
      ['DeepSeek', 1],
      ['Mercury', 8],
    ]
  );
});

test('every published result lands on exactly one drawn board', () => {
  const boards = allBoards();
  const drawn = boards.reduce((total, board) => total + board.marks.length, 0);
  const published = MODEL_CARDS.reduce(
    (total, card) => total + card.evals.length,
    0
  );
  assert.equal(drawn, published);
  assert.equal(new Set(boards.map((board) => board.id)).size, boards.length);
});

test('every board carries a glyph', () => {
  assert.deepEqual(
    Object.keys(BOARD_EMOJI).sort(),
    Object.keys(BENCHMARKS).sort()
  );
});

test('a card appears at most once on a board', () => {
  for (const board of allBoards()) {
    const ids = board.marks.map((mark) => mark.id);
    assert.equal(new Set(ids).size, ids.length, board.id);
  }
});

test('every mark belongs to a card that publishes that board', () => {
  for (const board of allBoards()) {
    for (const mark of board.marks) {
      const card = MODEL_CARDS.find((entry) => entry.id === mark.id);
      assert.ok(card, mark.id);
      assert.ok(
        card.evals.some((row) => row.benchmark === board.id),
        `${mark.id} on ${board.id}`
      );
    }
  }
});

test('every published value sits inside its board domain', () => {
  for (const card of MODEL_CARDS) {
    for (const row of card.evals) {
      const board = BENCHMARKS[row.benchmark];
      const [min, max] = board.domain;
      assert.ok(
        row.value >= min && row.value <= max,
        `${card.id} ${row.benchmark}: ${row.value}`
      );
    }
  }
});

test('an earlier-generation reading never names the card’s own model', () => {
  let marked = 0;
  for (const card of MODEL_CARDS) {
    for (const row of card.evals) {
      if (!row.earlierGeneration) continue;
      marked += 1;
      assert.ok(
        !row.earlierGeneration.includes(card.shortName),
        `${card.id} ${row.benchmark} names its own generation`
      );
    }
  }
  assert.ok(marked > 0, 'the earlier-generation mark is drawn from data');
});

test('the value ruler divides published points by the published task cost', () => {
  const byMark: Record<string, string> = {
    Fable: '2.4', // 65 ÷ $26.54 per task
    Astra: '10.4', // 64 ÷ $6.13 per task
    DeepSeek: '53.3', // 32 ÷ $0.60 per task
  };
  for (const card of MODEL_CARDS) {
    const value = pointsPerDollar(card);
    if (value === undefined) continue;
    assert.equal(formatPoints(value), byMark[card.mark], card.mark);
  }
  const astra = MODEL_CARDS.find((card) => card.mark === 'Astra');
  assert.ok(Math.abs(pointsPerDollar(astra)! - 64 / 6.13) < 1e-9);
  // The line a phone prints carries both inputs, so the quotient stays checkable,
  // and the divisor says `/task`: an index task cost is not a token rate.
  assert.equal(pointsInputs(astra), '64 ÷ $6.13/task');
});

test('Mercury’s range identifies both assumed ranges', () => {
  const mercury = MODEL_CARDS.find((entry) => entry.id === 'mercury3');
  assert.ok(mercury);
  const reading = mercury.intelligence;
  assert.ok(reading && reading.provenance === 'estimated');
  assert.deepEqual(reading.scoreRange, [30, 34]);
  assert.deepEqual(reading.costPerTaskRange, [0.55, 0.65]);
  // An estimate exposes no scalar quotient: a low end or a centre would
  // masquerade as a measurement. Only the span exists.
  assert.equal(pointsPerDollar(mercury), undefined);
  assert.deepEqual(pointsPerDollarRange(mercury), [30 / 0.65, 34 / 0.55]);
  assert.equal(pointsInputs(mercury), '30–34 ÷ $0.55–$0.65/task');
  assert.equal(
    pointsPerDollar({ ...mercury, intelligence: undefined }),
    undefined
  );
});

test('every plotted ratio lands inside the ruler domain it prints', () => {
  const [min, max] = VALUE_DOMAIN;
  assert.deepEqual(
    axisTicks(VALUE_DOMAIN, [0, 0.25, 0.5, 0.75, 1]),
    [0, 25, 50, 75, 100]
  );
  for (const card of MODEL_CARDS) {
    const range = pointsPerDollarRange(card);
    if (range) {
      assert.ok(
        range[0] >= min && range[1] <= max,
        `${card.mark}: ${range[0]}–${range[1]}`
      );
      continue;
    }
    const value = pointsPerDollar(card);
    if (value === undefined) continue;
    assert.ok(value >= min && value <= max, `${card.mark}: ${value}`);
  }
});

test('every index reading names its provenance and its effort configuration', () => {
  assert.equal(INDEX_SOURCE.version, '5.0.2');
  assert.equal(
    INDEX_SOURCE.href,
    'https://artificialanalysis.ai/leaderboards/models'
  );
  assert.equal(INDEX_SOURCE.date, '2026-12-14');
  for (const card of MODEL_CARDS) {
    const reading = card.intelligence;
    if (!reading) continue;
    const [lowScore, highScore] =
      reading.provenance === 'published'
        ? [reading.score, reading.score]
        : reading.scoreRange;
    const [lowCost, highCost] =
      reading.provenance === 'published'
        ? [reading.costPerTask, reading.costPerTask]
        : reading.costPerTaskRange;
    assert.ok(lowScore > 0 && highScore > 0, card.mark);
    assert.ok(lowCost > 0 && highCost > 0, card.mark);
    assert.ok(
      reading.provenance === 'published'
        ? reading.config.length > 0
        : reading.rationale.length > 0,
      `${card.mark} has no provenance detail`
    );
  }
});

test('every divisor label names a task cost, never a token rate', () => {
  // The index prices one task; a card's `price` prices a million tokens. Printed
  // as `64 ÷ $6.13/task` (or `30–34 ÷ $0.55–$0.65/task` for a range), so the
  // two measures cannot be read as one another.
  for (const card of MODEL_CARDS) {
    if (!card.intelligence) continue;
    assert.match(
      pointsInputs(card),
      /^\d+(–\d+)? ÷ \$[\d.]+(–\$?[\d.]+)?\/task$/,
      card.mark
    );
  }
});

test('published points per dollar rank the cheapest task cost first', () => {
  const published = MODEL_CARDS.filter(
    (card) => card.intelligence?.provenance === 'published'
  );
  const ranking = published
    .flatMap((card) => {
      const value = pointsPerDollar(card);
      return value === undefined ? [] : [[card.mark, value] as const];
    })
    .sort((a, b) => b[1] - a[1]);
  assert.deepEqual(
    ranking.map(([mark]) => mark),
    ['DeepSeek', 'Astra', 'Fable']
  );
});

test('an estimated range that straddles a published ratio has no single rank', () => {
  const mercury = MODEL_CARDS.find((entry) => entry.id === 'mercury3');
  const deepseek = MODEL_CARDS.find((entry) => entry.id === 'deepseek41');
  assert.ok(mercury && deepseek);
  const range = pointsPerDollarRange(mercury);
  const value = pointsPerDollar(deepseek);
  assert.ok(range && value !== undefined);
  // The scenario straddles DeepSeek's value: neither rank is supported.
  assert.ok(range[0] < value && value < range[1]);
});

test('a log scale spreads each decade over an equal distance', () => {
  const at = logScale([0.001, 100]);
  assert.equal(at(0.001), 0);
  assert.equal(at(100), 1);
  const first = at(0.01) - at(0.001);
  const last = at(100) - at(10);
  assert.ok(Math.abs(first - last) < 1e-9);
});

test('a linear scale maps its domain onto the unit interval', () => {
  const at = linearScale([1100, 1400]);
  assert.equal(at(1100), 0);
  assert.equal(at(1400), 1);
  assert.equal(at(1250), 0.5);
});

test('a rate range prints one currency symbol', () => {
  assert.equal(formatRate({ low: 4 }), '$4.00');
  assert.equal(formatRate({ low: 0.15, high: 0.3 }), '$0.15–0.30');
  assert.equal(formatRate({ low: 0.003, high: 0.006 }), '$0.003–0.006');
});

test('a score keeps the precision its unit prints', () => {
  assert.equal(formatScore(47.25, 'percent'), '47.3');
  assert.equal(formatScore(97, 'percent'), '97.0');
  assert.equal(formatScore(1201.6, 'elo'), '1202');
});

test('labels on one tier never overlap', () => {
  const cells = [
    { center: 100, width: 60 },
    { center: 120, width: 60 },
    { center: 140, width: 60 },
    { center: 320, width: 60 },
  ];
  const tiers = placeLabels(cells);
  const byTier = new Map<number, Array<{ start: number; end: number }>>();
  cells.forEach((cell, index) => {
    const tier = tiers[index];
    const spans = byTier.get(tier) ?? [];
    spans.push({
      start: cell.center - cell.width / 2,
      end: cell.center + cell.width / 2,
    });
    byTier.set(tier, spans);
  });
  for (const spans of byTier.values()) {
    spans.sort((a, b) => a.start - b.start);
    for (let index = 1; index < spans.length; index += 1) {
      assert.ok(spans[index].start >= spans[index - 1].end, 'labels overlap');
    }
  }
});

test('a label is held inside the plot while its mark keeps its place', () => {
  assert.equal(clampLabelCenter(20, 60, 0, 300), 30);
  assert.equal(clampLabelCenter(290, 60, 0, 300), 270);
  assert.equal(clampLabelCenter(150, 60, 0, 300), 150);
});

test('each sheet key includes its jobs at phone and desktop widths', () => {
  for (const id of ['coding', 'other'] as const) {
    const sheet = sheetBoards(id);
    const jobs = jobsPresent([...sheet.shared, ...sheet.claims]);
    for (const width of [MOBILE_SHEET.width, SHEET.width]) {
      const layout = keyLayout({ jobs, width, markSize: 8, earlier: true });
      assert.deepEqual(
        layout.items.map((item) => item.job),
        jobs
      );
      assert.ok(layout.earlierTextX !== undefined, `${id}: earlier key item`);
      const earlierEnd = layout.earlierTextX + textWidth(EARLIER_KEY, 9.5);
      assert.ok(earlierEnd <= width, `${id}: earlier key overflows`);
      for (const item of layout.items) {
        const end = item.x + JOB_TICKS.width + 4 + textWidth(item.label, 9.5);
        assert.ok(
          item.x >= 0 && end <= width,
          `${id}: ${item.label} overflows`
        );
      }
    }
  }
});
