/** Ink measurement for OpenMoji assets.
 *
 * An OpenMoji file carries its art in a 72-unit viewBox with uneven transparent
 * margins, so the viewBox tells nothing about where the ink sits. Only a real
 * renderer resolves the assets correctly (they use arcs, nested groups and
 * transforms); ImageMagick without librsvg and the pure-JS path bounds both get
 * it wrong. `getBBox()` is also fill-only and omits stroke width, so the painted
 * bounds come from rasterising the art and scanning its alpha. This module is the
 * single measuring routine behind both the data generator and the drift audit.
 */
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const EMOJI_DIR = join(
  import.meta.dirname,
  "..",
  "..",
  "website",
  "static",
  "img",
  "emoji",
);

const WEBSITE_PACKAGE = join(
  import.meta.dirname,
  "..",
  "..",
  "website",
  "package.json",
);

/** Measures every file and returns `{ file -> {x, y, w, h} }` in viewBox units. */
export async function measureEmojiInk(files) {
  const require = createRequire(WEBSITE_PACKAGE);
  const puppeteer = require("puppeteer");
  // `--no-sandbox`: the harness runs this command sandboxed, and Chromium's own
  // sandbox cannot start inside it.
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    const [page] = await browser.pages();
    const ink = {};
    for (const file of files) {
      const markup = await readFile(join(EMOJI_DIR, file), "utf8");
      ink[file] = await page.evaluate(inkOf, markup);
    }
    return ink;
  } finally {
    await browser.close();
  }
}

/** Runs inside the browser: the painted bounding box of a standalone SVG document.
    Rasterises inside a padded wrapper so art that overdraws its own viewBox is kept,
    then scans alpha so strokes count as ink. */
async function inkOf(markup) {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.documentElement;
  const [, , width, height] = root
    .getAttribute("viewBox")
    .trim()
    .split(/\s+/)
    .map(Number);
  const pad = 16;
  const scale = 8;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.ceil((width + pad * 2) * scale);
  const inner = [...root.childNodes]
    .map((node) => new XMLSerializer().serializeToString(node))
    .join("");
  const wrapper = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}">${inner}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(wrapper)}`;
  await image.decode();
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let left = canvas.width;
  let top = canvas.height;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] < 32) continue;
      if (x < left) left = x;
      if (x + 1 > right) right = x + 1;
      if (y < top) top = y;
      if (y + 1 > bottom) bottom = y + 1;
    }
  }
  if (right === 0) throw new Error("Emoji asset rendered no pixels");
  const unit = (width + pad * 2) / canvas.width;
  const round = (value) => Math.round(value * 100) / 100;
  return {
    x: round(left * unit - pad),
    y: round(top * unit - pad),
    w: round((right - left) * unit),
    h: round((bottom - top) * unit),
  };
}
