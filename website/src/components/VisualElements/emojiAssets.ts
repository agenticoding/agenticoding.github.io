export type EmojiAssetName = `${string}.svg`;

export interface EmojiAsset {
  file: EmojiAssetName;
  label: string;
}

const asset = (file: EmojiAssetName, label: string): EmojiAsset => ({
  file,
  label,
});

export const EMOJI = {
  accurate: asset('1F3AF.svg', 'accurate'),
  act: asset('1F9BE.svg', 'act'),
  agent: asset('1F916.svg', 'agent'),
  balloon: asset('1F388.svg', 'balloon'),
  boy: asset('1F466.svg', 'boy'),
  brain: asset('1F9E0.svg', 'brain'),
  cardIndex: asset('1F5C2.svg', 'card index dividers'),
  chat: asset('1F4AC.svg', 'chat'),
  clipboard: asset('1F4CB.svg', 'clipboard'),
  check: asset('2705.svg', 'check'),
  click: asset('1F447.svg', 'click'),
  cloud: asset('2601.svg', 'cloud'),
  compass: asset('1F9ED.svg', 'compass'),
  computer: asset('1F4BB.svg', 'computer'),
  crying: asset('1F62D.svg', 'crying'),
  database: asset('1F5C4.svg', 'database'),
  dice: asset('1F3B2.svg', 'dice'),
  documentTabs: asset('1F4D1.svg', 'document tabs'),
  factory: asset('1F3ED.svg', 'factory'),
  gear: asset('2699.svg', 'gear'),
  gem: asset('1F48E.svg', 'gem stone'),
  girl: asset('1F467.svg', 'girl'),
  globe: asset('1F30D.svg', 'globe'),
  handTools: asset('1FA9A.svg', 'hand tools'),
  hourglass: asset('231B.svg', 'hourglass'),
  laptop: asset('1F4BB.svg', 'laptop'),
  lightBulb: asset('1F4A1.svg', 'idea'),
  lock: asset('1F510.svg', 'lock with key'),
  map: asset('1F5FA.svg', 'map'),
  microscope: asset('1F52C.svg', 'microscope'),
  mobilePhone: asset('1F4F1.svg', 'mobile phone'),
  money: asset('1FA99.svg', 'money'),
  observe: asset('1F440.svg', 'observe'),
  operator: asset('1F913.svg', 'operator'),
  // One shipping unit: a container, which is what a serving replica carries.
  package: asset('1F4E6.svg', 'package'),
  plug: asset('1F50C.svg', 'plug'),
  puzzle: asset('1F9E9.svg', 'puzzle piece'),
  question: asset('2753.svg', 'question'),
  rightArrow: asset('27A1.svg', 'right arrow'),
  downArrow: asset('2B07.svg', 'down arrow'),
  ruler: asset('1F4CF.svg', 'ruler'),
  // Server machine. NOT `gear` — the book uses the gear for an LLM everywhere.
  server: asset('1F5A5.svg', 'server'),
  tools: asset('1F6E0.svg', 'tools'),
  warning: asset('26A0.svg', 'warning'),
  emergency: asset('1F6A8.svg', 'emergency'),
  writing: asset('270F.svg', 'writing'),
  receipt: asset('1F9FE.svg', 'receipt'),
  books: asset('1F4DA.svg', 'books'),
  airplane: asset('2708.svg', 'airplane'),
  bookmarkTabs: asset('1F4D1.svg', 'bookmark tabs'),
  brush: asset('1F58C.svg', 'brush'),
  bug: asset('1F41E.svg', 'bug'),
  cross: asset('274C.svg', 'cross'),
  magnify: asset('1F50D.svg', 'magnifying glass'),
  straightRuler: asset('1F4CF.svg', 'straight ruler'),
  triangularRuler: asset('1F4D0.svg', 'triangular ruler'),
  stopwatch: asset('23F1.svg', 'stopwatch'),
  testTube: asset('1F9EA.svg', 'test tube'),
  microphone: asset('1F399.svg', 'microphone'),
  video: asset('1F3A5.svg', 'video camera'),
  wavingAuthor: asset('1F64B-1F3FB-200D-2642-FE0F.svg', 'author waving hello'),
} as const satisfies Record<string, EmojiAsset>;

export const OPENMOJI_VIEWBOX_SIZE = 72;

/** Assets whose ink is grayscale only. Read from the SVG fills, not from the label.
    They lead a tile of any tone without a hue clash. A full-colour asset may lead a
    NEUTRAL tile only: OpenMoji's palette carries no teal, indigo or violet, so its
    amber/lime/red ink always fights a cool semantic hue. Guarded by
    `inferenceStackModel.test.ts` — extend the list only after checking the SVG fills. */
export const ACHROMATIC_EMOJI: readonly EmojiAsset[] = [
  EMOJI.cloud, // 2601: #D0CFCE
  EMOJI.database, // 1F5C4: grays
  EMOJI.gear, // 2699: #FFF, #D0CFCE, #9B9B9A
  EMOJI.plug, // 1F50C: grays
  EMOJI.server, // 1F5A5: grays
];

export function hasAchromaticInk(asset: EmojiAsset): boolean {
  return ACHROMATIC_EMOJI.includes(asset);
}

export function emojiSrc(emojiBase: string, asset: EmojiAsset): string {
  return `${emojiBase}/${asset.file}`;
}
