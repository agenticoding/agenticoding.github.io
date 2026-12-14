// Geometry and copy for InferenceStackDiagram — the two reference self-hosting
// stacks (one machine, in-house). A .ts module so the figure and its invariants
// share one source (ConceptCluster / diagramGeometryCore precedent).
//
// Shape of both scenes: a top-down flow from the caller to the machine's hardware,
// from the same layer vocabulary — hardware, runtime, protocol, security, load
// balancing. The figures are static: every claim must read with motion off, so
// nothing here carries timing.
//
// Sizing rules, so no scene can drift from the design system:
// - A tile is exactly as tall as its copy (see `tileHeight`). No authored heights.
// - Every canvas edge keeps a 16px margin: a shape flush with the viewBox clips its
//   own stroke.
// - Three stroke weights, named by role in `STACK_STROKE`.

import {
  DIAGRAM_GRID,
  DIAGRAM_HALF,
  DIAGRAM_ICON_SIZE,
  DIAGRAM_SPACE,
  DIAGRAM_STROKE,
  TILE_TYPE,
  gridUp,
} from './diagramScale.ts';
import { wrapSvgText, type DiagramTone } from './diagramTileLayout.ts';
import { EMOJI } from './emojiAssets.ts';
import type { SystemGlyph } from './SystemIcon.tsx';

export type StackDensity = 'desktop' | 'mobile';

export type StackTile = {
  x: number;
  y: number;
  width: number;
  height: number;
  tone: DiagramTone;
  title: string;
  detail?: string | readonly string[];
  /** The units the box holds, drawn as a bottom row of nested tiles. The row is part
      of the tile's height, so no caller pads a tile it divides. */
  slots?: readonly string[];
  icon?: (typeof EMOJI)[keyof typeof EMOJI];
  /** The cells are the units this box holds (the pool's devices), so each one draws a
      gear that turns with the figure's cycle: the unit does the work, not the box. The
      box itself carries no lead ink — its units are its ink. */
  slotMark?: 'device';
  /** The box IS the device that does the work (one host, no fleet): its lead mark is a
      gear, and it turns from the last stream that lands on it. The gear is the kit's
      motion mark, so a box that runs nothing draws no gear. */
  leadMark?: 'gear';
  /** `above` stacks the lead icon over the copy: the one layout that fits a
      three-replica row on a phone-width canvas. */
  iconLayout?: 'inline' | 'above';
  /** Centres the icon and the copy on the tile's axis: a narrow box left-aligned would
      leave one margin visibly wider than the other. */
  textAlign?: 'center';
  /** Monochrome house glyph, for a concept no OpenMoji asset states on both themes —
      and for every chromatic tile: OpenMoji's palette has no teal, indigo or violet
      ink, so full-colour art on a semantic hue always clashes. */
  systemIcon?: SystemGlyph;
  /** A token train is painted under this tile, and tone fills are translucent, so
      this box is filled opaque: motion never shows a line through copy. */
  opaque?: boolean;
};

export type StackLane = {
  d: string;
  tone: DiagramTone;
};

/** A nested zone: the machine boundary, or the serving namespace. A zone may be drawn
    unnamed: a band that request lanes cross has no room for a caption, and a name a lane
    cuts is worse than no name. */
export type StackRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: { text: string; x: number; y: number };
};

/** Free text: lane labels and annotations. One mechanism, so anchors are explicit. */
export type StackNote = {
  text: string;
  x: number;
  y: number;
  anchor?: 'start' | 'middle' | 'end';
};

export type StackScene = {
  width: number;
  height: number;
  regions: readonly StackRegion[];
  lanes: readonly StackLane[];
  tiles: readonly StackTile[];
  notes: readonly StackNote[];
  /** Cache stores that sit beside the fleet. They are kit tiles, but not row members:
      no row can hold a store without moving the replica columns, and a row of one store
      would sit off the canvas axis. */
  stores: readonly StackTile[];
};

const G = DIAGRAM_GRID;

/** Canvas margin on all four edges — a shape on the viewBox edge loses half its stroke. */
const MARGIN = G * 2;

/** The stack band: the widest row of either figure (the caller row, the namespace, the
    machine), one canvas margin from either edge. The spine is the band's axis, so the
    canvas axis too. */
const BAND_WIDTH = G * 104;
const CANVAS_WIDTH = MARGIN * 2 + BAND_WIDTH;

/** A caller column: the in-house row's cell, and the personal figure's one caller. */
const COLUMN_WIDTH = G * 32;

/** One stage box: the in-house gateway and router, and the personal runtime. */
const STAGE_WIDTH = G * 45;

/** Three weights for three roles. Values stay in `diagramScale.ts`; the tile kit
    draws its own divider at `STACK_STROKE.rule`. A boundary and a flow arrow share
    the structural weight, so the figure never carries more than three. */
export const STACK_STROKE = {
  rule: DIAGRAM_STROKE.thin,
  surface: DIAGRAM_STROKE.default,
  boundary: DIAGRAM_STROKE.connector,
} as const;

/** Air a head keeps from the edge it lands on. Every lane here ends on a box's edge and
    the box strokes its frame centred there, so a tip ON the edge paints over the frame's
    inner half — read as the arrow entering the tile. The head is drawn in user units
    (`markerAttrs`), so this inset also holds in user units: `surface` renders 1.5 CSS px
    at every viewport (`vectorEffect`), 0.75 CSS px inside the edge, which is 0.88 user
    units at the phone's 0.856 user→px scale; 2 keeps a hairline of air at both
    densities. */
export const STACK_TIP_INSET = 2;

// Rich-tile anatomy, read from the same named steps the tile kit lays out with, so a
// scene can size a tile without rendering it: title baseline, divider, first detail
// line, 16px per further line. Rich titles are clamped to one line by the kit, so
// only the detail count changes a box.
const TILE_PAD = DIAGRAM_SPACE.tilePadding;
/** The tier the kit draws for a lead icon. Exported so the figure hands the kit the
    size its own geometry reserves; `tileHeight()` and the render then cannot drift.
    Secondary (24) is the kit's rich-tile default; the owner read tertiary (16) as too
    small in the rendered tile. */
export const STACK_ICON_SIZE = DIAGRAM_ICON_SIZE.secondary;
const TITLE_LEAD = DIAGRAM_SPACE.titleLead;
const DIVIDER_LEAD = DIAGRAM_SPACE.dividerLead;
const DETAIL_LEAD = DIAGRAM_SPACE.detailGap;
const DETAIL_LINE = DIAGRAM_SPACE.detailLineGap;
const DESCENT = DIAGRAM_HALF;

/** The kit's own wrapping decides the line count, so geometry cannot disagree with render. */
function copyLines(
  detail: StackTile['detail'],
  textWidth: number,
  maxLines: number
): number {
  if (!detail) return 0;
  const entries = typeof detail === 'string' ? [detail] : detail;
  return entries.reduce(
    (lines, entry) =>
      lines + wrapSvgText(entry, textWidth, TILE_TYPE.detail, maxLines).length,
    0
  );
}

/** A tile is exactly as tall as its copy: lead + lines + descent + padding, snapped up. */
function tileHeight(
  width: number,
  detail: StackTile['detail'],
  iconLayout: StackTile['iconLayout'],
  slots: StackTile['slots']
): number {
  const inline = iconLayout !== 'above';
  const textWidth =
    width -
    TILE_PAD * 2 -
    (inline ? STACK_ICON_SIZE + DIAGRAM_SPACE.iconGap : 0);
  const lines = copyLines(
    detail,
    textWidth,
    inline ? 2 : Number.MAX_SAFE_INTEGER
  );
  const lead = inline
    ? TITLE_LEAD + DIVIDER_LEAD + DETAIL_LEAD
    : STACK_ICON_SIZE +
      DIAGRAM_SPACE.stackIconGap +
      DIAGRAM_SPACE.stackCap +
      DIAGRAM_SPACE.stackLead;
  const body = lines === 0 ? 0 : DETAIL_LINE * (lines - 1);
  const row = slots?.length ? DIAGRAM_SPACE.slotRow : 0;
  // A stacked heading hangs its block from the tile's own top inset and still needs the
  // inset under its last line, so the pad is spent twice. An inline heading measures
  // from the title's cap, which already starts at the pad: one pad there, at the foot.
  const pads = inline ? TILE_PAD : TILE_PAD * 2;
  return gridUp(lead + body + row + DESCENT + pads);
}

type TileSeed = Omit<StackTile, 'height'>;

function tile(seed: TileSeed): StackTile {
  return {
    ...seed,
    height: tileHeight(seed.width, seed.detail, seed.iconLayout, seed.slots),
  };
}

// ── Personal: one machine, one process, one boundary ───────────────────────────

/** One caller, one process, one device: ONE column, so every box shares a width and an
    edge. The column is the in-house stage width; the canvas is that column plus the
    machine's 16px insets and the canvas margins. No proxy: a single runtime binds
    loopback, so nothing off-host can reach it — a TLS front or a network overlay is a
    remote-access variant, not a layer of this stack. */
export function personalScene(density: StackDensity): StackScene {
  const desktop = density === 'desktop';
  // 424 = 16 margin + 16 region inset + 360 column + 16 + 16; the phone keeps 360.
  const width = desktop ? G * 53 : G * 45;
  const spineX = width / 2;
  const columnWidth = desktop ? STAGE_WIDTH : G * 37;
  // The caller's hop is 72 tall (this gap plus the machine's 40px label band); the
  // process→device hop is 72 too, because it carries the whole call's units — three
  // chips need 66 of route before the arrow's head. Equal hops, equal payload: geometry
  // and the stream cannot disagree.
  const callerGap = G * 4;
  const deviceGap = G * 9;
  const column = (seed: Omit<TileSeed, 'x' | 'width' | 'height'>) =>
    tile({ ...seed, x: spineX - columnWidth / 2, width: columnWidth });
  const caller = column({
    y: MARGIN,
    tone: 'neutral',
    // The same caller box the in-house phone draws: the client applications themselves.
    // A launcher grid, because the box names software (browser, CLI, agents), not the
    // hardware it happens to run on.
    systemIcon: 'apps',
    title: 'Clients',
    detail: 'browser · CLI · agents',
  });
  // The region is the machine: it wraps the process AND the device it runs on, so one
  // boundary holds what one host holds. 40px label band above, 16px floor below.
  const regionTop = caller.y + caller.height + callerGap;
  const runtime = column({
    y: regionTop + G * 5,
    tone: 'violet',
    // What this process holds: the model's layers. A house glyph, because the tile is
    // violet and OpenMoji has no violet ink, and because a second gear would claim a
    // second machine does the work.
    systemIcon: 'layers',
    title: 'Runtime + model',
    detail: ['Ollama · llama.cpp', 'quantized GGUF'],
  });
  const hardware = column({
    y: runtime.y + runtime.height + deviceGap,
    tone: 'neutral',
    // The device the process runs on, and the only box in either figure that does work:
    // its gear turns once the call has settled into it. A neutral tile may carry the
    // colour server art, but the gear is the mark that says WHICH device is working.
    leadMark: 'gear',
    title: 'Hardware',
    detail: 'one GPU or CPU',
  });
  const regionHeight = hardware.y + hardware.height + G * 2 - regionTop;
  return {
    width,
    height: regionTop + regionHeight + MARGIN,
    stores: [],
    regions: [
      {
        x: MARGIN,
        y: regionTop,
        width: width - MARGIN * 2,
        height: regionHeight,
        label: {
          // Bound + address: the in-house label's boundary + enforcement. The caption
          // must end left of the spine, because the lane drops through its band; the
          // phone's column leaves room for the address only.
          text: desktop ? 'machine · 127.0.0.1' : '127.0.0.1 only',
          x: MARGIN + G * 2,
          y: regionTop + G * 2,
        },
      },
    ],
    lanes: [
      {
        d: `M ${spineX} ${caller.y + caller.height} V ${runtime.y}`,
        tone: 'neutral',
      },
      // The process is bound to the device under it: a column, not a route.
      {
        d: `M ${spineX} ${runtime.y + runtime.height} V ${hardware.y}`,
        tone: 'neutral',
      },
    ],
    tiles: [caller, runtime, hardware],
    notes: [
      // The protocol layer, on the one hop that carries it. It ends left of the spine
      // because the request's chips ride one berth EAST of it: a label on the east
      // side would be a caption under the stream.
      {
        text: 'OpenAI API + SSE',
        x: spineX - G * 2,
        y: caller.y + caller.height + G * 2.5,
        anchor: 'end',
      },
    ],
  };
}

/** The personal flow anchors. Read from the built scene, so a re-layout moves the trains
    with the boxes and no route can drift from the edges it joins. `tiles` order is
    pinned by the figure's own test: caller, process, device. */
export function personalFlow(density: StackDensity) {
  const scene = personalScene(density);
  const [caller, runtime, hardware] = scene.tiles;
  return {
    spineX: scene.width / 2,
    callerBottom: caller.y + caller.height,
    runtimeTop: runtime.y,
    runtimeBottom: runtime.y + runtime.height,
    hardwareTop: hardware.y,
  };
}

// ── In-house: clients, gateway, one service, a pool ───────────────────────────

/** The corporate figure's two decisions, kept apart because they answer different
    questions: the router decides *which replica* serves a call, the cache strategy
    decides *where the state lives*. Any pair is a deployment, so choosing a cache
    story never replaces the routing story. */
export type RoutingPolicy = 'affinity' | 'roundrobin';
export type CacheMove = 'local' | 'transfer' | 'tier';
export type StackConfig = { routing: RoutingPolicy; cache: CacheMove };

/** One chip per axis. The rails own the labels; a config owns the picture. */
export const ROUTING = {
  affinity: { chip: 'Affinity' },
  roundrobin: { chip: 'Round-robin' },
} as const satisfies Record<RoutingPolicy, { chip: string }>;

export const CACHE_MOVES = {
  local: { chip: 'Pod-local' },
  transfer: { chip: 'Transfer' },
  tier: { chip: 'Shared tier' },
} as const satisfies Record<CacheMove, { chip: string }>;

/** One stable key for the six deployments, so the copy table and a test loop cannot
    drift: the key is the pair, never a fourth name for it. */
export type ConfigKey = `${RoutingPolicy}:${CacheMove}`;
export const configKey = (config: StackConfig): ConfigKey =>
  `${config.routing}:${config.cache}`;

/** One tile of the pool row: what a deployment puts under the replicas. An
    accelerator tile is a machine whose cells are its devices. */
export type StackPoolTile = {
  title: string;
  /** The band's one line of copy: the fleet's device shape, or why it needs one. */
  detail: string;
  /** Band units, gutters excluded: the row's widths plus its gutters fill `BAND_WIDTH`. */
  width: number;
  /** One label per unit, left to right: the device a replica claims. */
  slots: readonly string[];
};

export type StackSpec = {
  sentence: string;
  /** What the load balancer does — the routing policy, in the tile. */
  loadBalance: string;
  /** The device one replica claims. The replicas print it and the pool divides into
      the same units, so the two rows cannot disagree. */
  podDevice: string;
  /** How this deployment divides the pool at desktop. */
  pool: readonly StackPoolTile[];
  /** The phone's one-tile summary of the same architecture. */
  poolMobile: string;
  /** The cache state each replica carries, zipped with the pod row. It lives on the
      tile, not in the band above it: that band belongs to the zone label. */
  podStates: readonly string[];
};

/** The caller row and the replica row share three columns, so a request's path is
    vertical wherever the router lets it be. The grid insets 16px inside the band, so
    the outer replicas keep a margin from the namespace wall they sit in. */
const COLUMNS = [G * 4, G * 38, G * 72] as const;
const COLUMN_CENTERS = COLUMNS.map((x) => x + COLUMN_WIDTH / 2);

const SPINE_X = MARGIN + BAND_WIDTH / 2;

/** The three traffic shapes the book covers: a person in a browser, a service with
    a key, an agent in a loop. */
const CALLERS = [
  { icon: EMOJI.computer, title: 'Browser', detail: 'chat · streaming' },
  { icon: EMOJI.tools, title: 'CLI + SDK', detail: 'scripts · services' },
  { icon: EMOJI.agent, title: 'Agents', detail: 'tool calls · batch' },
] as const;

const CLIENT_ROW: readonly StackTile[] = CALLERS.map((caller, index) =>
  tile({
    x: COLUMNS[index],
    y: MARGIN,
    width: COLUMN_WIDTH,
    tone: 'neutral',
    ...caller,
  })
);
/** Every caller tile carries one detail line, so the row has one height. */
const CLIENT_BOTTOM = CLIENT_ROW[0].y + CLIENT_ROW[0].height;

/** Row anchors and canvas height per density. The desktop gives the caller hop a
    tall band — three lanes merge there and its label must clear them — so every row
    below sits 32px lower than on the phone, where one tile per row needs one lane's
    height. */
const ROWS = {
  desktop: {
    gateway: G * 19,
    loadBalance: G * 34,
    // The hop from the balancer down to the zone wall: the trunk alone, no bus (the
    // fan's bus lives inside the zone). 48 is one lane's berth plus its chip.
    zoneEntry: G * 6,
    // 48px of label band, a 40px bus drop, the 88px replica row, and a 16px floor:
    // the cache lane between replicas runs in the floor, never in the band.
    namespaceHeight: G * 24,
    // The replicas' top edge, one bus drop below the label band. A request's chips ride
    // ABOVE the bus — below it a chip must cross an arm, because the bus splits at the
    // trunk — so the band holds the caption, then a chip's berth and half a chip, then
    // the bus, then the drop onto the replicas.
    podLead: G * 11,
    // The pool bar closes the canvas: 688 + 104 (title, detail, device row) + one
    // 16px margin. The 104px above it is the fabric seam, where the cache store sits.
    pool: G * 86,
    height: G * 101,
  },
  mobile: {
    gateway: G * 15,
    loadBalance: G * 30,
    // One lane per hop: the phone has no bus to clear, so the wall sits 32 below the
    // box it follows.
    zoneEntry: G * 4,
    // The 40px band above the replicas carries the fan's three arms, the 120px replica
    // row (icon over title over three lines), and its 16px floor.
    namespaceHeight: G * 22,
    // The replicas' top edge, one fan arm below the wall. The phone's zone keeps no
    // caption: three request lanes cross that band, so a name there would be cut, and
    // the arms own the band instead (see `mobileNamespace`).
    podLead: G * 5,
    // The pool bar closes the canvas: 672 + 104 (title, detail, device row) + one 16px
    // margin. The 168px above it is the phone's fabric seam: the three device drops, and
    // the tier's store — a glyph over its title and one line per medium, 120 tall — with
    // 32px of lane below the replicas and 16px above the pool. A chip is the same size
    // whatever the mode, and a narrower seam cannot hold a store with a mark and its
    // media (see `tierStore`).
    pool: G * 84,
    height: G * 99,
  },
} as const;

/** The merge runs this far above the gateway. The band holds a chip's lane BELOW the
    runs (a train rides beside its line, never on it) and the hop's label ABOVE them,
    so it needs `STACK_LANE_BERTH + half a chip` of clearance to the gateway's top edge
    on the bottom half and the label's ascent on the top half. 32 = one lane plus a
    3px gutter; at 24 the lane's last chip tucks under the gateway's top border. */
const CLIENT_BUS_LIFT = G * 4;

/** The three caller lanes land this far either side of the spine: far enough apart
    to read as three callers, inside the gateway's top edge. */
const GATEWAY_ENTRY_SPREAD = G * 10;

const KV_TIER = 'KV tier';

/** The tier's media are alternatives, not parts of one store: node DRAM, local NVMe, or a
    cluster store. One string is the source; the phone splits it onto one line per medium
    because its window cannot hold the separators (see `tierStore`). */
const TIER_MEDIA = 'DRAM · NVMe · Redis';

const DEVICE_LABELS = {
  gpu: ['GPU 0', 'GPU 1', 'GPU 2'],
  slice: ['slice 1', 'slice 2', 'slice 3'],
} as const;

const POOL_DETAILS = {
  gpu: 'GPU Operator · MIG · server-class accelerators',
  slice: 'GPU Operator · 1 card · 3 MIG slices',
} as const;

/** A peer move needs a device the whole fabric reaches: a MIG instance cannot be a peer
    of another instance, so a fleet that crosses blocks runs whole GPUs in both routings.
    The interconnect, not the cache, is what decides the device shape. */
const PEER_DETAIL = 'GPU Operator · whole GPUs · NVLink or RDMA';

/** The row is the fleet's partition. It answers the routing axis and nothing else: the
    cache axis decides where blocks live, never how many devices serve them, so every
    cache move keeps the same band (a peer fleet only needs whole devices). One box,
    because a second cannot sit on the replica columns: a 1-device box needs 288 and a
    2-device box on the grid needs 560, and 288 + 560 > 832. Three equal units is what
    lets a device drop land on its own device (page gpu-pool-affinity). */
function poolFor(config: StackConfig): readonly StackPoolTile[] {
  const device = config.routing === 'affinity' ? 'gpu' : 'slice';
  return [
    {
      title: 'Accelerator pool',
      detail: config.cache === 'transfer' ? PEER_DETAIL : POOL_DETAILS[device],
      width: BAND_WIDTH,
      slots: DEVICE_LABELS[device],
    },
  ];
}

/** What the replicas show in a peer deployment: a handoff copies, so the destination's
    VRAM holds the prompt's blocks and the source keeps them as its own prefix cache — the
    two ends both state A. No replica carries a role word, because a role is chosen per
    call and lives in no pool (vLLM's P2P tier: symmetric peers, "no fixed
    prefiller/decoder processes"). Round-robin's third caller keeps its own prompt, so its
    replica states a different conversation. */
function peerStates({ routing }: StackConfig): readonly string[] {
  return routing === 'roundrobin'
    ? ['cache A', 'cache A', 'cache B']
    : ['cache A', 'cache A', 'empty'];
}

/** Whole devices whenever a replica holds a resident prefix or crosses blocks; a slice
    only for a fleet that keeps nothing (see `PEER_DETAIL` for the peer constraint). */
function podDeviceFor({ routing, cache }: StackConfig): string {
  return routing === 'affinity' || cache === 'transfer' ? '1 GPU' : 'MIG 1g';
}

function podStatesFor(config: StackConfig): readonly string[] {
  const { routing, cache } = config;
  if (cache === 'transfer') return peerStates(config);
  if (routing === 'roundrobin')
    return cache === 'tier'
      ? ['tiered', 'tiered', 'tiered']
      : ['no state', 'no state', 'no state'];
  return ['cache A', 'empty', 'cache B'];
}

function mobilePoolFor({ routing, cache }: StackConfig): string {
  if (cache === 'transfer') return 'GPU Operator · whole GPUs · NVLink';
  if (routing === 'roundrobin')
    return cache === 'tier'
      ? '1 card · 3 slices · KV tier'
      : '1 card · 3 MIG slices';
  return cache === 'tier' ? 'GPU Operator · KV tier' : 'GPU Operator · MIG';
}

function spec(sentence: string, config: StackConfig): StackSpec {
  return {
    sentence,
    loadBalance: `${config.routing === 'affinity' ? 'prefix-aware' : 'round-robin'} · N replicas`,
    podDevice: podDeviceFor(config),
    pool: poolFor(config),
    poolMobile: mobilePoolFor(config),
    podStates: podStatesFor(config),
  };
}

/** The six deployments. A sentence explains the pair, never one axis alone. */
export const STACK_CONFIGS: Record<ConfigKey, StackSpec> = {
  'affinity:local': spec(
    'Chat and agent turns reuse their prefix, so the router keeps each conversation on the replica that holds its cache.',
    { routing: 'affinity', cache: 'local' }
  ),
  'affinity:transfer': spec(
    "Chat outgrows one replica: the prefix stays on it, and blocks cross NVLink or RDMA into a peer's cache for the decode.",
    { routing: 'affinity', cache: 'transfer' }
  ),
  'affinity:tier': spec(
    'Affinity first: a turn that lands cold loads its blocks from the shared tier instead of recomputing the prefix.',
    { routing: 'affinity', cache: 'tier' }
  ),
  'roundrobin:local': spec(
    'Stateless calls — embeddings, classifiers, rerankers, one-shot prompts. No cache to hold, so one card carries three slices.',
    { routing: 'roundrobin', cache: 'local' }
  ),
  'roundrobin:transfer': spec(
    'Roles are per call, not per pool: one worker prefills, a peer generates, and blocks cross NVLink or RDMA between them.',
    { routing: 'roundrobin', cache: 'transfer' }
  ),
  'roundrobin:tier': spec(
    'No replica keeps a cache: every turn is cold, so blocks come from the shared tier and the router spreads calls evenly.',
    { routing: 'roundrobin', cache: 'tier' }
  ),
};

export const DEFAULT_CONFIG: StackConfig = {
  routing: 'affinity',
  cache: 'local',
};

export function stackSpec(config: StackConfig): StackSpec {
  return STACK_CONFIGS[configKey(config)];
}

export function corporateScene(
  density: StackDensity,
  config: StackConfig = DEFAULT_CONFIG
): StackScene {
  return density === 'desktop'
    ? corporateDesktop(config)
    : corporateMobile(config);
}

/** The shared tier is one store beside the fleet, never a fourth box in the pool row:
    four boxes cannot land on three replica columns (page gpu-pool-affinity). It is a kit
    tile standing in the window the first two device drops leave, with 16px of air above
    and below it instead of reading as the machine's header. The window's width decides
    its anatomy: the desktop's 240 carries a glyph and the media line, the phone's 88 a
    title (page phone-flow-arms). */
export function tierStore(
  density: StackDensity = 'desktop',
  anchors: StackAnchors = DESKTOP_ANCHORS
): StackTile {
  const mobile = density === 'mobile';
  // The window is the pitch between two device drops, minus the air each drop needs: the
  // desktop has 272 - 32 = 240, i.e. a glyph beside a title and one line of media. The
  // phone has 104 - 16 = 88, so it stacks the mark over the copy, centres it, and sets
  // the media one per line — a binding drop is a column the store cannot cross (page
  // phone-flow-arms).
  const width = mobile ? G * 11 : G * 30;
  const [west, east] = mobile
    ? [MOBILE_POD_CENTERS[0], MOBILE_POD_CENTERS[1]]
    : [COLUMN_CENTERS[0], COLUMN_CENTERS[1]];
  return tile({
    x: (west + east) / 2 - width / 2,
    y: anchors.namespaceTop + ROWS[density].namespaceHeight + G * 2,
    width,
    tone: 'violet',
    systemIcon: 'store',
    detail: mobile ? TIER_MEDIA.split(' · ') : TIER_MEDIA,
    ...(mobile
      ? { iconLayout: 'above' as const, textAlign: 'center' as const }
      : {}),
    title: KV_TIER,
  });
}

/** The tier's fetch: from the store's top edge into the replica it fills. It leaves the
    store's own span 24px in from its east edge, so the lane reads as attached to the
    store and never rides that replica's binding drop. One builder for both densities. */
function tierLane(store: StackTile, podBottom: number): string {
  return `M ${store.x + store.width - G * 3} ${store.y} V ${podBottom}`;
}

/** The desktop's cache path: the tier lane rises from the store into the replica the
    tier fills. One string serves the arrow and the block train. */
export function cacheLane(
  config: StackConfig,
  density: StackDensity
): string | undefined {
  if (config.cache !== 'tier' || density !== 'desktop') return undefined;
  return tierLane(tierStore(), POD_BOTTOM);
}

/** The stage boxes are sized by their copy, so the flow anchors read their edges
    instead of restating the heights. */
const STAGE = {
  desktop: stageTiles('desktop', DEFAULT_CONFIG),
  mobile: stageTiles('mobile', DEFAULT_CONFIG),
} as const;

/** Row anchors derived from the stage boxes: the fan is one band tall, and a region
    label owns the first 40px inside its zone. */
function stackAnchors(density: StackDensity) {
  const [gateway, loadBalance] = STAGE[density];
  const lbBottom = loadBalance.y + loadBalance.height;
  const namespaceTop = lbBottom + ROWS[density].zoneEntry;
  return {
    gatewayTop: gateway.y,
    gatewayBottom: gateway.y + gateway.height,
    lbTop: loadBalance.y,
    lbBottom,
    namespaceTop,
    /** The fan's bus, inside the zone below its label band: the one row where arms can
        spread without cutting the zone's caption, and far enough below the caption for
        the chips that ride above it (berth 20 + half a chip 9). */
    fanBusY: namespaceTop + G * 7,
    podTop: namespaceTop + ROWS[density].podLead,
    pool: ROWS[density].pool,
  };
}

type StackAnchors = ReturnType<typeof stackAnchors>;

const DESKTOP_ANCHORS = stackAnchors('desktop');

/** The replica row's box, built from the shared copy: a cache block leaves and
    enters a replica on its bottom edge. */
const DESKTOP_POD_ROW = podTiles(
  COLUMNS,
  DESKTOP_ANCHORS.podTop,
  COLUMN_WIDTH,
  DEFAULT_CONFIG
);
const POD_BOTTOM = DESKTOP_POD_ROW[0].y + DESKTOP_POD_ROW[0].height;

/** Desktop flow anchors; `inferenceStackMotion.ts` builds its train routes from
    these, so geometry and motion cannot drift apart. */
export const CORPORATE_FLOW = {
  spineX: SPINE_X,
  /** A caller sits above the replica the router may pick, so the hop is vertical
      whenever the policy keeps it on a column. */
  clientCenters: COLUMN_CENTERS,
  clientBottom: CLIENT_BOTTOM,
  clientBusY: ROWS.desktop.gateway - CLIENT_BUS_LIFT,
  gatewayEntries: [
    SPINE_X - GATEWAY_ENTRY_SPREAD,
    SPINE_X,
    SPINE_X + GATEWAY_ENTRY_SPREAD,
  ],
  gatewayTop: DESKTOP_ANCHORS.gatewayTop,
  /** The jog to the spine must be FULLY covered by the gateway box, because the tile is
      the only thing that can hide it: a token is a box, not a line, so a jog near an edge
      leaks half a token into the gap below. Mid-tile clears both edges by ~44px. */
  gatewayJogY: (DESKTOP_ANCHORS.gatewayTop + DESKTOP_ANCHORS.gatewayBottom) / 2,
  /** The load balancer's bottom edge: where routing starts. */
  routeTop: DESKTOP_ANCHORS.lbBottom,
  /** The fan's bus, inside the zone: a request leaves the spine here and takes the arm
      the router chose. */
  fanBusY: DESKTOP_ANCHORS.fanBusY,
  /** The pods' region wall, which the trunk to the bus crosses. */
  namespaceTop: DESKTOP_ANCHORS.namespaceTop,
  podTop: DESKTOP_ANCHORS.podTop,
  podBottom: POD_BOTTOM,
  podCenters: COLUMN_CENTERS,
  /** The fabric seam's centre line, below the zone wall and above the pool row: a cache
      move between two pools runs here, where no device drop is beside it. */
  moveRunY: DESKTOP_ANCHORS.namespaceTop + ROWS.desktop.namespaceHeight + G * 6,
  /** The pool row's top edge: the last band, and the only one a mode divides. */
  pool: DESKTOP_ANCHORS.pool,
} as const;

/** The drop that binds a replica to the device under it: from the replica's bottom
    edge, down its own column, onto the machine boundary. The head lands on the pool
    box's top edge; the unit tile directly below that column is the device. It stays a
    pure vertical because a binding is a column, not a route: an elbow here would read as
    traffic between two devices. */
export function bindingRoute(replica: number): string {
  return `M ${COLUMN_CENTERS[replica]} ${POD_BOTTOM} V ${ROWS.desktop.pool}`;
}

/** Every deployment binds its replicas to the devices under them: the pool row keeps
    three cells on the replica columns in every cell of the matrix, so a drop is always
    a straight vertical and a chip always fits beside it (page gpu-pool-affinity). */
function bindingDrops(): StackLane[] {
  return COLUMN_CENTERS.map((_, replica) => ({
    d: bindingRoute(replica),
    tone: 'neutral' as DiagramTone,
  }));
}

const MOBILE_PODS = [G * 4, G * 17, G * 30] as const;
const MOBILE_POD_CENTERS = MOBILE_PODS.map((podX) => podX + G * 5.5);

function corporateDesktop(config: StackConfig): StackScene {
  const anchors = stackAnchors('desktop');
  const layer = cacheLayer(config);
  return {
    width: CANVAS_WIDTH,
    height: ROWS.desktop.height,
    regions: [desktopNamespace(anchors)],
    lanes: [...desktopLanes(anchors), ...layer.lanes],
    stores: config.cache === 'tier' ? [tierStore()] : [],
    tiles: [
      ...CLIENT_ROW,
      ...stageTiles('desktop', config),
      ...podTiles(COLUMNS, anchors.podTop, COLUMN_WIDTH, config),
      ...poolRow('desktop', anchors.pool, config),
    ],
    notes: desktopNotes(anchors),
  };
}

function corporateMobile(config: StackConfig): StackScene {
  const anchors = stackAnchors('mobile');
  const clients = mobileClients();
  const pods = podTiles(MOBILE_PODS, anchors.podTop, G * 11, config, 'above');
  const podBottom = pods[0].y + pods[0].height;
  const store = tierStore('mobile', anchors);
  return {
    width: G * 45,
    height: ROWS.mobile.height,
    regions: [mobileNamespace(anchors)],
    lanes: [
      ...mobileLanes(anchors, clients[0].y + clients[0].height),
      // Every replica is bound to the device under it, in every deployment: the phone
      // draws the same three drops as the desktop, on the same columns. The tier's
      // store stands BETWEEN two of them rather than across all three, because a
      // binding is a column and no tile may hide it.
      ...MOBILE_POD_CENTERS.map((centre) => ({
        d: `M ${centre} ${podBottom} V ${anchors.pool}`,
        tone: 'neutral' as DiagramTone,
      })),
      ...mobileMoveLane(config, anchors, store, podBottom),
    ],
    // The phone pays for the seam in every mode, so a store can stand in it without
    // moving the frame when the chips change (see `ROWS.mobile.pool`).
    stores: config.cache === 'tier' ? [store] : [],
    tiles: [
      ...clients,
      ...stageTiles('mobile', config),
      ...pods,
      ...poolRow('mobile', anchors.pool, config),
    ],
    notes: mobileNotes(anchors),
  };
}

type ModeLayer = { lanes: StackLane[] };

/** Ink a cache move adds on top of the desktop skeleton: the device drops every
    deployment draws, plus the one path the move claims. The store names itself, so the
    tier adds no lane label. The phone builds its own move ink in `mobileMoveLane`. */
function cacheLayer(config: StackConfig): ModeLayer {
  const lane = cacheLane(config, 'desktop');
  return {
    lanes: [
      ...bindingDrops(),
      ...(lane ? [{ d: lane, tone: 'violet' as const }] : []),
    ],
  };
}

/** Gateway → load balancer: the two boxes every request crosses once. One builder
    for both densities, so the stage order can never differ between them. */
function stageTiles(density: StackDensity, config: StackConfig): StackTile[] {
  const desktop = density === 'desktop';
  const x = desktop ? SPINE_X - STAGE_WIDTH / 2 : G * 4;
  const width = desktop ? STAGE_WIDTH : G * 37;
  return [
    tile({
      x,
      y: ROWS[density].gateway,
      width,
      // Infrastructure, like the router below it: indigo means knowledge/data, which
      // this box does not represent. One hue for the whole protocol layer.
      tone: 'cyan',
      // One door, and it checks who is calling before the fleet sees the request. A
      // house glyph, because the OpenMoji lock is amber and cyan has no amber in it.
      systemIcon: 'key',
      title: 'Gateway',
      detail: ['SSO · virtual keys · rate limits', 'routing · audit log'],
      // Every request train crosses this box.
      opaque: true,
    }),
    tile({
      x,
      y: ROWS[density].loadBalance,
      width,
      tone: 'cyan',
      // Traffic split across replicas is a fan, not a queue. No OpenMoji glyph says
      // that in ink a dark tile can carry, so this is a house system glyph.
      systemIcon: 'split',
      title: 'Load balance',
      detail: stackSpec(config).loadBalance,
      // Every request train crosses this box.
      opaque: true,
    }),
  ];
}

/** The phone keeps one caller tile: it stacks one tile per row, so it has no room
    for a merge, and its mode sentences carry the routing story. The same box the
    personal figure draws, so the two sizes cannot wear two marks for one concept. */
function mobileClients(): StackTile[] {
  return [
    tile({
      x: G * 4,
      y: MARGIN,
      width: G * 37,
      tone: 'neutral',
      systemIcon: 'apps',
      title: 'Clients',
      detail: 'browser · CLI · agents',
    }),
  ];
}

/** The pool row is the fleet's partition: each box is a machine whose cells are its
    devices, each a nested tile with a gear that turns. The row's division comes from
    the deployment spec, so the copy and the drawn units cannot disagree. */
function poolRow(
  density: StackDensity,
  y: number,
  config: StackConfig
): StackTile[] {
  const spec = stackSpec(config);
  if (density === 'mobile')
    return [
      tile({
        x: MARGIN,
        y,
        width: G * 41,
        tone: 'neutral',
        title: 'Accelerator pool',
        detail: spec.poolMobile,
        // The same three devices the desktop draws, on the same replica columns: the
        // phone cannot show a split it does not draw. No unit mark here: the mark is the
        // gear that turns with the trains, and the phone carries none — the 24px it
        // reserves is the room "slice 1" needs in an 88px cell.
        slots: spec.pool[0].slots,
      }),
    ];
  let x = MARGIN;
  return spec.pool.map((cell) => {
    const box = tile({
      x,
      y,
      width: cell.width,
      tone: 'neutral',
      slotMark: 'device',
      title: cell.title,
      detail: cell.detail,
      slots: cell.slots,
    });
    x += cell.width + G * 2;
    return box;
  });
}

function desktopNamespace(anchors: StackAnchors): StackRegion {
  return {
    x: MARGIN,
    y: anchors.namespaceTop,
    width: BAND_WIDTH,
    height: ROWS.desktop.namespaceHeight,
    label: {
      // The caption ends left of the spine, because the trunk to the fan's bus drops
      // through the band on the spine: a wider label would sit under the request lane.
      // It sits high in its band, so the chips that ride above the bus pass under it.
      text: 'namespace · NetworkPolicy: gateway + monitoring',
      x: MARGIN + G * 2,
      y: anchors.namespaceTop + G * 2,
    },
  };
}

function desktopLanes(anchors: StackAnchors): StackLane[] {
  const cx = SPINE_X;
  return [
    ...clientLanes(),
    {
      d: `M ${cx} ${anchors.gatewayBottom} V ${anchors.lbTop}`,
      tone: 'neutral',
    },
    ...fanOut(cx, COLUMN_CENTERS, {
      startY: anchors.lbBottom,
      busY: anchors.fanBusY,
      endY: anchors.podTop,
    }),
    // No trunk from the zone to the pool: every replica's own drop is that link, and a
    // trunk on the spine would draw a second head on Pod 2's column — in tier, whose
    // cells sit 170px off the replicas, it would read as a binding into GPU 0.
  ];
}

/** The first hop: three callers merging into the gateway's top edge. Its
    horizontals run in the hop's band, so the protocol label above them stays
    clear. */
function clientLanes(): StackLane[] {
  const { clientBusY, clientBottom, gatewayEntries, gatewayTop } =
    CORPORATE_FLOW;
  return gatewayEntries.map((entry, index) => {
    const start = COLUMN_CENTERS[index];
    return {
      d:
        entry === start
          ? `M ${start} ${clientBottom} V ${gatewayTop}`
          : `M ${start} ${clientBottom} V ${clientBusY} H ${entry} V ${gatewayTop}`,
      tone: 'neutral',
    };
  });
}

function desktopNotes(anchors: StackAnchors): StackNote[] {
  const cx = SPINE_X;
  return [
    // TLS ends on this hop, so the label names the hop, above the merge runs.
    {
      text: 'HTTPS — TLS ends here',
      x: cx + G * 2,
      y: anchors.gatewayTop - G * 5,
      anchor: 'start',
    },
    {
      text: 'OpenAI API + SSE',
      x: cx + G * 2,
      y: anchors.lbTop - G * 2,
      anchor: 'start',
    },
  ];
}

function mobileNamespace(anchors: StackAnchors): StackRegion {
  return {
    x: MARGIN,
    y: anchors.namespaceTop,
    // 40px band for the fan's three arms, the 120px replica row, and a 16px floor: the
    // four lines a phone replica prints (glyph, title, device, state) own the row.
    // No caption: the arms cross every column a name wide enough to say "serving
    // namespace" would span, and a request lane through a name reads as text painted on
    // the arrow. The desktop names the zone; the page's prose carries the policy claim.
    width: G * 41,
    height: ROWS.mobile.namespaceHeight,
  };
}

function mobileLanes(anchors: StackAnchors, clientBottom: number): StackLane[] {
  const cx = G * 22.5;
  return [
    { d: `M ${cx} ${clientBottom} V ${anchors.gatewayTop}`, tone: 'neutral' },
    // A phone hop is one lane tall: the gateway's box ends 32px above the router.
    {
      d: `M ${cx} ${anchors.gatewayBottom} V ${anchors.lbTop}`,
      tone: 'neutral',
    },
    // The bus sits 16 below the router, so each arm keeps 40 of travel through the
    // zone's uncaptioned band and lands on the replica it was routed to.
    ...fanOut(cx, MOBILE_POD_CENTERS, {
      startY: anchors.lbBottom,
      busY: anchors.lbBottom + G * 2,
      endY: anchors.podTop,
    }),
    // No trunk from the zone to the pool: the devices sit one band below the replicas
    // on the same three columns, and a trunk through the seam would cut the store the
    // tier draws there. The vertical alignment is the binding (page gpu-pool-affinity).
  ];
}

/** The phone's cache-move ink. The phone carries no trains, so the path a block takes is
    drawn as a lane: the desktop's equivalents are the tier lane and the block train. */
function mobileMoveLane(
  config: StackConfig,
  anchors: StackAnchors,
  store: StackTile,
  podBottom: number
): StackLane[] {
  const [west, peer] = [MOBILE_POD_CENTERS[0], MOBILE_POD_CENTERS[1]];
  // The route clears the binding drops on both replica columns, so the block never
  // reads as riding a device drop (same rule as the desktop's move ports).
  const clearance = G * 2;
  if (config.cache === 'transfer')
    return [
      {
        // One worker prefills, a peer generates: the block leaves the replica holding
        // the prefix and enters the peer, inside the seam the pool leaves free.
        d: `M ${west + clearance} ${podBottom} V ${anchors.pool - G * 7} H ${peer - clearance} V ${podBottom}`,
        tone: 'violet',
      },
    ];
  if (config.cache === 'tier')
    return [
      {
        // The tier fills the replica that needs the blocks, from the store's top edge:
        // the same builder the desktop's lane uses, on the phone's own store.
        d: tierLane(store, podBottom),
        tone: 'violet',
      },
    ];
  return [];
}

function mobileNotes(anchors: StackAnchors): StackNote[] {
  const cx = G * 22.5;
  // A 32px hop holds an 11px line and a 12px head with 1px of slack, so the note keeps
  // the hop's own band and stands 10px clear of the head's flank — the desktop's
  // clearance. The baseline is the hop's centre: higher would touch the box above.
  return [
    {
      text: 'HTTPS — TLS ends here',
      x: cx + G * 2,
      y: anchors.gatewayTop - G * 2,
      anchor: 'start',
    },
    {
      text: 'API + SSE',
      x: cx + G * 2,
      y: anchors.lbTop - G * 2,
      anchor: 'start',
    },
    // The autoscaling notes are not repeated here: the page's own prose states that
    // autoscaling reads accelerator signals, and the phone's seam spends that room on
    // the tiles a cache move draws.
  ];
}

/** One trunk splitting into the replica row: the fan is the load balancer. Its arms
    end on the replicas' top edge, so a request lands on the pod it was routed to — and
    a cache block, a train and the drawn lane all share one geometry. */
function fanOut(
  trunkX: number,
  podXs: readonly number[],
  { startY, busY, endY }: { startY: number; busY: number; endY: number }
): StackLane[] {
  return podXs.map((podX) => ({
    d:
      podX === trunkX
        ? `M ${trunkX} ${startY} V ${endY}`
        : `M ${trunkX} ${startY} V ${busY} H ${podX} V ${endY}`,
    tone: 'neutral',
  }));
}

/** Replica tiles are the fleet. The first line names the device this configuration
    gives a replica, the last its cache state. Both layouts keep two lines, so the row
    height never moves between modes. */
function podTiles(
  podXs: readonly number[],
  y: number,
  width: number,
  config: StackConfig,
  iconLayout?: StackTile['iconLayout']
): StackTile[] {
  const names = ['1', '2', 'N'];
  const { podDevice, podStates } = stackSpec(config);
  return podXs.map((x, index) =>
    tile({
      x,
      y,
      width,
      tone: 'violet' as DiagramTone,
      // A replica is one serving unit, not the engine: the shipping unit the router
      // picks, adapted from the Docker mark, and the pool below carries the devices
      // that turn. A house glyph, because the OpenMoji carton is amber and violet has
      // no amber in it.
      systemIcon: 'container',
      title: `Pod ${names[index] ?? 'N'}`,
      detail:
        iconLayout === 'above'
          ? ['vLLM', podDevice, podStates[index]]
          : [`vLLM · ${podDevice}`, podStates[index]],
      iconLayout,
    })
  );
}
