/** Ink measurement for OpenMoji assets.
 *
 * An OpenMoji file carries its art in a 72-unit viewBox with uneven transparent
 * margins, so the viewBox tells nothing about where the ink sits. Only a real
 * renderer resolves the assets correctly (they use arcs, nested groups and
 * transforms); ImageMagick without librsvg and the pure-JS path bounds both get
 * it wrong. This module is the single measuring routine behind both the data
 * generator and the drift audit.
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

/** Runs inside the browser: the ink bounding box of a standalone SVG document. */
function inkOf(markup) {
  document.body.innerHTML = markup;
  const box = document.querySelector("svg").getBBox();
  const round = (value) => Math.round(value * 100) / 100;
  return {
    x: round(box.x),
    y: round(box.y),
    w: round(box.width),
    h: round(box.height),
  };
}
