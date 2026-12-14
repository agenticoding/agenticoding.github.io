import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { JOB_LABEL } from './benchmarkJobs.ts';
import { figureDrawnLabels } from './figureDrawnLabels.ts';

/**
 * Anti-drift guard for the model-profile sheet grammar.
 *
 * The three figures share one frame, one key, one axis, one band-title format and
 * one bottom. These checks read the real component sources, so the only way to
 * satisfy them is to keep using the shared parts.
 */
const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8');
const sheet = (name: string) => read(`./${name}.tsx`);
const SHEETS = ['ModelValueRuler', 'ModelBenchmarkSheet'] as const;

const titlesOf = (source: string) =>
  [...source.matchAll(/const \w*TITLE = '([^']+)'/g)].map(([, title]) => title);

test('every sheet draws with the shared axis and band title', () => {
  for (const name of SHEETS) {
    const source = sheet(name);
    for (const part of ['SheetAxis', 'BandTitle']) {
      assert.ok(source.includes(part), `${name} must use ${part}`);
    }
    assert.ok(
      !/function \w*Axis\b/.test(source),
      `${name} must not own an axis`
    );
    assert.ok(
      !/width: 880|plotX: 248|plotRight: 856/.test(source),
      `${name} must take its frame from modelSheetGeometry`
    );
  }
});

test('a sheet draws the key only where a provenance symbol appears', () => {
  assert.ok(
    !sheet('ModelValueRuler').includes('SheetKey'),
    'the value ruler draws no provenance squares, so it omits the key'
  );
  for (const name of ['ModelBenchmarkSheet']) {
    assert.ok(
      sheet(name).includes('SheetKey'),
      `${name} draws provenance squares, so it carries the key`
    );
  }
});

test('every band title names a subject and one unit, and is declared for audio', () => {
  for (const name of SHEETS) {
    const titles = titlesOf(sheet(name));
    assert.ok(titles.length > 0, `${name} must name its bands`);
    for (const title of titles) {
      assert.equal(
        title.split(' · ').length,
        2,
        `"${title}" must read "<subject> · <unit>"`
      );
      assert.ok(
        figureDrawnLabels[name]?.includes(title),
        `${name} must declare "${title}" as drawn text`
      );
    }
  }
});

test('a sheet ends in the chapter caption, not a foot', () => {
  for (const name of SHEETS) {
    const source = sheet(name);
    assert.ok(!source.includes('foot'), `${name} must not take a foot`);
    assert.ok(
      !source.includes('BoardSources'),
      `${name} must not draw its sources`
    );
  }
  const chrome = read('./ModelProfileSheet.tsx');
  assert.ok(!chrome.includes('foot'), 'the shared chrome offers no foot slot');
  assert.ok(!chrome.includes('href'), 'sources belong to prose, not the sheet');
});

test('the plotted sheets carry no idle animation', () => {
  // These are data views, not processes: motion on unchanged data reads as a
  // selection or a live update. The static sheet is the whole explanation.
  const css = read('./modelProfile.module.css');
  assert.ok(
    !/@keyframes|animation:/.test(css),
    'modelProfile.module.css must not animate'
  );
  for (const name of SHEETS) {
    assert.ok(
      !sheet(name).includes('passStyle'),
      `${name} must not stagger a highlight`
    );
  }
});

test('every figure in the chapter carries a caption, and sources live in prose', () => {
  const chapter = read('../../../docs/selecting-production-llms.mdx');
  const frames = chapter.split('<DiagramFrame').slice(1);
  assert.ok(frames.length >= 3);
  frames.forEach((frame, index) => {
    const head = frame.slice(0, frame.indexOf('>'));
    assert.ok(
      head.includes('caption='),
      `figure ${index + 1} carries a caption`
    );
  });
  // The board sources that used to sit under the drawings.
  for (const href of [
    'tbench.ai',
    'cognition.com/blog/frontier-code-2.0',
    'livebench.ai',
    'sycoeval.com',
  ]) {
    assert.ok(chapter.includes(href), `chapter must link ${href}`);
  }
});

test('a value away from its card row prints the card name', () => {
  const single = sheet('ModelBenchmarkSheet');
  assert.ok(single.includes('valueLabel'), 'the claim prints a named value');
  assert.ok(
    single.includes('SheetValue'),
    'the claim uses the shared value tag'
  );
});

test('a job tick paints the tile hue and names a job the chapter already named', () => {
  // One hue map prevents a job from changing meaning between figures.
  assert.ok(
    read('./FourJobsBoardCopy.ts').includes('JOB_TONE'),
    'the tiles and the ticks must share benchmarkJobs'
  );
  assert.ok(
    sheet('FourJobsBoard').includes('JOB_COPY'),
    'the tiles must draw the shared copy, or the hue check above is vacuous'
  );
  const parts = read('./ModelSheetParts.tsx');
  assert.ok(parts.includes('JOB_TONE'), 'a tick paints its job hue');
  assert.ok(
    parts.includes('present'),
    'a tick sits in a slot column, so the same job shares one column'
  );
  for (const name of SHEETS) {
    const source = sheet(name);
    if (source.includes('JobTicks')) {
      assert.ok(
        source.includes('jobsPresent'),
        `${name} must slot only the jobs its own rows claim`
      );
    }
  }
  // A key word the chapter never uses would invent a job. The labels come from
  // JOB_LABEL, so the key and this check cannot drift apart.
  const chapter = read(
    '../../../docs/selecting-production-llms.mdx'
  ).toLowerCase();
  for (const label of Object.values(JOB_LABEL)) {
    assert.ok(
      chapter.includes(label.toLowerCase()),
      `chapter must name the job "${label}"`
    );
  }
});
