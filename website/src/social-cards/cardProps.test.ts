import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chapters, getSectionNumber, toolboxEntries } from '../../chapters.ts';
import {
  buildCardProps,
  cardFileName,
  cardHash,
  resolveCardVariant,
} from './cardProps.ts';
import { buildCardTree } from './layout.ts';
import { renderCard } from './render.ts';

const BOOK_IDS = [
  ...chapters.map((entry) => entry.id),
  ...toolboxEntries.map((entry) => entry.id),
];

test('every book entry maps to its own card variant', () => {
  for (const id of BOOK_IDS) {
    assert.notEqual(
      resolveCardVariant(id),
      'default',
      `${id} must not fall back`
    );
  }
  assert.equal(resolveCardVariant('intro'), 'intro');
  assert.equal(resolveCardVariant('about'), 'reference');
  assert.equal(resolveCardVariant('how-llms-work'), 'chapter');
  assert.equal(
    resolveCardVariant('developer-tools/cli-coding-agents'),
    'toolbox'
  );
  assert.equal(
    resolveCardVariant('exercises/tic-tac-toe/overview'),
    'exercise'
  );
  assert.equal(resolveCardVariant('not-a-doc'), 'default');
});

test('chapter card numbers match the book numbering', () => {
  for (const id of BOOK_IDS) {
    const props = buildCardProps({ id, title: 'Title' });
    assert.equal(props.chapterNumber, getSectionNumber(id), id);
  }
  const props = buildCardProps({ id: 'intro', title: 'Introduction' });
  assert.equal(props.chapterNumber, undefined);
});

test('card hash is stable and tracks every visual input', () => {
  const props = buildCardProps({ id: 'how-llms-work', title: 'How LLMs Work' });
  const design = buildCardTree(props);
  const base = { props, design, fontDigests: ['font-a'] };
  assert.equal(cardHash(base), cardHash({ ...base }));

  const retitled = buildCardProps({
    id: 'how-llms-work',
    title: 'How LLMs Work, Revised',
  });
  assert.notEqual(
    cardHash({ ...base, props: retitled, design: buildCardTree(retitled) }),
    cardHash(base)
  );
  assert.notEqual(
    cardHash({ ...base, fontDigests: ['font-b'] }),
    cardHash(base)
  );
  assert.notEqual(
    cardHash({
      ...base,
      design: { ...design, props: { style: { padding: 0 } } },
    }),
    cardHash(base)
  );
});

test('generated filenames stay unique for nested ids', () => {
  const names = BOOK_IDS.map((id) => cardFileName(id, 'deadbeef'));
  assert.equal(new Set(names).size, BOOK_IDS.length);
  for (const name of names) {
    assert.match(name, /^[a-zA-Z0-9._-]+\.deadbeef\.png$/);
  }
});

test('rendering produces a deterministic 1200x630 PNG', async () => {
  const fontsDir = fileURLToPath(
    new URL('../../../scripts/fonts', import.meta.url)
  );
  const doc = {
    id: 'how-llms-work',
    title: 'How LLMs Work',
    description: 'A realistic chapter description for the preview card.',
  };
  const first = await renderCard(doc, { fontsDir });
  const second = await renderCard(doc, { fontsDir });
  assert.equal(first.hash, second.hash);
  assert.equal(first.png.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(first.png.readUInt32BE(16), 1200);
  assert.equal(first.png.readUInt32BE(20), 630);
  assert.deepEqual(first.png, second.png);
});
