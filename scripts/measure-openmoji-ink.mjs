#!/usr/bin/env node
/** Regenerates the OpenMoji ink table (`website/src/components/VisualElements/emojiInkData.ts`).
 * Run after adding an asset: `node scripts/measure-openmoji-ink.mjs`.
 * `scripts/audit-emoji-ink.js` re-measures and fails when the table drifts. */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { EMOJI_DIR, measureEmojiInk } from "./lib/emoji-ink-measure.mjs";
import {
  INK_TABLE_HEADER,
  parseInkTable,
  renderInkRow,
} from "./lib/emoji-ink-table.mjs";

const OUT = join(
  import.meta.dirname,
  "..",
  "website",
  "src",
  "components",
  "VisualElements",
  "emojiInkData.ts",
);

async function main() {
  const files = (await readdir(EMOJI_DIR))
    .filter((file) => file.endsWith(".svg"))
    .sort();
  const previous = parseInkTable(await readFile(OUT, "utf8").catch(() => ""));
  const ink = await measureEmojiInk(files);
  await writeFile(OUT, render(ink, previous), "utf8");
  console.log(`wrote ${files.length} ink boxes: ${OUT}`);
}

function render(ink, previous) {
  const entries = Object.entries(ink).map(
    ([file, box]) => `  '${file}': ${renderInkRow(file, box, previous)},`,
  );
  return `${INK_TABLE_HEADER}\n\nexport const EMOJI_INK: Record<string, EmojiInk> = {\n${entries.join("\n")}\n};\n`;
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
