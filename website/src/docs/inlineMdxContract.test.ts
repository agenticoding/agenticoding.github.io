// Contract guard: prose ornaments must stay inline.
// WHY: MDX parses a JSX tag that stands alone on a line as a block element
// (mdxJsxFlowElement). The next line then becomes its own paragraph, so the
// ornament renders on a bullet line of its own with a paragraph gap below.
// An ornament must be inline content of an inline node (link, emphasis, text),
// so no formatter or editor reflow can promote it to a block.
// Parsing goes through the Docusaurus-compatible extractor: a bare remark parse
// rejects heading ids (`{#id}` is read as a JS expression).
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMdx } from '../audiobook/extract.ts';
import type { MdNode } from '../audiobook/mdast.ts';
import { docIds, docSource } from '../navigation/docSources.ts';

const INLINE_ONLY = 'InlineEmojiImage';

/** Source lines that open a block-level ornament. */
function flowOrnamentLines(source: string): number[] {
  const lines: number[] = [];
  const walk = (node: MdNode): void => {
    if (node.type === 'mdxJsxFlowElement' && node.name === INLINE_ONLY)
      lines.push(node.position?.start.line ?? 0);
    node.children?.forEach(walk);
  };
  walk(parseMdx(source));
  return lines;
}

test('an ornament alone on a line becomes a block', () => {
  const source = '- <InlineEmojiImage asset={x} />\n  **Label** asks\n';
  assert.deepEqual(flowOrnamentLines(source), [1]);
});

test('an ornament inside inline content stays inline', () => {
  const sources = [
    '- [<InlineEmojiImage asset={x} /> **Label**](https://example.com) asks\n',
    '- <InlineEmojiImage asset={x} /> **Label** asks\n',
    '- <InlineEmojiImage asset={x} /> **[Label](https://example.com)** asks\n',
  ];
  assert.deepEqual(sources.map(flowOrnamentLines), [[], [], []]);
});

test('doc prose keeps every ornament inline', () => {
  const broken = docIds
    .map((id) => ({ id, lines: flowOrnamentLines(docSource(id)) }))
    .filter(({ lines }) => lines.length > 0);
  assert.deepEqual(
    broken,
    [],
    `InlineEmojiImage opens a line and renders as a block: ${JSON.stringify(broken)}`
  );
});
