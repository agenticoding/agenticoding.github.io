#!/usr/bin/env node
/**
 * Built-site contract for per-chapter social cards.
 * Verifies HTML metadata, image availability/dimensions, and hash freshness
 * naming against the generated manifest produced by the social-cards plugin.
 */
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chapters, toolboxEntries } from "../website/chapters.ts";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const buildDir = join(root, "website", "build");
const ogDir = join(buildDir, "og");
const siteOrigin = "https://agenticoding.ai";
const fallbackImage = `${siteOrigin}/img/social-card.png`;

const BOOK_IDS = [
  ...chapters.map((entry) => entry.id),
  ...toolboxEntries.map((entry) => entry.id),
];

function fail(message) {
  throw new Error(`social-card audit: ${message}`);
}

function readMeta(html, key) {
  const results = [];
  const pattern = new RegExp(
    `<meta[^>]*\\b${key}\\s*=\\s*"([^"]+)"[^>]*>`,
    "g",
  );
  for (const match of html.matchAll(pattern)) results.push(match);
  return results;
}

function valueOf(tag, attr, value) {
  return new RegExp(`\\b${attr}="([^"]*)"`).exec(tag)?.[1] === value;
}

function cardMeta(html, property) {
  return readMeta(html, "property")
    .filter(([tag]) => valueOf(tag, "property", property))
    .map(([tag]) => /content="([^"]*)"/.exec(tag)?.[1]);
}

function namedMeta(html, name) {
  return readMeta(html, "name")
    .filter(([tag]) => valueOf(tag, "name", name))
    .map(([tag]) => /content="([^"]*)"/.exec(tag)?.[1]);
}

function pngSize(buffer) {
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

async function loadManifest() {
  const manifestPath = join(ogDir, "manifest.json");
  if (!existsSync(manifestPath)) {
    fail(
      "website/build/og/manifest.json is missing; plugin did not emit a manifest",
    );
  }
  return JSON.parse(await readFile(manifestPath, "utf8"));
}

async function verifyCardFiles(manifest) {
  const files = new Set(
    (await readdir(ogDir)).filter((name) => name.endsWith(".png")),
  );
  const expected = new Set();
  for (const [id, meta] of Object.entries(manifest.cards ?? {})) {
    const file = meta.url.split("/").pop();
    if (!file || !files.has(file)) fail(`card for ${id} missing file ${file}`);
    if (!/^[a-zA-Z0-9._-]+\.[0-9a-f]{8}\.png$/.test(file)) {
      fail(`card for ${id} has non-hashed filename ${file}`);
    }
    if (!meta.alt || meta.width !== 1200 || meta.height !== 630) {
      fail(`card for ${id} has invalid metadata`);
    }
    const png = await readFile(join(ogDir, file));
    if (png.subarray(1, 4).toString("ascii") !== "PNG")
      fail(`${file} is not a PNG`);
    const { width, height } = pngSize(png);
    if (width !== 1200 || height !== 630) fail(`${file} is ${width}x${height}`);
    expected.add(file);
  }
  for (const file of files) {
    if (!expected.has(file)) fail(`orphaned card ${file}`);
  }
  return expected;
}

async function main() {
  if (!existsSync(buildDir))
    fail("website/build does not exist; run npm run build");
  const manifest = await loadManifest();
  const cards = manifest.cards ?? {};
  const files = await verifyCardFiles(manifest);

  const missing = BOOK_IDS.filter((id) => !cards[id]);
  if (missing.length > 0)
    fail(`book entries without cards: ${missing.join(", ")}`);
  if (Object.keys(cards).length !== BOOK_IDS.length) {
    fail(
      `expected ${BOOK_IDS.length} cards, manifest has ${Object.keys(cards).length}`,
    );
  }

  const docs = await htmlFiles(buildDir);
  const referenced = new Set();
  const pagesByCard = new Map();
  for (const file of docs) {
    const html = await readFile(file, "utf8");
    const isRedirect = /http-equiv="refresh"/.test(html);
    const ogImages = cardMeta(html, "og:image");
    const twImages = namedMeta(html, "twitter:image");
    if (isRedirect) {
      if (ogImages.length > 0) fail(`redirect ${file} must not emit og:image`);
      continue;
    }
    if (ogImages.length !== 1)
      fail(`${file} emits ${ogImages.length} og:image tags`);
    if (twImages.length !== 1)
      fail(`${file} emits ${twImages.length} twitter:image tags`);
    const image = ogImages[0];
    if (image === fallbackImage) {
      const alt = cardMeta(html, "og:image:alt");
      if (alt.length !== 0)
        fail(`${file} fallback page should not carry card-only tags`);
      continue;
    }
    if (!image?.startsWith(`${siteOrigin}/og/`)) {
      fail(`${file} has non-absolute or unexpected og:image ${image}`);
    }
    const match = Object.entries(cards).find(([, meta]) => meta.url === image);
    if (!match) fail(`${file} references unknown card ${image}`);
    const [id, meta] = match;
    if (twImages[0] !== image)
      fail(`${file} twitter:image differs from og:image`);
    if (cardMeta(html, "og:type")[0] !== "article")
      fail(`${file} lacks og:type=article`);
    if (cardMeta(html, "og:image:width")[0] !== "1200")
      fail(`${file} width tag wrong`);
    if (cardMeta(html, "og:image:height")[0] !== "630")
      fail(`${file} height tag wrong`);
    if (cardMeta(html, "og:image:type")[0] !== "image/png")
      fail(`${file} type tag wrong`);
    if (!cardMeta(html, "og:image:alt")[0])
      fail(`${file} missing og:image:alt`);
    if (namedMeta(html, "twitter:card")[0] !== "summary_large_image") {
      fail(`${file} missing summary_large_image card type`);
    }
    referenced.add(image.split("/").pop());
    pagesByCard.set(id, (pagesByCard.get(id) ?? 0) + 1);
  }

  for (const id of BOOK_IDS) {
    if (pagesByCard.get(id) !== 1) {
      fail(
        `expected one canonical page for ${id}, found ${pagesByCard.get(id) ?? 0}`,
      );
    }
  }
  for (const file of files) {
    if (!referenced.has(file)) fail(`card ${file} is never referenced`);
  }
  if (!existsSync(join(buildDir, "img", "social-card.png"))) {
    fail("fallback social-card.png missing from build");
  }
  console.log(
    `social-card audit passed: ${BOOK_IDS.length} book pages, ${files.size} hashed cards, ${docs.length} HTML files`,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
