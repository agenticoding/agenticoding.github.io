#!/usr/bin/env node
/** Guards the generated ink table against the assets it describes.
 *
 * `emojiInkData.ts` is the one source every emoji consumer sizes from. It is measured
 * from the SVG files, so the files are the authority; an asset edited or added without
 * re-measuring would silently draw at the wrong optical size. This audit re-measures
 * every asset and fails on drift, on a catalog asset with no measurement, and on a
 * measurement with no asset.
 *
 * `--built` also walks `website/build`: every rendered emoji glyph must carry the ink
 * fit, so a component that draws an emoji outside the kit is caught too.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { EMOJI_DIR, measureEmojiInk } from "./lib/emoji-ink-measure.mjs";

const VISUALS = join(
  import.meta.dirname,
  "..",
  "website",
  "src",
  "components",
  "VisualElements",
);
const BUILD = join(import.meta.dirname, "..", "website", "build");
const DATA = join(VISUALS, "emojiInkData.ts");
const CATALOG = join(VISUALS, "emojiAssets.ts");
const TOLERANCE = 0.5;

async function main() {
  const files = (await readdir(EMOJI_DIR))
    .filter((file) => file.endsWith(".svg"))
    .sort();
  const measured = await measureEmojiInk(files);
  const table = parseTable(await readFile(DATA, "utf8"));
  const failures = [
    ...driftFailures(table, measured),
    ...staleFailures(table, new Set(files)),
    ...(await catalogFailures(new Set(files))),
    ...(await builtFailures()),
  ];
  if (failures.length > 0) {
    console.error(failures.map((failure) => `- ${failure}`).join("\n"));
    console.error("Re-measure: node scripts/measure-openmoji-ink.mjs");
    process.exit(1);
  }
  console.log(`OpenMoji ink audit passed (${files.length} assets).`);
}

function driftFailures(table, measured) {
  return Object.entries(measured)
    .filter(([file, ink]) => !sameInk(table[file], ink))
    .map(
      ([file, ink]) =>
        `${file}: table ${show(table[file])} vs asset ${show(ink)}`,
    );
}

function staleFailures(table, assets) {
  return Object.keys(table)
    .filter((file) => !assets.has(file))
    .map((file) => `table row has no asset: ${file}`);
}

async function catalogFailures(assets) {
  const catalog = await readFile(CATALOG, "utf8");
  const required = [...catalog.matchAll(/asset\('([^']+\.svg)'/g)].map(
    (match) => match[1],
  );
  return [...new Set(required)]
    .filter((file) => !assets.has(file))
    .map((file) => `catalog asset has no SVG: ${file}`);
}

async function builtFailures() {
  if (!process.argv.includes("--built")) return [];
  const pages = await htmlFiles(BUILD).catch(() => []);
  if (pages.length === 0) return ["--built needs a build: run npm run build"];
  const glyphs = (
    await Promise.all(
      pages.map(async (page) => scanGlyphs(await readFile(page, "utf8"))),
    )
  ).flat();
  console.log(
    `  checked ${glyphs.length} rendered glyphs in ${pages.length} pages`,
  );
  return glyphs
    .filter((glyph) => !glyph.fitted)
    .map((glyph) => `rendered emoji without ink fit: ${glyph.label}`);
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? htmlFiles(join(dir, entry.name))
        : entry.name.endsWith(".html")
          ? [join(dir, entry.name)]
          : [],
    ),
  );
  return nested.flat();
}

/** Every `<image href=".../img/emoji/...">` and the `<svg>` that hosts it, plus any
    `<img>` that points at an emoji asset: only the fitted `<svg>` path can be sized
    optically, so a bare `<img>` is always a bypass. */
function scanGlyphs(html) {
  const glyphs = [];
  for (const match of html.matchAll(/<image[^>]*\/img\/emoji\//g)) {
    const head = html.lastIndexOf("<svg", match.index);
    const tag = html.slice(head, html.indexOf(">", head) + 1);
    glyphs.push({
      fitted: /<g transform="translate\([^)]+\) scale\(/.test(
        html.slice(head, match.index),
      ),
      label: (tag.match(/aria-label="([^"]*)"/) ?? [])[1] ?? "unlabelled",
    });
  }
  for (const match of html.matchAll(
    /<img[^>]*src="[^"]*\/img\/emoji\/[^"]*"/g,
  )) {
    glyphs.push({ fitted: false, label: `<img> ${match[0].slice(0, 60)}` });
  }
  return glyphs;
}

function sameInk(a, b) {
  if (!a) return false;
  return ["x", "y", "w", "h"].every(
    (key) => Math.abs(a[key] - b[key]) <= TOLERANCE,
  );
}

function show(ink) {
  return ink ? `{${Object.values(ink).join(", ")}}` : "missing";
}

function parseTable(source) {
  const table = {};
  // One row per asset: `'file.svg': { x…, y…, w…, h… }` with an optional nested
  // `body` block (hand-authored, e.g. the agent). Prettier may expand the object to
  // several lines, so match the entry block, not a single line.
  const re = /'([^']+\.svg)':\s*\{(?:[^{}]*\{[^{}]*\}[^{}]*|[^{}]*)\}/g;
  let match;
  while ((match = re.exec(source))) {
    const block = match[0];
    const row = {};
    for (const key of ["x", "y", "w", "h"]) {
      const value = block.match(new RegExp(`${key}: ([\\d.-]+)`));
      row[key] = value ? +value[1] : NaN;
    }
    if (["x", "y", "w", "h"].every((key) => Number.isFinite(row[key]))) {
      table[match[1]] = row;
    }
  }
  return table;
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
