// Idle token trains for the corporate InferenceStackDiagram: each deployment animates
// exactly the routes its sentence claims, so the motion is a claim check, not
// decoration. A request is a stream of varied prompt units; a cache move is a train of
// plain filled squares, so a block never reads as a text token.
//
// The two trains are causally ordered: the request crosses the figure first, a cache
// block leaves the instant it lands on a replica (prefill is what writes the block),
// and a block travels one band in a beat of the cycle instead of the whole crossing.
//
// A chip rides BESIDE its lane, never on it — see `trainLane`. The routes reuse the
// figure's drawn geometry (CORPORATE_FLOW and the mode overlay lanes), and the mobile
// density keeps a static figure: its geometry differs from the desktop canvas the
// routes are anchored to, and its mode sentence already carries the story.

import type { TokenSequence } from './AnimatedTokenFlow';
import {
  DIAGRAM_GRID,
  DIAGRAM_MARKER,
  DIAGRAM_STROKE,
  DIAGRAM_TOKEN_SIZE,
} from './diagramScale.ts';
import {
  CORPORATE_FLOW,
  bindingRoute,
  cacheLane,
  personalFlow,
  type StackConfig,
  type StackDensity,
} from './inferenceStackModel.ts';
import { seededTokenTrain } from './TokenTrainSequence.ts';

type TrainBase = {
  d: string;
  delayMs: number;
  travelMs: number;
  /** The units the train carries: the same call everywhere it is derived from, a square
      train for a cache block. */
  tokens: TokenSequence;
  /** Whether the train is the only ink for its route. Every lane the scene draws owns
      its own head, so a train on that lane strokes nothing: one route, one head. */
  drawRoute: boolean;
};

/** A request's chips ride `lane` — a request from a caller, or the router's own
    dispatch to a second worker, which carries the same call; a device drop carries the
    same units down one band; a cache block has no lane because it IS one. Only the
    transfer move draws its own line (see `drawRoute`); the tier block rides the store's
    lane, which the scene already paints. */
export type StackTrain =
  | (TrainBase & { kind: 'token'; lane: string })
  | (TrainBase & { kind: 'dispatch'; lane: string })
  | (TrainBase & { kind: 'bind'; lane: string })
  | (TrainBase & { kind: 'block' });

/** What a request carries: text, a pasted snippet, a screenshot. The book's seeded
    generator varies the order and keeps it stable across renders; three units, never
    one unit repeated. The mode's sentence, not the chip, says which caller sent it. */
export const REQUEST_TOKENS = seededTokenTrain('inference-stack-request', 3, [
  { modality: 'text' },
  { modality: 'code' },
  { modality: 'image' },
]);

/** A cache block is one filled square, never a token glyph — and a prompt's cache is
    many blocks, not one, so its train is three. The middle block is marked compressed
    (the book's encoding signal) for the fabric: authored rather than seeded, because
    these units carry no content variety, and the encoding should show once instead of
    depending on a seed. */
export const BLOCK_TOKENS: TokenSequence = [
  { modality: 'text' },
  { modality: 'text', signal: 'compressed' },
  { modality: 'text' },
];

export const BIND_TOKENS: TokenSequence = REQUEST_TOKENS.slice(0, 2);

/** The loop's beat: one cycle, and the instant a request that left at 0 lands. */
export const STACK_TRAIN_TIMING = {
  cycleMs: 6200,
  travelMs: 4200,
  fadeMs: 400,
  repeat: 'loop',
} as const;

/** A cache block crosses one band, not the figure, so it takes a beat of the cycle and
    not the whole crossing: it leaves on the arrival that made it possible (see
    `story`) and lands on the far device in the same beat. */
export const BLOCK_TRAVEL_MS = 1600;

/** A hop crosses one band, not the figure: 800ms reads as the unit settling onto its
    device, or as the router's second leg reaching the worker it picked. At the
    request's own pace (one figure in 4200ms) one band would take ~500ms and the chips
    would smear. */
export const HOP_TRAVEL_MS = 800;

/** A request that leaves on phase 0 lands on its replica here. The tier's block leaves
    on that landing: the store lane attaches at the replica's own edge, so no device
    binding gates a store read. A peer transfer is gated by BOTH devices instead — see
    `deviceReadyMs`. */
const REQUEST_LANDING_MS = STACK_TRAIN_TIMING.travelMs;

/** Chips must read as separate marks, never one ribbon: the book's invariant is one
    chip plus a 4px gutter, so 24 for the 20px flow chip. */
export const STACK_TRAIN_STAGGER = {
  mode: 'pathSpacing',
  spacingPx: DIAGRAM_TOKEN_SIZE.flow + 4,
} as const;

/** A chip's berth from the line it rides beside: half a chip, half a lane HEAD (the
    head is `arrowTipTrim(connector)` user units long, and this route passes one at
    every tile entry), and one 4px gutter. The kit's `trainLaneOffset` knows the chip
    and the stroke but not the head, so a single-hop train never notices; this
    composite route would pass 1px from every head at 16. */
export const STACK_LANE_BERTH =
  DIAGRAM_TOKEN_SIZE.flow / 2 +
  (DIAGRAM_MARKER.size * DIAGRAM_STROKE.connector) / 2 +
  4;

/** Trains enter a phase-step apart, so two arms read as two conversations. */
export const TRAIN_PHASE_MS = 1800;

/** One gear's turn: it starts at `start` and, when `end` is given, stops there and
    holds — a machine that answers one call turns while that call is in flight, not
    forever. Both are milliseconds into the figure's cycle, never a percentage. */
export type GearTurn = { start: number; end?: number };

/** Each gear's turn: still until it is fed, turning after. A gear that no train reaches
    gets no class at all, so it stands still — "only the asked devices work" is the
    figure's claim, not a hope. The keyframes are generated from the same millisecond
    markers the trains are timed with (`gearStarts`, `leadGearTurn`), so a retimed train
    retimes its own gear and no percentage is ever retyped. The class is box-independent
    (each gear carries its own pivot), so the stylesheet holds one rule per gear and no
    geometry. `cycleMs` belongs to the figure, not the kit: a one-machine stack runs a
    shorter loop than the three-caller fan. */
export function gearTurnCss(
  baseName: string,
  turns: readonly (GearTurn | undefined)[],
  cycleMs: number
): string {
  const moving = turns.flatMap((turn, index) =>
    turn === undefined ? [] : [{ name: `${baseName}-${index}`, ...turn }]
  );
  if (moving.length === 0) return '';
  const keyframes = moving.map(({ name, start, end }) => {
    const began = ((start / cycleMs) * 100).toFixed(2);
    const stopped =
      end === undefined ? null : ((end / cycleMs) * 100).toFixed(2);
    const turn = `transform: rotate(1turn);`;
    return `@keyframes ${name} {
    0%, ${began}% { transform: rotate(0turn); }
    ${stopped === null ? `100% { ${turn} }` : `${stopped}% { ${turn} }\n    100% { ${turn} }`}
  }`;
  });
  const rules = moving.map(
    ({ name }) => `.${name} {
    animation: ${name} ${cycleMs}ms linear infinite;
  }`
  );
  const still = moving.map(({ name }) => `.${name}`).join(', ');
  return [
    ...keyframes,
    ...rules,
    `@media (prefers-reduced-motion: reduce) {
    ${still} { animation: none; }
  }`,
  ].join('\n  ');
}

const FLOW = CORPORATE_FLOW;

/** The whole request path: a caller's tile, into the gateway at that caller's entry, out
    on the service's spine, into the load balancer, along the arm the router chose, and
    down onto the replica's top edge. The jog to the spine and both boxes are crossed
    under the tiles, so the reader sees a request enter a tile and leave it further on —
    and then land on the pod that serves it. */
function requestRoute(caller: number, toX: number): string {
  const start = FLOW.clientCenters[caller];
  const entry = FLOW.gatewayEntries[caller];
  return [
    `M ${start} ${FLOW.clientBottom}`,
    entry === start ? '' : `V ${FLOW.clientBusY} H ${entry}`,
    `V ${FLOW.gatewayJogY}`,
    `H ${FLOW.spineX}`,
    `V ${FLOW.fanBusY}`,
    toX === FLOW.spineX ? '' : `H ${toX}`,
    `V ${FLOW.podTop}`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** The router's second leg: what it sends to the decode worker for the same call. It
    rides the arm the fan already draws for that column, so the chips land on existing
    ink instead of inventing a second route through the zone. */
function dispatchRoute(): string {
  return `M ${FLOW.spineX} ${FLOW.routeTop} V ${FLOW.podTop}`;
}

/** A move keeps one and a half chips (48) clear of the device port at each end: a drop's
    chip rides 20 beside its line plus half a chip, so 48 keeps the block train from
    reading as part of a binding. Exported so a guard measures the same clearance. */
export const MOVE_PORT_CLEARANCE = DIAGRAM_GRID * 6;

/** A cache move crosses the fabric seam, under the zone wall: a pod-to-pod run is cut by
    the device drops of its own endpoints at every y below the replicas. Blocks ride ON
    their line, so the 104px seam holds the train. The peer is the cell beside the source —
    the only target a block can legally reach, because a wider seam run would cross the
    middle replica's binding. */
const PEER_COLUMN = 1;
const TRANSFER_ROUTE = `M ${FLOW.podCenters[0] + MOVE_PORT_CLEARANCE} ${FLOW.pool} V ${FLOW.moveRunY} H ${FLOW.podCenters[PEER_COLUMN] - MOVE_PORT_CLEARANCE} V ${FLOW.pool}`;

/** A deployment's story: the legs it routes, and the one cache move its policy makes.
    The routing axis owns who is asked; the cache axis owns what moves after the
    landing — so a story is a pair, never a fourth mode. */
type StackLeg = {
  kind: 'token' | 'dispatch';
  d: string;
  toX: number;
  delayMs: number;
  travelMs: number;
};

type StackStory = {
  legs: readonly StackLeg[];
  block?: {
    d: string;
    delayMs: number;
    travelMs: number;
    tokens: TokenSequence;
  };
};

/** The tier lane crosses the seam between the store tile and the replica (624 → 584):
    40px holds one block, not two (44). */
const TIER_TRAVEL_MS = 800;
const SINGLE_BLOCK = BLOCK_TOKENS.slice(0, 1);

function tierBlock(config: StackConfig, delayMs: number): StackStory['block'] {
  const d = cacheLane(config, 'desktop');
  if (!d) throw new Error('the tier cell must resolve a desktop cache lane');
  return { d, delayMs, travelMs: TIER_TRAVEL_MS, tokens: SINGLE_BLOCK };
}

function story(config: StackConfig): StackStory {
  const { routing, cache } = config;
  const leg = (
    kind: StackLeg['kind'],
    route: string,
    toX: number,
    delayMs: number
  ): StackLeg => ({
    kind,
    d: route,
    toX,
    delayMs,
    travelMs: kind === 'token' ? STACK_TRAIN_TIMING.travelMs : HOP_TRAVEL_MS,
  });
  const land = (caller: number, toX: number, delayMs: number) =>
    leg('token', requestRoute(caller, toX), toX, delayMs);
  if (cache === 'transfer') {
    // One call, two workers: the router hands the same call to a second peer, so the
    // first prefills and the second generates from the blocks it receives. The roles
    // come per call, not from a pool, so the routing policy can only change who is
    // asked, not where the block goes.
    const legs = [
      land(0, FLOW.podCenters[0], 0),
      leg(
        'dispatch',
        dispatchRoute(),
        FLOW.podCenters[PEER_COLUMN],
        ROUTER_CLEAR_MS
      ),
    ];
    return {
      legs,
      block: {
        d: TRANSFER_ROUTE,
        delayMs: deviceReadyMs(legs),
        travelMs: BLOCK_TRAVEL_MS,
        tokens: BLOCK_TOKENS,
      },
    };
  }
  const tier = cache === 'tier';
  if (routing === 'affinity')
    return {
      // Two conversations. A tier cell's second turn lands cold on the empty replica:
      // that miss is what the tier answers — the prose's "bad routing guess".
      legs: [
        land(0, FLOW.podCenters[0], 0),
        land(2, FLOW.podCenters[tier ? 1 : 2], TRAIN_PHASE_MS),
      ],
      block: tier
        ? tierBlock(config, TRAIN_PHASE_MS + REQUEST_LANDING_MS)
        : undefined,
    };
  return {
    // One caller per phase: consecutive cycles visit different replicas, and every
    // caller is served by the same policy — which is what round-robin claims.
    legs: FLOW.podCenters.map((toX, index) =>
      land(index, toX, index * TRAIN_PHASE_MS)
    ),
    block: tier
      ? tierBlock(config, TRAIN_PHASE_MS + REQUEST_LANDING_MS)
      : undefined,
  };
}

/** When a peer's blocks can leave: once BOTH devices are bound. That is the rendezvous
    every connector enforces — the destination registers its blocks, then the source
    writes into them or the destination reads them — so the move starts on the later
    leg's landing plus that landing's own drop, never on a parallel beat. */
function deviceReadyMs(legs: readonly StackLeg[]): number {
  return (
    Math.max(...legs.map((leg) => leg.delayMs + leg.travelMs)) + HOP_TRAVEL_MS
  );
}

/** The replica a request landed on, read from its arm's x. */
function replicaAt(toX: number): number {
  const replica = FLOW.podCenters.indexOf(toX);
  if (replica < 0) throw new Error(`no replica at ${toX}`);
  return replica;
}

/** A routed leg: the route plus the lane its chips ride — a request from a caller, or
    the router's own dispatch to the worker it picked. */
function legTrain(leg: StackLeg): StackTrain {
  return {
    kind: leg.kind,
    d: leg.d,
    lane: trainLane(leg.d),
    tokens: REQUEST_TOKENS,
    delayMs: leg.delayMs,
    travelMs: leg.travelMs,
    // The route retraces the caller's lane, the gateway's and the fan's arm.
    drawRoute: false,
  };
}

/** A drop hangs on the OUTER side of the fleet — the side its arm's lane arrives on — so
    a chip lands on the replica's top edge and leaves its bottom edge on the same side
    instead of jumping across the column. Pod 1 rides east, the other arms their own way. */
function dropSide(replica: number): number {
  return Math.sign(FLOW.podCenters[replica] - FLOW.spineX) || LANE_BELOW;
}

/** A device drop: the replica's own binding, animated on the instant the request
    landed on it. */
function bindTrain(replica: number, delayMs: number): StackTrain {
  const d = bindingRoute(replica);
  return {
    kind: 'bind',
    d,
    lane: trainLane(d, dropSide(replica)),
    tokens: BIND_TOKENS,
    delayMs,
    travelMs: HOP_TRAVEL_MS,
    // The replica's drop lane is the binding's ink.
    drawRoute: false,
  };
}

/** Blocks ride ON their own line, so a cache move has no berth and no lane. The move
    draws its own ink unless the scene already draws its route (the tier's store lane). */
function blockTrain(
  { d, delayMs, travelMs, tokens }: NonNullable<StackStory['block']>,
  drawRoute: boolean
): StackTrain {
  return { kind: 'block', d, delayMs, travelMs, tokens, drawRoute };
}

export function stackTrains(
  config: StackConfig,
  density: StackDensity = 'desktop'
): readonly StackTrain[] {
  if (density === 'mobile') return [];
  const { legs, block } = story(config);
  return [
    // Every leg that lands on a replica drops the same units into the device under it,
    // on the instant it landed: a dispatch feeds a device exactly as a request does.
    ...legs.flatMap((leg) => [
      legTrain(leg),
      bindTrain(replicaAt(leg.toX), leg.delayMs + leg.travelMs),
    ]),
    ...(block ? [blockTrain(block, config.cache !== 'tier')] : []),
  ];
}

/** The one-machine stack answers one caller in one pass: the request crosses the gap
    between the caller and the process, and the same units settle from the process into
    the device under it. A short cycle, because two one-band hops are the whole
    crossing — the three-caller fan's pace would leave the figure still for seconds. */
export const PERSONAL_TRAIN_TIMING = {
  cycleMs: 4000,
  requestMs: 1600,
  bindMs: HOP_TRAVEL_MS,
  fadeMs: 400,
  repeat: 'loop',
} as const;

/** The personal figure's trains, built from its own anchors. Both densities carry them:
    the phone draws the same three boxes in the same rows, so the same story fits. */
export function personalTrains(density: StackDensity): readonly StackTrain[] {
  const flow = personalFlow(density);
  const request = `M ${flow.spineX} ${flow.callerBottom} V ${flow.runtimeTop}`;
  const bind = `M ${flow.spineX} ${flow.runtimeBottom} V ${flow.hardwareTop}`;
  return [
    {
      kind: 'token',
      d: request,
      lane: trainLane(request),
      tokens: REQUEST_TOKENS,
      delayMs: 0,
      travelMs: PERSONAL_TRAIN_TIMING.requestMs,
      drawRoute: false,
    },
    {
      kind: 'bind',
      d: bind,
      lane: trainLane(bind),
      // The whole call, not a token of it: the drop is as tall as the caller's hop, so it
      // can hold the same three units. One call, one payload, two hops.
      tokens: REQUEST_TOKENS,
      delayMs: PERSONAL_TRAIN_TIMING.requestMs,
      travelMs: PERSONAL_TRAIN_TIMING.bindMs,
      drawRoute: false,
    },
  ];
}

/** When the lead gear turns: from the last stream that lands on its box — the drop
    settling into the device — to the cycle's end, because the box it marks is the one
    doing the work. A box no train lands on turns no gear. */
export function leadGearTurn(
  trains: readonly StackTrain[],
  feedY: number,
  cycleMs: number
): GearTurn | undefined {
  const arrivals = trains
    .filter((train) => trainEndpoints(train.d)[1].y === feedY)
    .map((train) => train.delayMs + train.travelMs);
  if (arrivals.length === 0) return undefined;
  return { start: Math.max(...arrivals) % cycleMs };
}

/** The device a train ends on: every entry lands within half a column of the device it
    feeds, whichever side of the column it rides. */
function deviceAt(x: number): number {
  const pitch = FLOW.podCenters[1] - FLOW.podCenters[0];
  const device = FLOW.podCenters.findIndex(
    (centre) => Math.abs(centre - x) < pitch / 2
  );
  if (device < 0) throw new Error(`no device at ${x}`);
  return device;
}

/** Each device's gear turns from the LAST arrival that feeds it. A leg landing on a
    replica feeds no device (the drop carries it down); a drop or a block ending on the
    machine boundary does. That is the whole point of a transfer: the peer turns when the
    blocks reach it, the writer turns on its own request, and a device no train reaches
    never turns. Arrivals wrap at the cycle, so a drop landing late in one beat reads as
    the phase it really is. */
export function gearStarts(
  trains: readonly StackTrain[]
): readonly (number | undefined)[] {
  const arrivals = FLOW.podCenters.map(() => undefined as number | undefined);
  for (const train of trains) {
    const end = trainEndpoints(train.d)[1];
    if (end.y !== FLOW.pool) continue;
    const device = deviceAt(end.x);
    const arrival = train.delayMs + train.travelMs;
    arrivals[device] = Math.max(arrivals[device] ?? -Infinity, arrival);
  }
  return arrivals.map((arrival) =>
    arrival === undefined ? undefined : arrival % STACK_TRAIN_TIMING.cycleMs
  );
}

export type TrainPoint = { x: number; y: number };

/** Tokens per command: `i + 1` is the coordinate, the rest belongs to M. */
const COMMAND_STEPS = { M: 3, H: 2, V: 2 } as const;

/** The vertices of a train route. The routes here use only absolute M/H/V
    commands, so a tiny walker is enough and tests stay SVG-free. */
export function trainPoints(d: string): readonly TrainPoint[] {
  const parts = d.trim().split(/\s+/);
  const points: TrainPoint[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < parts.length; ) {
    const command = parts[i];
    if (command === 'M') {
      x = Number(parts[i + 1]);
      y = Number(parts[i + 2]);
    } else if (command === 'H') {
      x = Number(parts[i + 1]);
    } else if (command === 'V') {
      y = Number(parts[i + 1]);
    } else {
      throw new Error(`unsupported path command "${command}" in "${d}"`);
    }
    points.push({ x, y });
    i += COMMAND_STEPS[command];
  }
  return points;
}

/** Start and end points of a train route. */
export function trainEndpoints(d: string): readonly [TrainPoint, TrainPoint] {
  const points = trainPoints(d);
  return [points[0], points[points.length - 1]];
}

/** A route's length, walked vertex to vertex: the pace a train crosses it is the only
    thing that turns geometry into a millisecond. */
function routeLength(d: string): number {
  const points = trainPoints(d);
  return points
    .slice(1)
    .reduce(
      (sum, point, index) =>
        sum +
        Math.abs(point.x - points[index].x) +
        Math.abs(point.y - points[index].y),
      0
    );
}

/** How much of a route sits above a horizontal line: a vertical run contributes only
    the part above it, a horizontal run all or nothing. */
function lengthAbove(d: string, y: number): number {
  const points = trainPoints(d);
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    if (from.x === to.x) {
      const top = Math.min(from.y, to.y);
      const bottom = Math.max(from.y, to.y);
      total += Math.max(0, Math.min(bottom, y) - top);
    } else if (from.y < y) {
      total += Math.abs(to.x - from.x);
    }
  }
  return total;
}

/** The router's second leg leaves the instant the caller's request clears it: the share
    of the request route above the router's bottom edge, at the crossing's own pace.
    Derived, so re-routing or retiming the request cannot leave the dispatch behind. */
const PRIMARY_ROUTE = requestRoute(0, FLOW.podCenters[0]);
export const ROUTER_CLEAR_MS = Math.round(
  (lengthAbove(PRIMARY_ROUTE, FLOW.routeTop) / routeLength(PRIMARY_ROUTE)) *
    STACK_TRAIN_TIMING.travelMs
);

/** A lane's side on the axis it shifts: ABOVE lifts it off a horizontal run (west of a
    vertical one), BELOW drops it (east). */
const LANE_ABOVE = -1;
const LANE_BELOW = 1;

/** The side of a vertical run when the route never turns (a device drop has no elbow to
    read): it takes the caller's side, default the east one, like the kit's
    `verticalNormal('below')`. Every turning route decides per run. */
const NO_TURN_SIDE = LANE_BELOW;

/** The lane a request's chips ride: the route shifted one berth on the side that keeps
    the chip off every stroke — horizontal runs ABOVE their line inside the serving zone
    and BELOW it above the zone, vertical runs on the far side of the elbow they turn
    through (see `horizontalSide` / `verticalSide`). A corner is the mitre of the two
    shifted runs, so both runs of a turn stay exactly one berth away and the chip turns
    a square corner.
    WHY not the kit's `laneOffsetPx`: that is ONE shift for the whole polyline, taken
    from the first→last chord, so a route that turns (these do) carries its chips
    beside the wrong run. */
export function trainLane(
  d: string,
  noTurnSide: number = NO_TURN_SIDE
): string {
  const points = withoutRepeats(trainPoints(d));
  const runs = laneRuns(points, noTurnSide);
  const lane = points.map((point, index) =>
    lanePoint(point, runs[index - 1], runs[index])
  );
  return lane
    .map(({ x, y }, index) =>
      index === 0 ? `M ${x} ${y}` : laneCommand(lane[index - 1], { x, y })
    )
    .join(' ');
}

type LaneRun = {
  from: TrainPoint;
  to: TrainPoint;
  horizontal: boolean;
};

type SidedRun = LaneRun & { side: number };

/** One berth of shift, signed: −1 lifts the lane above a run (or west of it), +1 drops
    it below (or east). */
function laneRuns(
  points: readonly TrainPoint[],
  noTurnSide: number
): readonly SidedRun[] {
  const runs: LaneRun[] = points.slice(1).map((to, index) => {
    const from = points[index];
    return { from, to, horizontal: from.y === to.y };
  });
  return runs.map((run, index) => ({
    ...run,
    side: run.horizontal
      ? horizontalSide(run)
      : verticalSide(runs, index, noTurnSide),
  }));
}

/** A horizontal run carries its chips BELOW it above the zone, where every hop names
    itself in the band over the run; inside the zone it carries them ABOVE. WHY: the
    zone's caption sits above the fan's bus with room for a chip, while below the bus a
    chip must cross an arm — the bus splits at the trunk, so its ink spans both sides of
    every lane beside that trunk. */
function horizontalSide(run: LaneRun): number {
  return run.from.y > FLOW.namespaceTop ? LANE_ABOVE : LANE_BELOW;
}

/** A vertical leg rides on the side of the horizontal run it turns onto that puts the
    chip past the far end of that run's span — never inside it. The side of a
    horizontal run's own lane decides which end that is: a chip BELOW the run meets the
    run's line on its way down, so it clears the span against the run's travel; a chip
    ABOVE the run turns after the elbow, so it rides on with the travel.
    Both failures this prevents were measured: a chip descending out of the Agents tile
    across the merge run (684,120), and a chip leaving the trunk inside the fan bus it
    was about to turn onto (432,476). */
function verticalSide(
  runs: readonly LaneRun[],
  index: number,
  noTurnSide: number
): number {
  const guide = runBefore(runs, index) ?? runAfter(runs, index);
  if (!guide) return noTurnSide;
  return -horizontalSide(guide) * Math.sign(guide.to.x - guide.from.x);
}

/** The horizontal run this vertical leg turns onto: the one after it when it turns
    again, else the one it came from. The later run wins because the leg's lane has to
    clear the span it is about to meet (the jog into the gateway's spine is hidden, so
    only the run below it can be crossed). */
function runAfter(runs: readonly LaneRun[], index: number) {
  return runs.slice(index + 1).find((run) => run.horizontal);
}

function runBefore(runs: readonly LaneRun[], index: number) {
  return runs
    .slice(0, index)
    .reverse()
    .find((run) => run.horizontal);
}

/** The lane is orthogonal, so it keeps the route's own dialect (M/H/V) and the shared
    walker can read it. */
function laneCommand(from: TrainPoint, to: TrainPoint) {
  return from.x === to.x ? `V ${to.y}` : `H ${to.x}`;
}

/** Zero-length legs (`H` to the column the route already stands on) would read as a
    horizontal run and bend the lane: drop them before the axis test. */
function withoutRepeats(points: readonly TrainPoint[]): readonly TrainPoint[] {
  return points.filter(
    (point, index) =>
      index === 0 ||
      point.x !== points[index - 1].x ||
      point.y !== points[index - 1].y
  );
}

function lanePoint(
  point: TrainPoint,
  before: SidedRun | undefined,
  after: SidedRun | undefined
): TrainPoint {
  // A vertex on a vertical run takes that run's side; one on a horizontal run keeps to
  // that run's side of its line. At a corner one run is vertical and the other
  // horizontal, so the vertex takes BOTH shifts — the mitre of the two shifted runs.
  const vertical =
    (before && !before.horizontal ? before : undefined) ??
    (after && !after.horizontal ? after : undefined);
  const horizontal =
    (before && before.horizontal ? before : undefined) ??
    (after && after.horizontal ? after : undefined);
  return {
    x: point.x + (vertical ? STACK_LANE_BERTH * vertical.side : 0),
    y: point.y + (horizontal ? STACK_LANE_BERTH * horizontal.side : 0),
  };
}
