import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import {
  buildCardProps,
  cardFileName,
  cardHash,
  type CardProps,
  type DocCardSource,
} from './cardProps.ts';
import {
  buildCardTree,
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardNode,
} from './layout.ts';

export interface RenderedCard {
  id: string;
  props: CardProps;
  hash: string;
  fileName: string;
  alt: string;
}

export interface CardPlan extends RenderedCard {
  design: CardNode;
}

type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

interface FontFile {
  family: string;
  weight: FontWeight;
  path: string;
}

const FONT_FILES: readonly FontFile[] = [
  { family: 'Space Grotesk', weight: 700, path: 'SpaceGrotesk-Bold.ttf' },
  { family: 'Inter', weight: 400, path: 'Inter-Variable.ttf' },
  { family: 'Inter', weight: 500, path: 'Inter-Variable.ttf' },
];

interface LoadedFonts {
  fonts: Array<{
    name: string;
    data: ArrayBuffer;
    weight: FontWeight;
    style: 'normal';
  }>;
  digests: string[];
}

// Fonts are immutable per build; keying the cache by directory keeps tests and
// alternate site roots from sharing a stale registration.
const fontCache = new Map<string, Promise<LoadedFonts>>();

function loadFonts(fontsDir: string): Promise<LoadedFonts> {
  let pending = fontCache.get(fontsDir);
  if (!pending) {
    pending = readFonts(fontsDir);
    fontCache.set(fontsDir, pending);
  }
  return pending;
}

async function readFonts(fontsDir: string): Promise<LoadedFonts> {
  const files = await Promise.all(
    FONT_FILES.map(async ({ family, weight, path }) => {
      const bytes = await readFile(join(fontsDir, path));
      const digest = createHash('sha256')
        .update(bytes)
        .digest('hex')
        .slice(0, 12);
      const data = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      return {
        font: { name: family, data, weight, style: 'normal' as const },
        digest,
      };
    })
  );
  const digests = [...new Set(files.map((file) => file.digest))].sort();
  return { fonts: files.map((file) => file.font), digests };
}

/** Compute identity and layout without rasterizing, so unchanged cards skip render. */
export async function planCard(
  doc: DocCardSource,
  options: { fontsDir: string }
): Promise<CardPlan> {
  const props = buildCardProps(doc);
  const { digests } = await loadFonts(options.fontsDir);
  const design = buildCardTree(props);
  const hash = cardHash({ props, design, fontDigests: digests });
  return {
    id: doc.id,
    props,
    hash,
    fileName: cardFileName(doc.id, hash),
    alt: props.alt,
    design,
  };
}

export async function renderPlan(
  plan: CardPlan,
  options: { fontsDir: string }
): Promise<Buffer> {
  const { fonts } = await loadFonts(options.fontsDir);
  const svg = await satori(plan.design as Parameters<typeof satori>[0], {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    fonts,
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: CARD_WIDTH },
    font: { loadSystemFonts: false },
    background: '#111111',
  });
  const rendered = resvg.render();
  if (rendered.width !== CARD_WIDTH || rendered.height !== CARD_HEIGHT) {
    throw new Error(
      `Social card "${plan.id}" is ${rendered.width}x${rendered.height}, expected ${CARD_WIDTH}x${CARD_HEIGHT}`
    );
  }
  return Buffer.from(rendered.asPng());
}

export async function renderCard(
  doc: DocCardSource,
  options: { fontsDir: string }
): Promise<CardPlan & { png: Buffer }> {
  const plan = await planCard(doc, options);
  return { ...plan, png: await renderPlan(plan, options) };
}
