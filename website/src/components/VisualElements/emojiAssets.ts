export type EmojiAssetName = `${string}.svg`;

/** The painted ink inside OpenMoji's 72-unit box: path extents plus the line group's
    stroke bleed (`stroke-width / 2`). Horizontal bounds alone are enough for optical
    centring; optical placement needs the box. `y`/`height` default to the full
    viewBox so existing declarations stay valid. */
export interface EmojiVisualBounds {
  x: number;
  width: number;
  y?: number;
  height?: number;
}

export interface EmojiAsset {
  file: EmojiAssetName;
  label: string;
  visualBounds?: EmojiVisualBounds;
  /** The outline neighbours attach to, when the ink overstates the body (the agent's
      ears and antenna). Defaults to the ink. */
  bodyBounds?: EmojiVisualBounds;
}

const asset = (
  file: EmojiAssetName,
  label: string,
  visualBounds?: EmojiVisualBounds
): EmojiAsset => ({
  file,
  label,
  visualBounds,
});

/** The agent's head, without the ears and antenna that push its ink wider. */
const AGENT_BODY = { x: 15, width: 42, y: 15, height: 42.11 } as const;

export const EMOJI = {
  accurate: asset('1F3AF.svg', 'accurate'),
  act: asset('1F9BE.svg', 'act'),
  agent: {
    ...asset('1F916.svg', 'agent', {
      x: 10,
      width: 52,
      y: 10,
      height: 47.11,
    }),
    bodyBounds: AGENT_BODY,
  },
  balloon: asset('1F388.svg', 'balloon'),
  boy: asset('1F466.svg', 'boy'),
  brain: asset('1F9E0.svg', 'brain'),
  chat: asset('1F4AC.svg', 'chat', { x: 12, width: 48 }),
  check: asset('2705.svg', 'check'),
  click: asset('1F447.svg', 'click'),
  cloud: asset('2601.svg', 'cloud'),
  compass: asset('1F9ED.svg', 'compass', { x: 12, width: 48 }),
  computer: asset('1F4BB.svg', 'computer'),
  crying: asset('1F62D.svg', 'crying'),
  database: asset('1F5C4.svg', 'database', { x: 17, width: 38 }),
  dice: asset('1F3B2.svg', 'dice'),
  documentTabs: asset('1F4D1.svg', 'document tabs'),
  factory: asset('1F3ED.svg', 'factory'),
  gear: asset('2699.svg', 'gear', {
    x: 11.26,
    width: 49.47,
    y: 10.91,
    height: 48,
  }),
  gem: asset('1F48E.svg', 'gem stone'),
  girl: asset('1F467.svg', 'girl'),
  globe: asset('1F30D.svg', 'globe'),
  handTools: asset('1FA9A.svg', 'hand tools'),
  hourglass: asset('231B.svg', 'hourglass'),
  laptop: asset('1F4BB.svg', 'laptop', { x: 11.8, width: 51.9 }),
  lightBulb: asset('1F4A1.svg', 'idea'),
  map: asset('1F5FA.svg', 'map'),
  microscope: asset('1F52C.svg', 'microscope'),
  /** The frontend job's device. The glyph is tall and narrow, so its ink box is
      declared for callers that crop to the drawn shape. */
  mobilePhone: asset('1F4F1.svg', 'mobile phone', { x: 18, width: 36 }),
  money: asset('1FA99.svg', 'money'),
  observe: asset('1F440.svg', 'observe'),
  operator: asset('1F913.svg', 'operator', { x: 13, width: 46 }),
  package: asset('1F4E6.svg', 'package'),
  plug: asset('1F50C.svg', 'plug', { x: 19.4, width: 36.4 }),
  puzzle: asset('1F9E9.svg', 'puzzle piece'),
  testTube: asset('1F9EA.svg', 'test tube'),
  question: asset('2753.svg', 'question'),
  rightArrow: asset('27A1.svg', 'right arrow'),
  downArrow: asset('2B07.svg', 'down arrow'),
  ruler: asset('1F4CF.svg', 'ruler', { x: 13.5, width: 45.3 }),
  // Server machine. NOT `gear` — the book uses the gear for an LLM everywhere.
  server: asset('1F5A5.svg', 'server'),
  tools: asset('1F6E0.svg', 'tools', { x: 6.6, width: 55 }),
  warning: asset('26A0.svg', 'warning'),
  emergency: asset('1F6A8.svg', 'emergency'),
  writing: asset('270F.svg', 'writing'),
  receipt: asset('1F9FE.svg', 'receipt', { x: 23.7, width: 24.3 }),
  books: asset('1F4DA.svg', 'books', { x: 10.6, width: 51.3 }),
  airplane: asset('2708.svg', 'airplane'),
  bookmarkTabs: asset('1F4D1.svg', 'bookmark tabs'),
  brush: asset('1F58C.svg', 'brush'),
  bug: asset('1F41E.svg', 'bug'),
  cardIndex: asset('1F5C2.svg', 'card index dividers'),
  clipboard: asset('1F4CB.svg', 'clipboard'),
  cross: asset('274C.svg', 'cross'),
  magnify: asset('1F50D.svg', 'magnifying glass'),
  straightRuler: asset('1F4CF.svg', 'straight ruler'),
  triangularRuler: asset('1F4D0.svg', 'triangular ruler'),
  stopwatch: asset('23F1.svg', 'stopwatch'),
  microphone: asset('1F399.svg', 'microphone'),
  video: asset('1F3A5.svg', 'video camera'),
  wavingAuthor: asset('1F64B-1F3FB-200D-2642-FE0F.svg', 'author waving hello'),
} as const satisfies Record<string, EmojiAsset>;

export const OPENMOJI_VIEWBOX_SIZE = 72;
export const OPENMOJI_VISUAL_SCALE = 1.12;

export function emojiDisplaySize(size: number): number {
  return size * OPENMOJI_VISUAL_SCALE;
}

export function centeredEmojiOffset(size: number): number {
  return (emojiDisplaySize(size) - size) / 2;
}

export type EmojiBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/** The ink box `EmojiImage` actually paints for a nominal `size` box at (x, y).
    Callers align drawn shapes with this, never with the nominal silhouette. */
export function emojiInkBox(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): EmojiBox {
  return emojiBox(asset.visualBounds, x, y, size);
}

/** The outline neighbours attach to: the body when the ink overstates it, otherwise
    the ink. Keeps a glyph's protrusions from pushing the parts around it away. */
export function emojiBodyBox(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
): EmojiBox {
  return emojiBox(asset.bodyBounds ?? asset.visualBounds, x, y, size);
}

/** Rotation axis of a glyph: the centre of its ink, not of its box. */
export function emojiInkCenter(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
) {
  return centreOf(emojiInkBox(asset, x, y, size));
}

/** The glyph's body centre — what the eye reads as the glyph's middle. */
export function emojiBodyCenter(
  asset: EmojiAsset,
  x: number,
  y: number,
  size: number
) {
  return centreOf(emojiBodyBox(asset, x, y, size));
}

/** Half extents of the ink, for placements that orbit a non-round glyph. */
export function emojiInkRadii(asset: EmojiAsset, size: number) {
  const ink = emojiInkBox(asset, 0, 0, size);
  return { x: ink.width / 2, y: ink.height / 2 };
}

/** Mean ink radius, for the round glyphs that orbit another shape. */
export function emojiInkRadius(asset: EmojiAsset, size: number): number {
  const radii = emojiInkRadii(asset, size);
  return (radii.x + radii.y) / 2;
}

function centreOf(box: EmojiBox) {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function emojiBox(
  bounds: EmojiVisualBounds | undefined,
  x: number,
  y: number,
  size: number
): EmojiBox {
  const scale = emojiDisplaySize(size) / OPENMOJI_VIEWBOX_SIZE;
  const offset = centeredEmojiOffset(size);
  return {
    left: x - offset + (bounds?.x ?? 0) * scale,
    top: y - offset + (bounds?.y ?? 0) * scale,
    width: (bounds?.width ?? OPENMOJI_VIEWBOX_SIZE) * scale,
    height: (bounds?.height ?? OPENMOJI_VIEWBOX_SIZE) * scale,
  };
}

export function emojiSrc(emojiBase: string, asset: EmojiAsset): string {
  return `${emojiBase}/${asset.file}`;
}
