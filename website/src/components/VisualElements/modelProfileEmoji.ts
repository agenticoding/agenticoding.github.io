/**
 * One glyph per board. The chapter prose binds the same glyphs to the same
 * boards, so the figure and the words cannot drift apart. Boards of one family
 * share a glyph: the row label carries the exact version, the glyph the field.
 */
import { EMOJI, type EmojiAsset } from './emojiAssets.ts';
import type { BenchmarkId } from './modelCardData.ts';

export const BOARD_EMOJI: Record<BenchmarkId, EmojiAsset> = {
  tbench41: EMOJI.server,
  tbench40: EMOJI.server,
  tbenchScience: EMOJI.testTube,
  frontiercode: EMOJI.tools,
  frontierswe: EMOJI.bug,
  deepswe11: EMOJI.bug,
  deepswe1: EMOJI.bug,
  swebenchAtlas: EMOJI.bug,
  swebenchPro: EMOJI.bug,
  cursorbench: EMOJI.writing,
  livebench: EMOJI.cardIndex,
  gpqa: EMOJI.gem,
  aa3d: EMOJI.package,
  sycophancy: EMOJI.chat,
  hleNoTools: EMOJI.brain,
  arcagi2: EMOJI.puzzle,
  mrcr: EMOJI.magnify,
  deepsearchqa: EMOJI.magnify,
  ifbench: EMOJI.clipboard,
  multichallenge: EMOJI.accurate,
  browsecomp: EMOJI.globe,
  tau3: EMOJI.money,
};
