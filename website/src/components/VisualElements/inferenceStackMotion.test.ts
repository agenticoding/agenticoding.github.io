import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CORPORATE_FLOW,
  STACK_CONFIGS,
  cacheLane,
  corporateScene,
  personalFlow,
  personalScene,
  type CacheMove,
  type ConfigKey,
  type RoutingPolicy,
  type StackConfig,
} from './inferenceStackModel.ts';
import {
  BLOCK_TOKENS,
  gearStarts,
  gearTurnCss,
  leadGearTurn,
  MOVE_PORT_CLEARANCE,
  PERSONAL_TRAIN_TIMING,
  personalTrains,
  REQUEST_TOKENS,
  ROUTER_CLEAR_MS,
  stackTrains,
  STACK_LANE_BERTH,
  STACK_TRAIN_STAGGER,
  STACK_TRAIN_TIMING,
  trainEndpoints,
  trainPoints,
  TRAIN_PHASE_MS,
  type StackTrain,
  type TrainPoint,
} from './inferenceStackMotion.ts';
import { DIAGRAM_TOKEN_SIZE } from './diagramScale.ts';

/** The six deployments, read from the spec table so a test loop cannot drift from it. */
const CONFIGS = Object.keys(STACK_CONFIGS) as ConfigKey[];

function configOf(key: ConfigKey): StackConfig {
  const [routing, cache] = key.split(':') as [RoutingPolicy, CacheMove];
  return { routing, cache };
}

// Anchors are read from the shipped desktop scene, so the routes stay coupled to
// the figure's geometry rather than to copied literals.
const desktop = corporateScene('desktop');
const pods = desktop.tiles.filter((tile) => /^Pod /.test(tile.title));
const stageTile = (title: string) => {
  const tile = desktop.tiles.find((candidate) => candidate.title === title);
  assert.ok(tile, `${title} is drawn`);
  return tile;
};
const gateway = stageTile('Gateway');
const lb = stageTile('Load balance');
/** The canvas axis: the fleet's own axis, and the spine both stage boxes sit on. */
const spineX = desktop.width / 2;
/** A request starts where a caller's tile ends. */
const callers = ['Browser', 'CLI + SDK', 'Agents'].map(stageTile);
const callerCenters = callers.map((caller) => caller.x + caller.width / 2);
const callerBottom = callers[0].y + callers[0].height;
const namespace = desktop.regions[0];
/** The pool row's boxes: the machine boundaries a cache move crosses between and a
    device drop lands on. */
const poolRowTiles = desktop.tiles.filter(
  (tile) =>
    tile.y === Math.max(...desktop.tiles.map((candidate) => candidate.y))
);
/** The tier's store is not a row member (it never divides the pool row), so a tier
    block's endpoints are read from it. */
const tierStore = corporateScene('desktop', {
  routing: 'affinity',
  cache: 'tier',
}).stores[0];

const ACTIVE_FADE_MS = STACK_TRAIN_TIMING.fadeMs;

/** A route or lane segment that runs on one column — the only kind a lane offset can
    displace sideways. */
type VerticalRun = { x: number; from: number; to: number };

function verticalRuns(d: string): readonly VerticalRun[] {
  return segments(d)
    .filter((segment) => segment.from.x === segment.to.x)
    .map((segment) => ({
      x: segment.from.x,
      from: Math.min(segment.from.y, segment.to.y),
      to: Math.max(segment.from.y, segment.to.y),
    }));
}

function segments(d: string) {
  const points = trainPoints(d);
  return points.slice(1).map((to, index) => ({ from: points[index], to }));
}

/** The boxes a train is painted UNDER: anything inside them is invisible. */
const opaqueTiles = desktop.tiles.filter((tile) => tile.opaque);

function contains(
  box: { x: number; y: number; width: number; height: number },
  point: TrainPoint
) {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
}

/** A run is covered when it lies wholly inside an opaque box: the tile paints over it. */
function covered(
  run: VerticalRun,
  box: { x: number; y: number; width: number; height: number }
) {
  return (
    run.x >= box.x &&
    run.x <= box.x + box.width &&
    run.from >= box.y &&
    run.to <= box.y + box.height
  );
}

const requestTrains = (config: StackConfig) =>
  stackTrains(config).filter((train) => train.kind === 'token');

/** Every leg that lands on a replica: a caller's request, and the router's own second
    dispatch to a decode worker. A landing feeds a drop and a gear exactly the same way,
    whichever leg carried it. */
type RoutedTrain = Extract<StackTrain, { kind: 'token' | 'dispatch' }>;
const routedTrains = (config: StackConfig): RoutedTrain[] =>
  stackTrains(config).filter(
    (train): train is RoutedTrain =>
      train.kind === 'token' || train.kind === 'dispatch'
  );

const bindTrains = (config: StackConfig) =>
  stackTrains(config).filter((train) => train.kind === 'bind');

const blockTrains = (config: StackConfig) =>
  stackTrains(config).filter((train) => train.kind === 'block');

/** A block endpoint must land on a replica edge, a pool box's top edge, or the tier
    store — the only edges a cache block crosses. */
function touchesCacheEdge(point: TrainPoint) {
  const onPodEdge = pods.some(
    (pod) =>
      (point.y === pod.y || point.y === pod.y + pod.height) &&
      point.x >= pod.x &&
      point.x <= pod.x + pod.width
  );
  // A move crosses between two machines, so it starts and ends on a pool row's top
  // edge: the machine boundary the drop also lands on.
  const onPoolTop = poolRowTiles.some(
    (tile) =>
      point.y === tile.y && point.x >= tile.x && point.x <= tile.x + tile.width
  );
  // The tier's block enters the fleet from the store beside it, not from a machine.
  const onStore =
    (point.y === tierStore.y || point.y === tierStore.y + tierStore.height) &&
    point.x >= tierStore.x &&
    point.x <= tierStore.x + tierStore.width;
  return onPodEdge || onPoolTop || onStore;
}

/** A route crosses a box when one of its segments runs inside the box's columns
    and overlaps its rows: the train enters the tile and the tile paints over it. */
function passesThrough(
  train: StackTrain,
  box: { x: number; y: number; width: number; height: number }
) {
  const points = trainPoints(train.d);
  return points.some((point, index) => {
    const next = points[index + 1];
    if (!next || point.x !== next.x) return false;
    return (
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      Math.max(point.y, next.y) > box.y &&
      Math.min(point.y, next.y) < box.y + box.height
    );
  });
}

function assertTokenRoute(train: StackTrain) {
  const [start, end] = trainEndpoints(train.d);
  assert.ok(
    callerCenters.includes(start.x),
    `tokens leave a caller, not ${start.x}`
  );
  assert.equal(start.y, callerBottom, 'tokens start at a caller tile edge');
  assert.ok(
    passesThrough(train, gateway),
    'a request crosses the gateway before it is routed'
  );
  assert.ok(
    passesThrough(train, lb),
    'a request crosses the load balancer that routes it'
  );
  // A train is painted under the tiles, so a crossed box must hide its line.
  for (const box of [gateway, lb]) {
    assert.ok(box.opaque, `${box.title} is opaque under a train`);
  }
  // A request lands on the replica it was routed to, not above the zone: a token
  // train that stops short of its pod reads as traffic that never gets served.
  assert.equal(end.y, pods[0].y, 'tokens land on the replica row top edge');
  const served = pods.filter(
    (pod) => end.x >= pod.x && end.x <= pod.x + pod.width
  );
  assert.equal(
    served.length,
    1,
    `tokens end above one replica, not ${served.length}`
  );
  assert.equal(end.y, served[0].y, 'the arm ends on the top edge of its pod');
  // The zone's caption owns the top band, so the only lane that may cross it runs on
  // the spine — the caption is kept left of that.
  const captionBand = (point: TrainPoint) =>
    point.y > namespace.y && point.y < namespace.y + 40;
  assert.deepEqual(
    trainPoints(train.d).filter(
      (point) => captionBand(point) && point.x !== spineX
    ),
    [],
    'only the spine crosses the zone caption band'
  );
}

/** The router's second leg: from the load balancer's own bottom edge, down the spine, onto
    the decode replica. It rides the arm the fan already draws, so the second dispatch is
    existing ink and not a second route through the zone — and it leaves on the instant the
    caller's request cleared the router, which is why the two pools receive one call. */
function assertDispatchRoute(train: StackTrain) {
  const [start, end] = trainEndpoints(train.d);
  assert.equal(
    start.x,
    CORPORATE_FLOW.spineX,
    'a dispatch leaves on the spine'
  );
  assert.equal(
    start.y,
    CORPORATE_FLOW.routeTop,
    'a dispatch leaves the load balancer that picked the pair'
  );
  assert.equal(
    end.y,
    pods[0].y,
    'a dispatch lands on the replica row top edge'
  );
  assert.equal(
    end.x,
    CORPORATE_FLOW.podCenters[1],
    'a dispatch targets the peer cell beside the writer'
  );
  assert.equal(trainPoints(train.d).length, 2, 'a dispatch is one vertical');
  const arm = desktop.lanes.find((lane) =>
    lane.d.includes(`M ${start.x} ${start.y} V ${end.y}`)
  );
  assert.ok(arm, 'the dispatch rides an arm the fan already draws');
  // Three chips must fit before the head, or the last one starts bunched.
  const runway =
    2 * STACK_TRAIN_STAGGER.spacingPx + DIAGRAM_TOKEN_SIZE.flow / 2;
  assert.ok(
    end.y - start.y >= runway,
    `the dispatch is ${end.y - start.y}px: too short for three chips`
  );
  // One band, one beat: a router hop is paced like a device drop, not like the crossing.
  assert.equal(train.travelMs, 800, 'a dispatch crosses one band, one beat');
  assert.equal(
    train.delayMs,
    ROUTER_CLEAR_MS,
    'a dispatch leaves when the router has it'
  );
}

function assertBlockRoute(train: StackTrain, key: ConfigKey) {
  const [start, end] = trainEndpoints(train.d);
  for (const [name, point] of [
    ['start', start],
    ['end', end],
  ] as const) {
    assert.ok(
      touchesCacheEdge(point),
      `${key} block train ${name} at ${point.x},${point.y} leaves the cache edges`
    );
  }
}

/** A device drop: from the replica's bottom edge, down its own column, onto the
    machine boundary. Two chips, because the route is one band long. */
function assertBindRoute(train: StackTrain) {
  const [start, end] = trainEndpoints(train.d);
  assert.equal(
    start.y,
    CORPORATE_FLOW.podBottom,
    'a drop leaves the replica edge'
  );
  const replica = pods.find(
    (pod) =>
      start.y === pod.y + pod.height &&
      start.x >= pod.x &&
      start.x <= pod.x + pod.width
  );
  assert.ok(replica, `a drop starts below a replica, not at ${start.x}`);
  assert.equal(
    start.x,
    replica.x + replica.width / 2,
    'a drop hangs from a replica, not its edge'
  );
  assert.equal(
    end.y,
    CORPORATE_FLOW.pool,
    'a drop lands on the machine boundary'
  );
  assert.equal(end.x, start.x, 'a drop is one column: no elbow fits a chip');
  const points = trainPoints(train.d);
  assert.equal(points.length, 2, 'a drop is a single vertical');
  // The route must hold both chips before its head, or the last one starts bunched:
  // two chips need one pitch plus one chip of runway.
  const runway = STACK_TRAIN_STAGGER.spacingPx + DIAGRAM_TOKEN_SIZE.flow / 2;
  assert.ok(
    Math.abs(end.y - start.y) >= runway,
    `the drop is ${Math.abs(end.y - start.y)}px: too short for two chips`
  );
  // The units ride beside the drop, one berth away, like every other chip here.
  if (train.kind === 'bind') {
    const [laneStart, laneEnd] = trainEndpoints(train.lane);
    assert.equal(Math.abs(laneStart.x - start.x), STACK_LANE_BERTH);
    assert.equal(laneStart.y, start.y);
    assert.equal(laneEnd.y, end.y);
    assert.equal(Math.abs(laneEnd.x - end.x), STACK_LANE_BERTH);
  }
}

function maxConcurrent(trains: readonly StackTrain[]) {
  // Trains anchor their repeats at their own delay, so the figure's steady state is
  // the cycle's: sample each instant mod one cycle, or a train that starts late in the
  // cycle escapes the count.
  const active = (train: StackTrain, ms: number) => {
    const cycle = STACK_TRAIN_TIMING.cycleMs;
    const phase = (((ms - train.delayMs) % cycle) + cycle) % cycle;
    return phase <= train.travelMs + ACTIVE_FADE_MS;
  };
  let max = 0;
  for (let ms = 0; ms <= STACK_TRAIN_TIMING.cycleMs; ms += 200) {
    max = Math.max(max, trains.filter((train) => active(train, ms)).length);
  }
  return max;
}

/** A train's route length in px, walked corner to corner: the runway the train
    needs is a straight-line budget, so the path's length is what must hold it. */
function pathLength(d: string) {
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

/** How many trains each deployment animates: two per leg, plus its block. A transfer
    routes one call twice — a caller's leg and the router's dispatch — so it animates five. */
const TRAIN_COUNT: Record<ConfigKey, number> = {
  'affinity:local': 4,
  'affinity:transfer': 5,
  'affinity:tier': 5,
  'roundrobin:local': 6,
  'roundrobin:transfer': 5,
  'roundrobin:tier': 7,
};

/** Streams in flight at once. rr×tier peaks at five: its third request is still
    crossing (3600 → 7800) when phase 2's landing sends both the drop and the tier
    block at 6000. A transfer peaks at three: the caller's leg is still fading when the
    peer's drop, the writer's drop and the block hand over. */
const CONCURRENCY: Record<ConfigKey, number> = {
  'affinity:local': 3,
  'affinity:transfer': 3,
  'affinity:tier': 4,
  'roundrobin:local': 4,
  'roundrobin:transfer': 3,
  'roundrobin:tier': 5,
};

test('train timing fits its cycle and its stagger', () => {
  for (const key of CONFIGS) {
    for (const train of stackTrains(configOf(key))) {
      assert.ok(
        train.travelMs + STACK_TRAIN_TIMING.fadeMs <=
          STACK_TRAIN_TIMING.cycleMs,
        `${key}: a ${train.kind} train finishes inside one cycle`
      );
    }
  }
  assert.equal(STACK_TRAIN_STAGGER.mode, 'pathSpacing');
  // The book's invariant, not a number: a chip plus a 4px gutter, or the chips fuse
  // into one ribbon (`embeddingIndexModel.test.ts` guards the same invariant).
  assert.ok(
    STACK_TRAIN_STAGGER.spacingPx >= DIAGRAM_TOKEN_SIZE.flow + 4,
    `chips fuse into one ribbon: pitch ${STACK_TRAIN_STAGGER.spacingPx}`
  );
});

// The two trains are one causal chain: a block leaves on the arrival that made it
// possible — the landing that produced it, or the second device's own binding — and
// crosses one band. A block that leaves mid-crossing reads as a second, unrelated
// decoration.
test('a cache block leaves on an arrival, never on a beat of its own', () => {
  for (const key of CONFIGS) {
    const trains = stackTrains(configOf(key));
    for (const block of blockTrains(configOf(key))) {
      const landing = trains.find(
        (train) =>
          train.kind !== 'block' &&
          train.delayMs + train.travelMs === block.delayMs
      );
      assert.ok(landing, `${key}: the block is the work an arrival produced`);
      assert.ok(
        block.travelMs < STACK_TRAIN_TIMING.travelMs,
        `${key}: a cache move crosses one band, not the figure`
      );
    }
  }
});

// A chip rides BESIDE its lane. The kit's lane offset cannot do that on a route that
// turns (one chord shift per polyline), so this figure generates its own lane; these
// guards pin what the reader gets, not how the lane is computed.
test('a request rides one berth beside its route, never on it', () => {
  for (const key of CONFIGS) {
    for (const train of routedTrains(configOf(key))) {
      const route = trainPoints(train.d);
      const [start, end] = trainEndpoints(train.lane);
      assert.equal(
        Math.abs(start.x - route[0].x),
        STACK_LANE_BERTH,
        `${key}: lane start`
      );
      assert.equal(
        start.y,
        route[0].y,
        `${key}: the lane leaves the caller edge`
      );
      const routeEnd = route[route.length - 1];
      assert.equal(
        end.y,
        routeEnd.y,
        `${key}: the lane lands on the replica edge`
      );
      assert.equal(
        Math.abs(end.x - routeEnd.x),
        STACK_LANE_BERTH,
        `${key}: lane end`
      );
      // The chip never comes closer than one berth to ANY visible leg of its own route,
      // along the whole lane and not just at its corners: a leg on the inside of an elbow
      // crosses the stroke it turns away from (a chip out of the Agents tile used to cross
      // the merge run at 684,120). Legs under an opaque tile are exempt — the jog to the
      // spine is inside the gateway by design.
      const legs = segments(train.d);
      for (const point of laneSamples(train.lane)) {
        if (opaqueTiles.some((tile) => contains(tile, point))) continue;
        for (const leg of legs) {
          const distance = distanceToSegment(point, leg);
          assert.ok(
            distance >= STACK_LANE_BERTH,
            `${key}: a chip rides ${distance} from the line at ${point.x},${point.y}`
          );
        }
      }
    }
  }
});

// A chip must ride clear of EVERY line in the figure, not just its own: the fan is three
// arms in one band, so a lane one berth beside its own arm can still cross the next arm's
// line — the pod 1 train used to cross the trunk to pod 2 at (432,476) exactly this way.
test('no chip rides over a line it is not on', () => {
  const legs = visibleLegs();
  for (const key of CONFIGS) {
    for (const train of routedTrains(configOf(key))) {
      for (const point of laneSamples(train.lane)) {
        if (opaqueTiles.some((tile) => contains(tile, point))) continue;
        for (const leg of legs) {
          if (atFanSplit(point, leg, trainEndpoints(train.d)[1])) continue;
          const distance = distanceToSegment(point, leg);
          assert.ok(
            distance >= STACK_LANE_BERTH,
            `${key}: a chip crosses the line at ${point.x},${point.y} (${distance})`
          );
        }
      }
    }
  }
});

/** Every stroke a chip could ride over: the lanes every deployment draws on the shared
    desktop canvas plus the route of every train that draws one (`drawRoute`), since a
    drawn route is ink the reader follows even when no chip is on it. */
function visibleLegs() {
  const drawn = CONFIGS.flatMap((key) =>
    corporateScene('desktop', configOf(key)).lanes.flatMap((lane) =>
      segments(lane.d)
    )
  );
  const routes = CONFIGS.flatMap((key) => stackTrains(configOf(key)))
    .filter((train) => train.drawRoute)
    .flatMap((train) => segments(train.d));
  return [...drawn, ...routes];
}

// One route, one head. A train that rides a lane the scene already strokes must not
// stroke it again: every personal hop carried two heads 2u apart (the lane trims 14u
// for its inset, the train 12u), which read as a doubled head that poked into the tile
// at 390. A train is the sole ink of its route only where no lane draws it.
test('a route is inked once', () => {
  for (const key of CONFIGS) {
    for (const train of stackTrains(configOf(key))) {
      const soleInk =
        train.kind === 'block' && configOf(key).cache === 'transfer';
      assert.equal(
        train.drawRoute,
        soleInk,
        `${key}: ${train.kind} at ${train.delayMs}ms`
      );
    }
  }
});

// The phone draws the same two hops as the desktop, so both densities must keep the
// same rule: the scene owns the ink, the train owns the payload.
test('a personal train never re-inks its lane', () => {
  for (const density of ['desktop', 'mobile'] as const) {
    const lanes = personalScene(density).lanes.map((lane) => lane.d);
    for (const train of personalTrains(density)) {
      assert.ok(lanes.includes(train.d), `${density}: train route is a lane`);
      assert.equal(train.drawRoute, false, `${density}: ${train.kind} re-inks`);
    }
  }
});

/** The fan's bus leaves the trunk that feeds it, so its ink spans both sides of the
    trunk column: the request that lands on the middle replica has to cross it once, at
    the split. This is the split's own ink, not a stranger's line — and it is the only
    arm allowed near it: a chip on a bus anywhere else means a rerouted arm. */
function atFanSplit(
  point: TrainPoint,
  leg: { from: TrainPoint; to: TrainPoint },
  landing: TrainPoint
) {
  const horizontal = leg.from.y === leg.to.y;
  const leavesTrunk = leg.from.x === spineX || leg.to.x === spineX;
  return (
    landing.x === spineX &&
    horizontal &&
    leg.from.y === CORPORATE_FLOW.fanBusY &&
    leavesTrunk &&
    Math.abs(point.x - spineX) <= STACK_LANE_BERTH
  );
}

/** One point per unit along a lane: the corners alone cannot show a leg on the wrong
    side of its own route. */
function laneSamples(d: string): readonly TrainPoint[] {
  return segments(d).flatMap(({ from, to }) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return Array.from({ length: Math.floor(length) + 1 }, (_, step) => ({
      x: from.x + ((to.x - from.x) * step) / Math.max(1, Math.floor(length)),
      y: from.y + ((to.y - from.y) * step) / Math.max(1, Math.floor(length)),
    }));
  });
}

/** A point's distance to one route leg — the reader's test of "rides beside". */
function distanceToSegment(
  point: TrainPoint,
  { from, to }: { from: TrainPoint; to: TrainPoint }
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared
    ? Math.min(
        1,
        Math.max(
          0,
          ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared
        )
      )
    : 0;
  return Math.hypot(point.x - (from.x + dx * t), point.y - (from.y + dy * t));
}

// The two bands a request's lane crosses are sized for it. Above the zone a chip rides
// BELOW the merge runs; inside it, ABOVE the fan's bus, because a chip below the bus must
// cross an arm. One pixel of overlap tucks a chip under a border and shaves its edge off.
test('a request lane fits the bands it rides through', () => {
  const halfChip = DIAGRAM_TOKEN_SIZE.flow / 2;
  const caption = namespace.label;
  assert.ok(
    CORPORATE_FLOW.clientBusY + STACK_LANE_BERTH + halfChip <= gateway.y,
    'the merge lane tucks under the gateway'
  );
  assert.ok(
    CORPORATE_FLOW.clientBusY - halfChip > callerBottom,
    'the merge lane stays below the caller tiles'
  );
  // The fan lane needs a chip's width above the bus, and the bus needs one berth below
  // the caption's baseline: the label owns the top of the zone's band.
  assert.ok(
    CORPORATE_FLOW.fanBusY - caption.y >= 2 * STACK_LANE_BERTH,
    `the fan lane crowds the zone caption at ${CORPORATE_FLOW.fanBusY - caption.y}`
  );
  assert.ok(
    pods[0].y - CORPORATE_FLOW.fanBusY >= STACK_LANE_BERTH + halfChip,
    'the fan bus leaves no drop onto the replicas'
  );
});

// The zone caption owns the top of the band; the lane wraps the pods below it and may
// cross that band only on the spine. The chip keeps a berth from the caption's baseline,
// so it never rides on the zone's name.
test('a request lane never crosses the zone caption', () => {
  const caption = namespace.label;
  for (const key of CONFIGS) {
    for (const train of routedTrains(configOf(key))) {
      const crowding = trainPoints(train.lane).filter(
        (point) =>
          point.x < spineX - STACK_LANE_BERTH &&
          Math.abs(point.y - caption.y) < STACK_LANE_BERTH
      );
      assert.deepEqual(crowding, [], `${key}: the lane rides on the caption`);
    }
  }
});

// A request is a stream of units, not one unit repeated; a cache move is a train of
// filled squares, and it shows both cache states the figure has.
test('a request stream is varied and a block is a square train', () => {
  assert.equal(REQUEST_TOKENS.length, 3);
  assert.equal(
    new Set(REQUEST_TOKENS.map((token) => token.modality)).size,
    REQUEST_TOKENS.length,
    'request chips repeat one unit'
  );
  assert.equal(BLOCK_TOKENS.length, 3, 'a cache move is many blocks, not one');
  for (const token of BLOCK_TOKENS) {
    assert.equal(
      token.modality,
      'text',
      'a block is one filled square, never a token glyph'
    );
  }
  assert.equal(
    new Set(BLOCK_TOKENS.map((token) => token.signal ?? 'ordinary')).size,
    2,
    'the block train shows more than one cache state'
  );
});

// A gear answers its own device's last arrival, so a deployment's devices turn at
// different instants — and a device no train reaches never turns at all. The table is the
// figure's claim in milliseconds; the stylesheet must carry exactly those holds, derived
// from the cycle rather than retyped.
const GEAR_STARTS: Record<ConfigKey, readonly (number | undefined)[]> = {
  'affinity:local': [5000, undefined, 600],
  'affinity:transfer': [5000, 400, undefined],
  'affinity:tier': [5000, 600, undefined],
  'roundrobin:local': [5000, 600, 2400],
  'roundrobin:transfer': [5000, 400, undefined],
  'roundrobin:tier': [5000, 600, 2400],
};

test('each device gear turns only after its own last arrival', () => {
  for (const key of CONFIGS) {
    assert.deepEqual(
      gearStarts(stackTrains(configOf(key))),
      GEAR_STARTS[key],
      `${key}: a gear starts when its own device is fed`
    );
  }
  // Two devices, two instants: 5000 is the drop under the replicas a request landed on,
  // 400 is the block reaching the decode device at 6600, wrapped at the 6200 cycle. The
  // third cell is asked for nothing, so it has no class and stands still.
  const hold = (ms: number) =>
    `${((ms / STACK_TRAIN_TIMING.cycleMs) * 100).toFixed(2)}%`;
  const css = gearTurnCss(
    'probe',
    GEAR_STARTS['affinity:transfer'].map((start) =>
      start === undefined ? undefined : { start }
    ),
    STACK_TRAIN_TIMING.cycleMs
  );
  assert.ok(
    css.includes(`0%, ${hold(5000)} { transform: rotate(0turn); }`),
    css
  );
  assert.ok(
    css.includes(`0%, ${hold(400)} { transform: rotate(0turn); }`),
    css
  );
  assert.ok(css.includes('100% { transform: rotate(1turn); }'), css);
  assert.ok(
    css.includes(
      `animation: probe-1 ${STACK_TRAIN_TIMING.cycleMs}ms linear infinite`
    ),
    'the gear shares the train cycle'
  );
  assert.ok(!css.includes('probe-2'), 'an unasked device must not turn');
  assert.ok(
    /prefers-reduced-motion[^}]*\.probe-0, \.probe-1 \{ animation: none; \}/.test(
      css
    ),
    'the gears stop with motion disabled'
  );
  assert.equal(
    gearTurnCss(
      'probe',
      [undefined, undefined, undefined],
      STACK_TRAIN_TIMING.cycleMs
    ),
    '',
    'a still fleet has no stylesheet'
  );
  // The phone carries no trains, so its devices stay still.
  assert.deepEqual(gearStarts([]), [undefined, undefined, undefined]);
});

test('the flow anchors are the box edges the figure draws', () => {
  assert.equal(CORPORATE_FLOW.spineX, spineX, 'the spine is the tiles centre');
  assert.equal(CORPORATE_FLOW.clientCenters.join(), callerCenters.join());
  assert.equal(CORPORATE_FLOW.clientBottom, callerBottom);
  assert.equal(CORPORATE_FLOW.gatewayTop, gateway.y);
  assert.equal(CORPORATE_FLOW.routeTop, lb.y + lb.height);
  assert.equal(CORPORATE_FLOW.namespaceTop, namespace.y);
  assert.equal(CORPORATE_FLOW.podTop, pods[0].y);
  assert.equal(CORPORATE_FLOW.podBottom, pods[0].y + pods[0].height);
  // The fan spreads inside the zone, below its caption band and above the pods.
  assert.ok(
    CORPORATE_FLOW.fanBusY >= namespace.y + 40 &&
      CORPORATE_FLOW.fanBusY < CORPORATE_FLOW.podTop,
    'the fan bus runs between the caption band and the replicas'
  );
  // The jog to the spine hides under the gateway, and only that tile can hide it: a
  // token is a box, not a line, so its half-height must clear BOTH tile edges or half a
  // token escapes into the gap the reader watches (a flush jog leaked 1px).
  const tokenHalf = DIAGRAM_TOKEN_SIZE.flow / 2;
  assert.ok(
    CORPORATE_FLOW.gatewayJogY - gateway.y >= tokenHalf &&
      gateway.y + gateway.height - CORPORATE_FLOW.gatewayJogY >= tokenHalf,
    'the whole token clears both edges of the gateway on its way to the spine'
  );
});

test('a request rides the drawn hop from the gateway to the load balancer', () => {
  const hopTop = gateway.y + gateway.height;
  const hopBottom = lb.y;
  const drawn = desktop.lanes
    .flatMap((lane) => verticalRuns(lane.d))
    .filter(
      (run) => run.x === spineX && run.from === hopTop && run.to === hopBottom
    );
  assert.equal(drawn.length, 1, 'the figure draws the hop on the spine');
  for (const key of CONFIGS) {
    for (const train of requestTrains(configOf(key))) {
      const ridden = verticalRuns(train.d).some(
        (run) => run.x === spineX && run.from <= hopTop && run.to >= hopBottom
      );
      assert.ok(ridden, `${key}: a request rides the spine through the hop`);
    }
  }
});

test('a token never travels a column the figure does not draw', () => {
  const drawnColumns = new Set(
    CONFIGS.flatMap((key) =>
      corporateScene('desktop', configOf(key)).lanes.flatMap((lane) =>
        verticalRuns(lane.d)
      )
    ).map((run) => run.x)
  );
  for (const key of CONFIGS) {
    for (const train of routedTrains(configOf(key))) {
      for (const run of verticalRuns(train.d)) {
        if (opaqueTiles.some((tile) => covered(run, tile))) continue;
        assert.ok(
          drawnColumns.has(run.x),
          `${key}: a token descends at ${run.x}, which no lane draws`
        );
      }
    }
  }
});

test('mobile keeps the static figure', () => {
  for (const key of CONFIGS) {
    assert.deepEqual(stackTrains(configOf(key), 'mobile'), []);
  }
});

for (const key of CONFIGS) {
  test(`${key} trains ride the edges the story claims`, () => {
    const config = configOf(key);
    const trains = stackTrains(config);
    assert.equal(trains.length, TRAIN_COUNT[key], `${key}: train count`);
    assert.ok(trains.length > 0, 'a deployment animates at least one train');
    const delays = trains.map((train) => `${train.kind}:${train.delayMs}`);
    assert.equal(
      new Set(delays).size,
      delays.length,
      'delayMs values are distinct'
    );
    for (const train of trains) {
      // Round-robin's phases are its claim: a caller enters on a phase step, and the
      // router's dispatch leaves on the instant the caller's own leg cleared it.
      if (train.kind === 'token') {
        assert.equal(
          train.delayMs % TRAIN_PHASE_MS,
          0,
          'requests enter on phase steps, not drift'
        );
      } else if (train.kind === 'dispatch') {
        assert.equal(
          train.delayMs,
          ROUTER_CLEAR_MS,
          'a dispatch leaves when the request clears the router'
        );
      }
    }
    for (const train of trains) {
      if (train.kind === 'token') assertTokenRoute(train);
      else if (train.kind === 'dispatch') assertDispatchRoute(train);
      else if (train.kind === 'bind') assertBindRoute(train);
      else assertBlockRoute(train, key);
    }
    // Three roles in one causal chain: the callers in flight, the drop a landing
    // produced, and the cache move it produced.
    assert.ok(
      maxConcurrent(trains) <= CONCURRENCY[key],
      `${key} exceeds its ${CONCURRENCY[key]}-stream budget (${maxConcurrent(trains)})`
    );
  });
}

test('a drop fires only where a routed leg landed on its own column', () => {
  const landed = (config: StackConfig) =>
    new Set(routedTrains(config).map((train) => trainEndpoints(train.d)[1].x));
  for (const key of CONFIGS) {
    const config = configOf(key);
    const reached = landed(config);
    const drops = bindTrains(config);
    assert.ok(drops.length > 0, `${key}: the figure animates a landing`);
    for (const drop of drops) {
      const replica = trainEndpoints(drop.d)[0];
      assert.ok(
        reached.has(replica.x),
        `${key}: a drop fires under ${replica.x}, where no request landed`
      );
      // The drop leaves on the instant that leg lands, never on a beat of its own.
      assert.ok(
        routedTrains(config).some(
          (train) =>
            trainEndpoints(train.d)[1].x === replica.x &&
            train.delayMs + train.travelMs === drop.delayMs
        ),
        `${key}: the drop at ${replica.x} is not its request's landing`
      );
    }
    // Tier still drops: the store fills the cache, the replica still executes.
    assert.equal(
      drops.filter((drop) => drop.kind === 'bind').length,
      new Set(routedTrains(config).map((train) => trainEndpoints(train.d)[1].x))
        .size,
      `${key}: one drop per served replica`
    );
  }
});

// One call, two workers: the router's second leg is timed by the caller's own route,
// not by a hand-picked number — the share of that route above the router's bottom edge, at
// the crossing's pace. 528 of 952px ⇒ 4200 × 0.5546 = 2329ms. The dispatch is what stops
// a transfer from reading as "clients talk to the writer GPU": both workers receive the
// call, and the block only moves after both have it.
test('a transfer routes one call to both workers', () => {
  assert.equal(
    ROUTER_CLEAR_MS,
    2369,
    'the dispatch is 528/936 of the crossing'
  );
  for (const key of [
    'affinity:transfer',
    'roundrobin:transfer',
  ] as ConfigKey[]) {
    const config = configOf(key);
    const legs = routedTrains(config);
    assert.equal(legs.length, 2, `${key}: two legs for one call`);
    const dispatch = legs.find((train) => train.kind === 'dispatch');
    assert.ok(dispatch, `${key}: the router dispatches its own leg`);
    const [start, end] = trainEndpoints(dispatch.d);
    assert.equal(
      start.y,
      CORPORATE_FLOW.routeTop,
      `${key}: the dispatch leaves the router's own edge`
    );
    assert.equal(
      end.x,
      CORPORATE_FLOW.podCenters[1],
      `${key}: and lands on the peer`
    );
    const [block] = blockTrains(config);
    assert.ok(block, `${key}: the call moves its cache`);
    // Both devices are bound before the block leaves, and the block lands after them.
    for (const drop of bindTrains(config)) {
      assert.ok(
        drop.delayMs + drop.travelMs <= block.delayMs,
        `${key}: the block leaves before a device is bound`
      );
    }
    assert.ok(
      block.delayMs + block.travelMs >
        Math.max(...legs.map((leg) => leg.delayMs + leg.travelMs)),
      `${key}: the block lands after the call reached both workers`
    );
  }
});

/** A drop hangs on the OUTER side of the fleet: the side its request's arm arrives on, so
    the chips read as one stream through the replica instead of jumping across its column.
    A viewBox-side rule, not a taste: the request lane at a pod is already outside it. */
test('a drop hangs on the side its request arrives on', () => {
  let checked = 0;
  for (const key of CONFIGS) {
    const config = configOf(key);
    for (const drop of bindTrains(config)) {
      if (drop.kind !== 'bind') continue;
      const start = trainEndpoints(drop.d)[0];
      const request = routedTrains(config).find(
        (train) => trainEndpoints(train.d)[1].x === start.x
      );
      if (!request) continue;
      const arrival = trainEndpoints(request.lane)[1];
      const lane = trainEndpoints(drop.lane)[0];
      assert.equal(
        Math.sign(lane.x - start.x),
        Math.sign(arrival.x - start.x),
        `${key}: the drop at ${start.x} hangs opposite the request's arrival`
      );
      checked += 1;
    }
  }
  assert.ok(checked >= 12, `only ${checked} drops were compared to a request`);
});

test('the cache move crosses the fabric, clear of every device port', () => {
  for (const key of [
    'affinity:transfer',
    'roundrobin:transfer',
  ] as ConfigKey[]) {
    const [move] = blockTrains(configOf(key));
    assert.ok(move, `${key}: transfer draws its move`);
    const [start, end] = trainEndpoints(move.d);
    // Blocks ride ON their line, so the fabric gap between the zone wall and the pool
    // row holds the train — but no drop may be beside it.
    assert.equal(
      start.y,
      CORPORATE_FLOW.pool,
      'the move leaves a machine boundary'
    );
    assert.equal(end.y, CORPORATE_FLOW.pool, 'and enters the other one');
    const left = Math.min(start.x, end.x);
    const right = Math.max(start.x, end.x);
    assert.ok(
      start.y - CORPORATE_FLOW.moveRunY >= DIAGRAM_TOKEN_SIZE.flow / 2 + 4,
      'the fabric gap holds a block'
    );
    for (const port of CORPORATE_FLOW.podCenters) {
      assert.ok(
        port < left || port > right,
        `the move's span covers the device port at ${port}`
      );
      const gap = Math.min(Math.abs(port - left), Math.abs(port - right));
      assert.ok(
        gap >= MOVE_PORT_CLEARANCE,
        `the move runs ${gap} from the device port at ${port}`
      );
    }
  }
});

test('the cache move carries as many blocks as its route holds', () => {
  for (const key of CONFIGS) {
    for (const train of blockTrains(configOf(key))) {
      assert.ok(train.kind === 'block');
      // One pitch per further chip, plus half a chip of runway before the head.
      const needed =
        (train.tokens.length - 1) * STACK_TRAIN_STAGGER.spacingPx +
        DIAGRAM_TOKEN_SIZE.flow / 2;
      assert.ok(
        pathLength(train.d) >= needed,
        `${key}: the route holds ${pathLength(train.d)}px, the train needs ${needed}px`
      );
    }
  }
});

// The tier's store is one band up from the fleet: one block, at the request's pace.
test('the tier moves one block and the transfer moves three', () => {
  for (const key of ['affinity:tier', 'roundrobin:tier'] as ConfigKey[]) {
    const [block] = blockTrains(configOf(key));
    assert.ok(block && block.kind === 'block');
    assert.equal(
      block.tokens.length,
      1,
      `${key}: one block fits the 40px lane`
    );
    assert.equal(block.travelMs, 800, `${key}: one band, one beat`);
    assert.equal(
      block.delayMs,
      6000,
      `${key}: it leaves on the phase-2 landing`
    );
    assert.equal(
      block.d,
      cacheLane(configOf(key), 'desktop'),
      `${key}: the block rides the drawn lane`
    );
  }
  for (const key of [
    'affinity:transfer',
    'roundrobin:transfer',
  ] as ConfigKey[]) {
    const [block] = blockTrains(configOf(key));
    assert.ok(block && block.kind === 'block');
    assert.equal(
      block.tokens.length,
      3,
      `${key}: a prompt cache is many blocks`
    );
    assert.equal(block.travelMs, 1600, `${key}: the move takes a beat`);
    // 5000 = the second device's binding: a move is a rendezvous, so the block waits for
    // the destination to register instead of leaving on the request's own landing.
    assert.equal(
      block.delayMs,
      5000,
      `${key}: the block leaves once both devices are bound`
    );
  }
});

test('roundrobin starts every caller and visits a different arm each phase', () => {
  for (const key of ['roundrobin:local', 'roundrobin:tier'] as ConfigKey[]) {
    const trains = requestTrains(configOf(key));
    assert.equal(trains.length, 3, `${key}: one caller per phase`);
    assert.deepEqual(
      trains.map((train) => train.delayMs),
      [0, TRAIN_PHASE_MS, 2 * TRAIN_PHASE_MS]
    );
    const starts = trains.map((train) => trainEndpoints(train.d)[0].x);
    assert.equal(
      new Set(starts).size,
      3,
      `${key}: each phase starts at a different caller`
    );
    const arms = trains.map((train) => trainEndpoints(train.d)[1].x);
    assert.equal(new Set(arms).size, 3, `${key}: three different arms`);
  }
});

// The personal figure carries its own stream: one call leaves the caller's machine, and
// the same units settle from the process into the device under it. The guards read the
// scene's own edges, so a re-layout moves the trains and retimes nothing by hand.
for (const density of ['desktop', 'mobile'] as const) {
  test(`the personal figure streams one call (${density})`, () => {
    const scene = personalScene(density);
    const flow = personalFlow(density);
    const trains = personalTrains(density);
    assert.deepEqual(
      trains.map((train) => train.kind),
      ['token', 'bind'],
      'one request, then the drop it produced'
    );

    const [request, bind] = trains;
    assert.deepEqual(trainEndpoints(request.d), [
      { x: flow.spineX, y: flow.callerBottom },
      { x: flow.spineX, y: flow.runtimeTop },
    ]);
    assert.deepEqual(trainEndpoints(bind.d), [
      { x: flow.spineX, y: flow.runtimeBottom },
      { x: flow.spineX, y: flow.hardwareTop },
    ]);

    // The drop leaves on the request's own arrival: one cause, one effect, in order.
    assert.equal(request.delayMs, 0);
    assert.equal(bind.delayMs, request.travelMs);

    // The device's gear turns from the drop that reaches it — not from the request, and
    // not from the caller — and keeps turning for the rest of the cycle.
    const arrival =
      (bind.delayMs + bind.travelMs) % PERSONAL_TRAIN_TIMING.cycleMs;
    assert.deepEqual(
      leadGearTurn(trains, flow.hardwareTop, PERSONAL_TRAIN_TIMING.cycleMs),
      { start: arrival }
    );
    assert.equal(
      leadGearTurn(trains, flow.callerBottom, PERSONAL_TRAIN_TIMING.cycleMs),
      undefined,
      'a box nothing lands on turns no gear'
    );
    const began = ((arrival / PERSONAL_TRAIN_TIMING.cycleMs) * 100).toFixed(2);
    assert.ok(
      gearTurnCss(
        'lead',
        [leadGearTurn(trains, flow.hardwareTop, PERSONAL_TRAIN_TIMING.cycleMs)],
        PERSONAL_TRAIN_TIMING.cycleMs
      ).includes(`0%, ${began}% { transform: rotate(0turn); }`),
      'the gear starts on that arrival'
    );
    assert.ok(
      bind.delayMs + bind.travelMs <=
        PERSONAL_TRAIN_TIMING.cycleMs - PERSONAL_TRAIN_TIMING.fadeMs,
      'the drop lands before the chips fade'
    );

    // Chips ride one berth EAST of the spine: the drawn lane and the label keep it.
    for (const lane of trains.flatMap((train) =>
      train.kind === 'block' ? [] : [train.lane]
    )) {
      for (const point of trainPoints(lane)) {
        assert.equal(point.x, flow.spineX + STACK_LANE_BERTH, lane);
      }
    }
    for (const train of trains) {
      // The route holds the units it carries before the head.
      const needed =
        (train.tokens.length - 1) * STACK_TRAIN_STAGGER.spacingPx +
        DIAGRAM_TOKEN_SIZE.flow / 2;
      assert.ok(
        pathLength(train.d) >= needed,
        `${train.kind}: ${pathLength(train.d)}px holds ${train.tokens.length} units`
      );
    }

    // The label names the hop and ends left of the chips' lane, never under it.
    const label = scene.notes[0];
    assert.equal(label.anchor, 'end');
    assert.ok(label.x <= flow.spineX - STACK_LANE_BERTH / 2, label.text);

    // A figure with no trains turns nothing — the gear is a claim about this stream.
    assert.equal(
      leadGearTurn([], flow.hardwareTop, PERSONAL_TRAIN_TIMING.cycleMs),
      undefined
    );
  });
}
