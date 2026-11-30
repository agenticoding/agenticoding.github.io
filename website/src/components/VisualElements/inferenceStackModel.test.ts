import assert from 'node:assert/strict';
import test from 'node:test';
import { DIAGRAM_ARROW_TIP_TRIM, trimPathEnd } from './diagramGeometryCore.ts';
import {
  DIAGRAM_ICON_SIZE,
  DIAGRAM_MARKER,
  DIAGRAM_SPACE,
  DIAGRAM_STROKE,
  TILE_TYPE,
  slotCellWidth,
} from './diagramScale.ts';
import { hasAchromaticInk } from './emojiAssets.ts';
import { STACK_LANE_BERTH } from './inferenceStackMotion.ts';
import {
  CACHE_MOVES,
  DEFAULT_CONFIG,
  ROUTING,
  STACK_CONFIGS,
  STACK_STROKE,
  STACK_TIP_INSET,
  cacheLane,
  corporateScene,
  configKey,
  personalScene,
  stackSpec,
  type CacheMove,
  type ConfigKey,
  type RoutingPolicy,
  type StackConfig,
  type StackDensity,
  type StackNote,
  type StackScene,
  type StackTile,
} from './inferenceStackModel.ts';

/** The six deployments, read from the spec table so a test loop cannot drift from it. */
const CONFIGS = Object.keys(STACK_CONFIGS) as ConfigKey[];

/** The rails' ids. The deployments are their cross product, never a fourth name. */
const ROUTES = Object.keys(ROUTING) as RoutingPolicy[];
const MOVES = Object.keys(CACHE_MOVES) as CacheMove[];

function configOf(key: ConfigKey): StackConfig {
  const [routing, cache] = key.split(':') as [RoutingPolicy, CacheMove];
  return { routing, cache };
}

/** The pool row is the last band; a deployment divides it, so its tiles are found by
    the row they sit on, not by their titles. */
const poolRowY = (scene: StackScene) =>
  Math.max(...scene.tiles.map((tile) => tile.y));
const poolRow = (scene: StackScene) =>
  scene.tiles.filter((tile) => tile.y === poolRowY(scene));

// Invariants of the two reference stacks, asserted against the layer contract rather
// than against coordinates: a re-layout may move every tile as long as the stacks
// still say what they are supposed to say, nothing overlaps the canvas, and no
// annotation lands on a shape.

const DENSITIES: readonly StackDensity[] = ['desktop', 'mobile'];

/** Room a shape needs from the canvas edge: a shape on the edge clips its stroke. */
const CANVAS_MARGIN = 16;

const tilesOf = (scene: StackScene) => scene.tiles.map((tile) => tile.title);

const isPod = (title: string) => /^Pod /.test(title);

/** The cache state a replica prints: the last detail line of its tile. */
function podStates(scene: StackScene): string[] {
  const lastDetail = (detail: StackTile['detail']) =>
    typeof detail === 'string' ? detail : (detail ?? ['']).slice(-1)[0];
  return scene.tiles
    .filter((tile) => isPod(tile.title))
    .map((tile) => lastDetail(tile.detail));
}

/** The detail lines of a tile, whichever layout it uses. */
const detailLines = (detail: StackTile['detail']): readonly string[] =>
  typeof detail === 'string' ? [detail] : (detail ?? []);

function assertInsideCanvas(scene: StackScene, label: string) {
  const boxes = [
    ...scene.tiles.map((tile) => ({ name: tile.title, ...tile })),
    ...scene.regions.map((region) => ({
      name: region.label?.text ?? 'zone',
      ...region,
    })),
    ...scene.stores.map((store) => ({ name: store.title, ...store })),
  ];
  for (const box of boxes) {
    assert.ok(
      box.x >= CANVAS_MARGIN &&
        box.y >= CANVAS_MARGIN &&
        box.x + box.width <= scene.width - CANVAS_MARGIN &&
        box.y + box.height <= scene.height - CANVAS_MARGIN,
      `${label}: ${box.name} does not keep the ${CANVAS_MARGIN}px canvas margin`
    );
  }
}

/** Estimated text box: 11px mono advance plus its 0.06em track. */
function noteBox(note: StackNote) {
  const width = note.text.length * TILE_TYPE.detail * 0.6 * 1.06;
  const x =
    note.anchor === 'middle'
      ? note.x - width / 2
      : note.anchor === 'end'
        ? note.x - width
        : note.x;
  return {
    x,
    y: note.y - TILE_TYPE.detail,
    width,
    height: TILE_TYPE.detail + 4,
  };
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

function assertNotesClear(scene: StackScene, label: string) {
  for (const note of scene.notes) {
    const box = noteBox(note);
    assert.ok(
      box.x >= 0 && box.x + box.width <= scene.width,
      `${label}: "${note.text}" leaves the canvas`
    );
    for (const tile of scene.tiles) {
      assert.ok(
        !overlaps(box, tile),
        `${label}: "${note.text}" lands on ${tile.title}`
      );
    }
    for (const store of scene.stores) {
      assert.ok(
        !overlaps(box, store),
        `${label}: "${note.text}" lands on the ${store.title} store`
      );
    }
  }
  for (const region of scene.regions) {
    if (region.label) {
      const box = noteBox({ ...region.label, anchor: 'start' });
      assert.ok(
        box.x >= region.x &&
          box.x + box.width <= region.x + region.width &&
          box.y >= region.y,
        `${label}: region label "${region.label.text}" does not fit its region`
      );
    }
    // Content starts below the band, so a name would have air above it. An unnamed
    // zone keeps the band for what crosses it: the phone's fan arms.
    for (const tile of scene.tiles) {
      const inside =
        tile.x >= region.x &&
        tile.x + tile.width <= region.x + region.width &&
        tile.y >= region.y &&
        tile.y + tile.height <= region.y + region.height;
      if (inside) {
        assert.ok(
          tile.y >= region.y + 40,
          `${label}: ${tile.title} crowds the region label band`
        );
      }
    }
  }
}

function assertNoTileOverlap(scene: StackScene, label: string) {
  // A store is a tile in every sense but its row, so it must clear the fleet and its
  // neighbours the same way the flow boxes do.
  const shapes = [...scene.tiles, ...scene.stores];
  for (let a = 0; a < shapes.length; a += 1) {
    for (let b = a + 1; b < shapes.length; b += 1) {
      const first = shapes[a];
      const second = shapes[b];
      assert.ok(
        !overlaps(first, second),
        `${label}: ${first.title} overlaps ${second.title}`
      );
    }
  }
}

/** A tile is sized by its copy, so a row shares one height and nothing is padded out. */
function assertTileSizing(scene: StackScene, label: string) {
  for (const tile of [...scene.tiles, ...scene.stores]) {
    assert.equal(
      tile.height % 8,
      0,
      `${label}: ${tile.title} is off the 8px grid`
    );
    assert.ok(
      tile.height >= 64,
      `${label}: ${tile.title} is under the tile floor`
    );
  }
  const rows = new Map<number, number>();
  for (const tile of scene.tiles) {
    const height = rows.get(tile.y);
    if (height === undefined) rows.set(tile.y, tile.height);
    else
      assert.equal(
        height,
        tile.height,
        `${label}: ${tile.title} breaks its row height`
      );
  }
}

/** The unit cells a pool row draws, in scene order: the kit splits a box's content box
    evenly, so a cell's span follows from the tile and its label count. */
function poolCells(row: readonly StackTile[]) {
  return row.flatMap((tile) =>
    (tile.slots ?? []).map((label, index) => {
      const cell = slotCellWidth(tile.width, tile.slots?.length ?? 1);
      const x =
        tile.x +
        DIAGRAM_SPACE.tilePadding +
        index * (cell + DIAGRAM_SPACE.iconGap);
      return { key: `${tile.title}:${label}`, x, to: x + cell };
    })
  );
}

function cellHolding(row: readonly StackTile[], x: number) {
  return poolCells(row).find((cell) => x >= cell.x && x <= cell.to);
}

/** The vertical runs of a lane, in the M/H/V dialect the figure draws. */
function verticalRunsOf(d: string) {
  const parts = d.trim().split(/\s+/);
  const runs: { x: number; from: number; to: number }[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < parts.length; ) {
    const command = parts[i];
    const fromY = y;
    if (command === 'M') {
      x = Number(parts[i + 1]);
      y = Number(parts[i + 2]);
      i += 3;
      continue;
    }
    if (command === 'H') {
      x = Number(parts[i + 1]);
      i += 2;
    } else {
      y = Number(parts[i + 1]);
      runs.push({ x, from: Math.min(fromY, y), to: Math.max(fromY, y) });
      i += 2;
    }
  }
  return runs;
}

/** The zone's bottom wall. */
function namespaceBottom(scene: StackScene) {
  return scene.regions[0].y + scene.regions[0].height;
}

/** Every deployment draws one drop per replica: from the replica's bottom edge down
    its own column onto the machine boundary. */
function dropsOf(scene: StackScene) {
  const poolTop = poolRow(scene)[0].y;
  const pods = scene.tiles.filter((tile) => isPod(tile.title));
  const podBottom = pods[0].y + pods[0].height;
  return scene.lanes
    .filter((lane) => Number(lane.d.trim().split(/\s+/)[2]) === podBottom)
    .map((lane) => verticalRunsOf(lane.d))
    .filter(
      (runs) =>
        runs.length === 1 &&
        runs[0].from === podBottom &&
        runs[0].to === poolTop
    );
}

for (const density of DENSITIES) {
  test(`personal stack (${density}) keeps one machine, one boundary`, () => {
    const scene = personalScene(density);
    assertInsideCanvas(scene, `personal ${density}`);
    assertNoTileOverlap(scene, `personal ${density}`);
    assertNotesClear(scene, `personal ${density}`);
    assertTileSizing(scene, `personal ${density}`);

    // One column, top to bottom: the caller, the process, the device it runs on. The
    // point of the tier is that nothing sits between the caller and the process, so no
    // gateway, no router, and no proxy that would only re-expose a loopback port.
    const titles = tilesOf(scene);
    assert.deepEqual(titles, ['Clients', 'Runtime + model', 'Hardware']);
    assert.ok(!titles.includes('Gateway'));
    assert.ok(!titles.includes('Load balance'));
    // The caller is one row of traffic shapes; the runtime names the model it holds with
    // a house glyph (a violet tile cannot carry OpenMoji's full-colour art); and the
    // device is the only box that works, so it is the only one that carries the gear.
    const caller = scene.tiles[0];
    assert.equal(caller.leadMark, undefined);
    assert.equal(caller.systemIcon, 'apps', 'the tile names software');
    // One region is the machine boundary; the runtime and hardware live inside it.
    assert.equal(scene.regions.length, 1);
    const machine = scene.regions[0];
    const hosts = (title: string) => {
      const tile = scene.tiles.find((candidate) => candidate.title === title);
      assert.ok(tile);
      return (
        tile.x >= machine.x &&
        tile.x + tile.width <= machine.x + machine.width &&
        tile.y >= machine.y &&
        tile.y + tile.height <= machine.y + machine.height
      );
    };
    assert.ok(hosts('Runtime + model'), 'runtime sits inside the machine');
    assert.ok(hosts('Hardware'), 'hardware sits inside the machine');
    // The caption must end before the lane that crosses its band: a label under a flow
    // reads as text painted on the arrow.
    const caption = machine.label;
    assert.ok(caption, `${density}: the machine keeps its name`);
    const captionBox = noteBox({ ...caption, anchor: 'start' });
    assert.ok(
      captionBox.x + captionBox.width < scene.width / 2,
      `${density}: the machine caption crosses the lane`
    );

    // The process is bound to the device under it: one vertical, from the runtime's
    // bottom edge onto the hardware's top edge — the in-house binding, one size down.
    const runtime = scene.tiles.find(
      (tile) => tile.title === 'Runtime + model'
    );
    const hardware = scene.tiles.find((tile) => tile.title === 'Hardware');
    assert.ok(runtime && hardware);
    assert.equal(
      runtime.systemIcon,
      'layers',
      `${density}: the model's layers`
    );
    assert.equal(runtime.icon, undefined);
    assert.ok(hardware.y > runtime.y, `${density}: the device sits below`);
    const binds = scene.lanes.filter((lane) => {
      const runs = verticalRunsOf(lane.d);
      return (
        runs.length === 1 &&
        runs[0].from === runtime.y + runtime.height &&
        runs[0].to === hardware.y
      );
    });
    assert.equal(binds.length, 1, `${density}: the process binds its device`);

    // The hop's label ends left of the spine, because the request's chips ride one
    // berth EAST of it: a caption on the east side would sit under the stream.
    const protocol = scene.notes[0];
    assert.equal(protocol.anchor, 'end');
    const label = noteBox(protocol);
    assert.ok(
      label.x + label.width < scene.width / 2,
      `${density}: the hop's label crosses the lane`
    );

    // Pinned: the figure keeps the in-house band's width and one fixed height. The two
    // hops are equal (72 each), because each carries the same three units.
    assert.equal(scene.width, density === 'desktop' ? 424 : 360);
    assert.equal(scene.height, 424);
    assert.equal(
      runtime.y - caller.y - caller.height,
      72,
      `${density}: the caller's hop`
    );
    assert.equal(
      hardware.y - runtime.y - runtime.height,
      72,
      `${density}: the drop`
    );
  });
}

for (const density of DENSITIES) {
  test(`in-house stack (${density}) keeps gateway, service and fleet apart`, () => {
    const scene = corporateScene(density);
    assertInsideCanvas(scene, `in-house ${density}`);
    assertNoTileOverlap(scene, `in-house ${density}`);
    assertNotesClear(scene, `in-house ${density}`);
    assertTileSizing(scene, `in-house ${density}`);

    const titles = tilesOf(scene);
    assert.ok(titles.includes('Gateway'));
    assert.ok(titles.includes('Load balance'));
    assert.ok(titles.includes('Accelerator pool'));
    // A fleet, not a single server: the tier exists to run more than one replica.
    const pods = titles.filter(isPod);
    assert.ok(pods.length >= 3, 'at least three replicas are drawn');
    // Every replica sits inside the serving namespace region.
    const namespace = scene.regions[0];
    for (const tile of scene.tiles.filter((candidate) =>
      isPod(candidate.title)
    )) {
      assert.ok(
        tile.x >= namespace.x &&
          tile.x + tile.width <= namespace.x + namespace.width
      );
    }
  });
}

// The canvas is a hard constraint: a deployment changes the architecture, never the
// frame, so switching rails cannot make the page jump.
test('the six deployments share one canvas and one region set', () => {
  for (const density of DENSITIES) {
    const base = corporateScene(density, DEFAULT_CONFIG);
    for (const key of CONFIGS) {
      const scene = corporateScene(density, configOf(key));
      assert.equal(scene.width, base.width, `${key} at ${density}: width`);
      assert.equal(scene.height, base.height, `${key} at ${density}: height`);
      assert.deepEqual(
        scene.regions,
        base.regions,
        `${key} at ${density}: the zone walls never move`
      );
    }
    // Pinned, because every route and every band is measured against these. The
    // desktop canvas lost the zone entry and the floor; the phone lost 32px of wall and
    // spends 136 on its seam, 88 of them on the tier's store.
    assert.equal(base.width, density === 'desktop' ? 864 : 360);
    assert.equal(base.height, density === 'desktop' ? 808 : 792);
  }
});

test('a deployment changes the pool row and the copy, never another box', () => {
  const boxes = (scene: StackScene) => {
    const poolY = poolRowY(scene);
    return scene.tiles
      .filter((tile) => tile.y !== poolY)
      .map(
        ({ title, x, y, width, height }) =>
          `${title} ${x},${y} ${width}x${height}`
      );
  };
  for (const density of DENSITIES) {
    const base = corporateScene(density, DEFAULT_CONFIG);
    const baseRow = poolRow(base);
    for (const key of CONFIGS) {
      const scene = corporateScene(density, configOf(key));
      assert.deepEqual(
        boxes(scene),
        boxes(base),
        `${key} at ${density}: a box moved above the pool row`
      );
      // The row keeps its band and its height however the deployment divides it.
      for (const tile of poolRow(scene)) {
        assert.equal(
          tile.y,
          baseRow[0].y,
          `${key}: ${tile.title} keeps the row y`
        );
        assert.equal(
          tile.height,
          baseRow[0].height,
          `${key}: ${tile.title} keeps the row height`
        );
      }
    }
  }
});

test('every deployment keeps its tiles inside the canvas, clear of each other', () => {
  for (const key of CONFIGS) {
    for (const density of DENSITIES) {
      const scene = corporateScene(density, configOf(key));
      const label = `${key} ${density}`;
      assertInsideCanvas(scene, label);
      assertNoTileOverlap(scene, label);
      assertNotesClear(scene, label);
      assertTileSizing(scene, label);
    }
  }
});

// The row is the fleet's partition, so it fills the band and gives each replica one
// cell — in every deployment, whatever the cache does.
test('the pool row fills the band and divides into one unit per replica', () => {
  for (const key of CONFIGS) {
    const config = configOf(key);
    const spec = stackSpec(config);
    const scene = corporateScene('desktop', config);
    const row = poolRow(scene);
    const filled =
      row.reduce((sum, tile) => sum + tile.width, 0) +
      DIAGRAM_SPACE.iconGap * (row.length - 1);
    assert.equal(
      filled,
      scene.width - CANVAS_MARGIN * 2,
      `${key}: the pool row must fill the band`
    );
    // The scene draws the spec: same tiles, copy and cells in the same order.
    assert.deepEqual(
      row.map((tile) => [tile.title, tile.detail, tile.slots]),
      spec.pool.map((cell) => [cell.title, cell.detail, cell.slots])
    );
    const pods = scene.tiles.filter((tile) => isPod(tile.title));
    const units = row.flatMap((tile) => tile.slots ?? []);
    assert.equal(units.length, pods.length, `${key}: one unit per replica`);
    assert.deepEqual(
      row.map((tile) => (tile.slots ?? []).length),
      [3],
      `${key}: one band of three devices`
    );
    // The binding is not a label: no unit names a replica, the drawn drop carries it.
    for (const unit of units) {
      assert.ok(
        !/\bPod\b/i.test(unit),
        `${key}: "${unit}" states the binding as a label instead of drawing it`
      );
    }
    // The replica prints the device this deployment gives it.
    for (const pod of pods) {
      assert.ok(
        detailLines(pod.detail).some((line) => line.includes(spec.podDevice)),
        `${key}: ${pod.title} does not print ${spec.podDevice}`
      );
    }
  }
});

test('every replica is bound to its own device by a drawn drop', () => {
  for (const density of DENSITIES) {
    for (const key of CONFIGS) {
      const scene = corporateScene(density, configOf(key));
      const pods = scene.tiles.filter((tile) => isPod(tile.title));
      const row = poolRow(scene);
      const cells = poolCells(row);
      const drops = dropsOf(scene);
      // The old tier exemption was the bug: a tier deployment still drops, on both
      // canvases — the store stands beside the drops, never across them.
      assert.equal(
        drops.length,
        3,
        `${key} at ${density}: one drop per replica`
      );
      assert.equal(drops.length, pods.length);
      pods.forEach((pod, replica) => {
        const centre = pod.x + pod.width / 2;
        const drop = drops.find((runs) => runs[0].x === centre);
        assert.ok(
          drop,
          `${key} at ${density}: ${pod.title} has a drop down its own column`
        );
        const cell = cellHolding(row, centre);
        assert.ok(cell, `${key}: the drop head lands over a device, not a gap`);
        assert.equal(
          cell.key,
          cells[replica].key,
          `${key}: ${pod.title} points at ${cell.key}, not its own device`
        );
      });
      // The drop's head lands on the machine boundary, the row's top edge.
      assert.equal(
        drops[0][0].to,
        row[0].y,
        `${key}: the head lands on the row`
      );
    }
  }
});

// The wall is a boundary, not decoration: only the drops and the tier lane cross it.
test('the zone wall is cut only by the drops — and by the tier lane', () => {
  for (const key of CONFIGS) {
    const config = configOf(key);
    const scene = corporateScene('desktop', config);
    const wall = namespaceBottom(scene);
    const cuts = [
      ...new Set(
        scene.lanes
          .flatMap((lane) => verticalRunsOf(lane.d))
          .filter((run) => run.from <= wall && run.to >= wall)
          .map((run) => run.x)
      ),
    ].sort((a, b) => a - b);
    const drops = scene.tiles
      .filter((tile) => isPod(tile.title))
      .map((pod) => pod.x + pod.width / 2)
      .sort((a, b) => a - b);
    const lane = cacheLane(config, 'desktop');
    const tierCut = lane ? verticalRunsOf(lane).map((run) => run.x) : [];
    assert.deepEqual(
      cuts,
      [...drops, ...tierCut].sort((a, b) => a - b),
      `${key}: a stranger's lane cuts the wall`
    );
    if (config.cache === 'tier') {
      assert.deepEqual(tierCut, [392], `${key}: the cache lane's column`);
    }
  }
});

test('the pod detail names the deployment cache story', () => {
  const states: Record<ConfigKey, readonly string[]> = {
    'affinity:local': ['cache A', 'empty', 'cache B'],
    'affinity:transfer': ['cache A', 'cache A', 'empty'],
    'affinity:tier': ['cache A', 'empty', 'cache B'],
    'roundrobin:local': ['no state', 'no state', 'no state'],
    'roundrobin:transfer': ['cache A', 'cache A', 'cache B'],
    'roundrobin:tier': ['tiered', 'tiered', 'tiered'],
  };
  for (const key of CONFIGS) {
    for (const density of DENSITIES) {
      assert.deepEqual(
        podStates(corporateScene(density, configOf(key))),
        states[key],
        `${key} at ${density}: replica state`
      );
    }
  }
});

// A peer handoff copies: the destination generates from the blocks and the source keeps
// them as its own prefix cache, so both ends state the conversation. A role is chosen per
// call and belongs to no machine, so no replica, band or phone line labels one.
test('a peer handoff states the cache, not a role', () => {
  for (const key of [
    'affinity:transfer',
    'roundrobin:transfer',
  ] as ConfigKey[]) {
    const spec = stackSpec(configOf(key));
    assert.match(spec.sentence, /NVLink or RDMA/, `${key}: the move`);
    assert.match(spec.sentence, /peer/, `${key}: the destination is a peer`);
    assert.doesNotMatch(
      spec.poolMobile,
      /prefill|decode/,
      `${key}: the phone's one line names no pool`
    );
    for (const state of spec.podStates)
      assert.doesNotMatch(
        state,
        /prefill|decode/,
        `${key}: a replica carries a role word`
      );
    assert.equal(
      spec.podStates[0],
      spec.podStates[1],
      `${key}: both ends hold the same blocks`
    );
    assert.equal(
      spec.podDevice,
      '1 GPU',
      `${key}: a peer needs a whole device`
    );
  }
});

// A cache move must be visible on whichever canvas the reader gets. The desktop draws a
// peer move as the block train and a tier as its lane; the phone carries no trains, so it
// draws BOTH moves as a lane, and the tier also stands its store in the seam.
test('every canvas draws the cache move it claims', () => {
  const violet = (scene: StackScene) =>
    scene.lanes.filter((lane) => lane.tone === 'violet').map((lane) => lane.d);
  for (const key of CONFIGS) {
    const config = configOf(key);
    for (const density of DENSITIES) {
      const scene = corporateScene(density, config);
      const label = `${key} at ${density}`;
      const lanes = violet(scene);
      if (config.cache === 'local') {
        assert.deepEqual(lanes, [], `${label}: no block moves`);
        assert.equal(scene.stores.length, 0, `${label}: no store`);
        continue;
      }
      if (config.cache === 'tier') {
        assert.equal(
          scene.stores.length,
          1,
          `${label}: the tier stands a store`
        );
        assert.equal(lanes.length, 1, `${label}: the tier draws its lane`);
        if (density === 'desktop')
          assert.equal(lanes[0], cacheLane(config, density));
        continue;
      }
      assert.equal(scene.stores.length, 0, `${label}: a move needs no store`);
      // The desktop's peer move is a train, so it draws no scene lane there.
      assert.equal(
        lanes.length,
        density === 'mobile' ? 1 : 0,
        `${label}: the peer move is drawn once`
      );
    }
  }
});

// The store never divides the pool row: four boxes cannot land on three replica
// columns, so it is a kit tile in the fabric seam instead (page gpu-pool-affinity).
test('the store is a kit tile in the fabric seam, clear of the drops', () => {
  const scene = corporateScene('desktop', {
    routing: 'affinity',
    cache: 'tier',
  });
  const [store] = scene.stores;
  assert.ok(store, 'desktop tier draws one store');
  assert.deepEqual(
    { x: store.x, width: store.width, height: store.height },
    { x: 176, width: 240, height: 72 },
    'the store keeps its footprint in the seam'
  );
  // The same anatomy as every other box: a title, a lead glyph, one line of copy.
  assert.equal(store.title, 'KV tier');
  assert.equal(store.systemIcon, 'store');
  assert.equal(store.tone, 'violet');
  assert.equal(store.slots, undefined, 'the media are copy, not parts');
  const row = poolRow(scene);
  assert.ok(
    store.y + store.height < row[0].y,
    'the store never enters the pool row'
  );
  // Equal air above and below, or the store reads as the machine's header.
  assert.equal(store.y - namespaceBottom(scene), 16, 'air above the store');
  assert.equal(row[0].y - (store.y + store.height), 16, 'air below the store');
  const near = scene.tiles
    .filter((tile) => isPod(tile.title))
    .slice(0, 2)
    .map((pod) => pod.x + pod.width / 2);
  // Both drop lines AND the chips that ride one berth outside them keep a tile gap.
  assert.ok(store.x - near[0] >= 16, 'the west drop is too close to the store');
  assert.ok(
    near[1] - (store.x + store.width) >= 16,
    'the east drop is too close to the store'
  );
  assert.ok(
    store.x - (near[0] - STACK_LANE_BERTH) >= 16,
    'the west chip is too close to the store'
  );
  assert.ok(
    near[1] + STACK_LANE_BERTH - (store.x + store.width) >= 16,
    'the east chip is too close to the store'
  );
  // The phone spends the same seam on the same store, sized by the window it has: the
  // drops own the columns, so the phone store is the space between two of them — the
  // mark stacked over the tier's name, one medium per line, everything on the axis.
  const [phoneStore] = corporateScene('mobile', {
    routing: 'affinity',
    cache: 'tier',
  }).stores;
  assert.ok(phoneStore, 'the phone draws the tier too');
  assert.equal(phoneStore.title, 'KV tier');
  assert.equal(phoneStore.iconLayout, 'above', 'the mark goes over the title');
  assert.equal(phoneStore.textAlign, 'center', 'a narrow box centres its copy');
  assert.equal(phoneStore.systemIcon, 'store');
  // One media claim, two layouts: the phone splits the desktop's line, never rewrites it.
  assert.deepEqual(phoneStore.detail, bandDetail(store).split(' · '));
  assert.equal(
    phoneStore.height,
    120,
    'a glyph, a title and three media lines'
  );
  const phoneDrops = dropsOf(
    corporateScene('mobile', { routing: 'affinity', cache: 'tier' })
  ).map((runs) => runs[0].x);
  assert.equal(phoneDrops.length, 3, 'the drops the store must not hide');
  assert.ok(
    phoneStore.x - phoneDrops[0] >= 8,
    'the west drop is too close to the phone store'
  );
  assert.ok(
    phoneDrops[1] - (phoneStore.x + phoneStore.width) >= 8,
    'the east drop is too close to the phone store'
  );
});

test('the tier lane runs from the store into its replica', () => {
  for (const key of ['affinity:tier', 'roundrobin:tier'] as ConfigKey[]) {
    const config = configOf(key);
    const scene = corporateScene('desktop', config);
    const [store] = scene.stores;
    const d = cacheLane(config, 'desktop');
    assert.ok(d, `${key}: the tier draws its lane`);
    const [run] = verticalRunsOf(d);
    assert.equal(run.x, 392, `${key}: the lane's column`);
    assert.equal(
      run.to,
      store.y,
      `${key}: the lane leaves the store's top edge`
    );
    const podTwo = scene.tiles.filter((tile) => isPod(tile.title))[1];
    assert.equal(
      run.from,
      podTwo.y + podTwo.height,
      `${key}: the lane lands on Pod 2's bottom edge`
    );
    assert.ok(
      run.x >= podTwo.x && run.x <= podTwo.x + podTwo.width,
      `${key}: the lane lands over Pod 2`
    );
    // The lane leaves the store's own span, so it reads as attached to it.
    assert.ok(run.x >= store.x && run.x <= store.x + store.width);
  }
  // The lane exists only where the store does, and the phone builds its own.
  assert.equal(
    cacheLane({ routing: 'affinity', cache: 'local' }, 'desktop'),
    undefined
  );
  assert.equal(
    cacheLane({ routing: 'affinity', cache: 'tier' }, 'mobile'),
    undefined
  );
});

test('the phone draws each cache move as a lane', () => {
  const laneOf = (config: StackConfig) =>
    corporateScene('mobile', config).lanes.filter(
      (lane) => lane.tone === 'violet'
    );
  assert.deepEqual(laneOf({ routing: 'affinity', cache: 'local' }), []);

  const tier = corporateScene('mobile', { routing: 'affinity', cache: 'tier' });
  const [store] = tier.stores;
  const podTwo = tier.tiles.filter((tile) => isPod(tile.title))[1];
  const [tierLane] = tier.lanes.filter((lane) => lane.tone === 'violet');
  assert.ok(tierLane, 'the phone tier draws a lane');
  const [run] = verticalRunsOf(tierLane.d);
  assert.equal(run.from, podTwo.y + podTwo.height);
  assert.equal(run.to, store.y, 'the lane leaves the store top edge');
  // The lane lands over Pod 2 but never ON its drop: a cache move that shares a
  // binding's column would read as the binding itself.
  assert.ok(
    run.x > podTwo.x && run.x < podTwo.x + podTwo.width,
    'the lane lands over Pod 2'
  );
  assert.ok(
    run.x >= store.x && run.x <= store.x + store.width,
    'the lane leaves the store own span'
  );
  assert.notEqual(
    run.x,
    podTwo.x + podTwo.width / 2,
    'a block never rides a drop'
  );

  const transfer = corporateScene('mobile', {
    routing: 'affinity',
    cache: 'transfer',
  });
  const [move] = transfer.lanes.filter((lane) => lane.tone === 'violet');
  assert.ok(move, 'the phone transfer draws the block move');
  const pods = transfer.tiles.filter((tile) => isPod(tile.title));
  const ports = [...move.d.matchAll(/[MH] ([0-9.]+)/g)].map((match) =>
    Number(match[1])
  );
  assert.equal(ports.length, 2, 'the block move has a start and a peer port');
  ports.forEach((port, index) => {
    const pod = pods[index];
    assert.ok(
      port > pod.x && port < pod.x + pod.width,
      `the port at ${port} stands inside ${pod.title}`
    );
    assert.notEqual(port, pod.x + pod.width / 2, 'a block never rides a drop');
  });
  // A store and a move never share the seam: tier and transfer are different modes.
  assert.equal(transfer.stores.length, 0);
});

// A two-box split cannot sit on the grid: a 1-device box needs 288 and a 2-device box
// on the grid needs 560, and 288 + 560 > 832 (page stack-two-knobs). The row is one
// band in every deployment, so every cell is a replica column and every drop is centred.
test('every device cell is a replica column and every drop its centre', () => {
  for (const key of CONFIGS) {
    const scene = corporateScene('desktop', configOf(key));
    const row = poolRow(scene);
    assert.equal(row.length, 1, `${key}: the pool is one machine band`);
    const cells = poolCells(row);
    assert.equal(cells.length, 3, `${key}: three devices`);
    cells.forEach((cell, replica) => {
      assert.equal(cell.x, 32 + replica * 272, `${key}: cell ${replica} start`);
      assert.equal(cell.to - cell.x, 256, `${key}: cell ${replica} width`);
      assert.equal(
        (cell.x + cell.to) / 2,
        160 + replica * 272,
        `${key}: cell ${replica} centre`
      );
    });
    for (const runs of dropsOf(scene)) {
      const centre = runs[0].x;
      const cell = cellHolding(row, centre);
      assert.ok(cell, `${key}: the drop at ${centre} lands over a device`);
      assert.equal(
        (cell.x + cell.to) / 2,
        centre,
        `${key}: the drop at ${centre} must stand on its cell's centre`
      );
    }
  }
});

// The cache axis decides where blocks live, never how many devices serve them: one
// routing keeps one fleet band whatever the cache does. A peer move only tightens the
// device requirement — a MIG instance cannot be a peer of another instance — which is a
// hardware fact, not a partition. This is where the figure says that a separate prefill
// pool is a topology decision, not a cache one.
/** A band's one line of copy: a pool row authors a string, never a list. */
function bandDetail(row: StackTile): string {
  assert.equal(typeof row.detail, 'string', 'the band keeps one line of copy');
  return row.detail as string;
}

test('no cache move repartitions the fleet band', () => {
  for (const routing of ROUTES) {
    const bands = MOVES.map((cache) =>
      poolRow(corporateScene('desktop', { routing, cache }))
    ).map(([row]) => row);
    for (const band of bands.slice(1)) {
      assert.equal(band.width, bands[0].width, `${routing}: one band width`);
      assert.equal(band.height, bands[0].height, `${routing}: one band height`);
      assert.deepEqual(
        band.slots,
        bands[0].slots,
        `${routing}: one device shape`
      );
      assert.equal(band.slots.length, 3, `${routing}: three devices`);
    }
    const [local, peer, tier] = bands;
    assert.equal(
      bandDetail(local),
      bandDetail(tier),
      `${routing}: a tier keeps the fleet`
    );
    assert.notEqual(
      bandDetail(peer),
      bandDetail(local),
      `${routing}: a peer fleet says why it needs whole devices`
    );
    assert.match(
      bandDetail(peer),
      /NVLink or RDMA/,
      `${routing}: the peer needs a fabric`
    );
  }
});

// Both rails must reach the figure: every chip is labelled and the table is their
// cross product, so a cache story can never replace a routing story again.
test('the rails cover every deployment and every sentence fits the tile', () => {
  assert.deepEqual(ROUTES, ['affinity', 'roundrobin']);
  assert.deepEqual(MOVES, ['local', 'transfer', 'tier']);
  for (const id of ROUTES)
    assert.ok(ROUTING[id].chip.length > 0, `${id} has a chip`);
  for (const id of MOVES)
    assert.ok(CACHE_MOVES[id].chip.length > 0, `${id} has a chip`);

  const expected = ROUTES.flatMap((routing) =>
    MOVES.map((cache) => configKey({ routing, cache }))
  );
  assert.deepEqual([...CONFIGS].sort(), [...expected].sort());

  const sentences = new Set<string>();
  for (const key of CONFIGS) {
    const spec = stackSpec(configOf(key));
    assert.ok(spec.sentence.length > 0, `${key} has a sentence`);
    // 390px adds a fourth line at 140 characters, so the tile caps the sentence.
    assert.ok(
      spec.sentence.length <= 125,
      `${key}: the sentence is ${spec.sentence.length} chars`
    );
    assert.ok(
      !sentences.has(spec.sentence),
      `${key} reuses another pair's copy`
    );
    sentences.add(spec.sentence);
    assert.equal(configKey(configOf(key)), key);
  }
  assert.equal(configKey(DEFAULT_CONFIG), 'affinity:local');
});

test('a request starts at a caller, above the gateway', () => {
  for (const density of DENSITIES) {
    const scene = corporateScene(density);
    const gateway = scene.tiles.find((tile) => tile.title === 'Gateway');
    assert.ok(gateway);
    const callers = scene.tiles.filter((tile) => tile.y < gateway.y);
    assert.ok(callers.length >= 1, 'the request starts at a caller');
    for (const caller of callers) {
      assert.ok(
        caller.icon ?? caller.systemIcon,
        `${caller.title} carries a caller mark`
      );
      assert.ok(
        caller.y + caller.height <= gateway.y,
        `${caller.title} must end above the gateway`
      );
    }
    // One tile used to stand for every caller; the figure now names them.
    assert.ok(!tilesOf(scene).includes('Applications & users'));
  }
});

test('the control plane and the router carry their own icons', () => {
  for (const density of DENSITIES) {
    for (const title of ['Gateway', 'Load balance']) {
      const tile = corporateScene(density).tiles.find(
        (candidate) => candidate.title === title
      );
      assert.ok(
        tile?.icon ?? tile?.systemIcon,
        `${title} carries a lead icon at ${density}`
      );
    }
  }
});

test('no lane climbs out of the pool row', () => {
  for (const key of CONFIGS) {
    for (const density of DENSITIES) {
      const scene = corporateScene(density, configOf(key));
      const pool = scene.tiles.find((tile) => /pool$/.test(tile.title));
      assert.ok(pool);
      // No control path leaves the pool and climbs back: every lane begins above the
      // machine boundary, so the figure tells how a request comes in.
      for (const lane of scene.lanes) {
        const startY = Number(lane.d.split(' ')[2]);
        assert.ok(
          startY < pool.y,
          `${key} at ${density}: ${lane.d} climbs out of the pool`
        );
      }
    }
  }
});

// A tile's hue comes from its layer, never from its art. OpenMoji's palette has no
// teal, indigo or violet, so full-colour ink on a chromatic tile is a guaranteed
// clash; emoji are exempt from the design system, and a layer cannot drop its hue, so
// the ink is the only degree of freedom left.
test('a chromatic tile never carries full-colour ink', () => {
  const scenes = [
    ...DENSITIES.map((density) => personalScene(density)),
    ...CONFIGS.flatMap((key) =>
      DENSITIES.map((density) => corporateScene(density, configOf(key)))
    ),
  ];
  for (const scene of scenes) {
    for (const tile of scene.tiles) {
      if (tile.tone === 'neutral') continue;
      const ink = tile.icon;
      assert.ok(
        !ink || hasAchromaticInk(ink),
        `${tile.title} (${tile.tone}) carries ${ink?.label ?? ''} — use a system glyph or achromatic art`
      );
    }
  }
});

/** Monaspace Xenon's advance (0.62em) plus the label's .06em tracking. */
const LABEL_CHAR = TILE_TYPE.detail * (0.62 + 0.06);

/** A unit tile's inner insets: the mark column it reserves and the gutter after it. */
const SLOT_MARK_COLUMN = DIAGRAM_ICON_SIZE.tertiary + DIAGRAM_SPACE.slotMarkGap;

/** Room a label has inside its nested tile: the cell minus both insets, and minus the
    mark column when the unit draws one. Unmarked units centre their label. */
const slotLabelRoom = (tile: StackTile) =>
  slotCellWidth(tile.width, tile.slots?.length ?? 1) -
  DIAGRAM_SPACE.slotCellPadding * 2 -
  (tile.slotMark ? SLOT_MARK_COLUMN : 0);

test('the pool draws each device as a nested tile, and each device turns', () => {
  for (const key of CONFIGS) {
    for (const tile of poolRow(corporateScene('desktop', configOf(key)))) {
      // The box holds its units; it does not lead them with a glyph of its own.
      assert.equal(
        tile.icon,
        undefined,
        `${key}: ${tile.title} carries no lead ink: its cells are its ink`
      );
      assert.equal(tile.systemIcon, undefined);
      assert.equal(
        tile.slotMark,
        'device',
        `${key}: ${tile.title} draws its devices`
      );
      assert.ok(tile.slots?.length, `${key}: ${tile.title} names each device`);
    }
    // The phone draws the same three device cells on the same replica columns: the
    // split is the topology's own claim, not a desktop luxury. No unit mark: its gear
    // turns with the trains, which the phone does not carry.
    for (const tile of poolRow(corporateScene('mobile', configOf(key)))) {
      assert.equal(tile.slotMark, undefined);
      assert.equal(
        tile.slots?.length,
        3,
        `${key}: the phone pool names each device`
      );
      assert.equal(tile.icon, undefined);
    }
    const pods = corporateScene('desktop', configOf(key)).tiles.filter((tile) =>
      isPod(tile.title)
    );
    assert.ok(pods.length > 1, 'the fleet is drawn');
    for (const pod of pods) {
      assert.ok(pod.systemIcon, `${pod.title} carries a lead glyph`);
      assert.equal(
        pod.slotMark,
        undefined,
        'a replica is not a pool: only the devices turn'
      );
    }
  }
});

test('a whole-band pool row lines up with the replicas', () => {
  for (const key of CONFIGS) {
    const scene = corporateScene('desktop', configOf(key));
    const row = poolRow(scene);
    // A split row names its binding in the cells instead of trusting a column.
    if (row.length !== 1) continue;
    const [band] = row;
    const labels = band.slots ?? [];
    const pods = scene.tiles.filter((tile) => isPod(tile.title));
    assert.equal(labels.length, pods.length, `${key}: one cell per replica`);
    const cell = slotCellWidth(band.width, labels.length);
    labels.forEach((label, index) => {
      assert.equal(
        band.x +
          DIAGRAM_SPACE.tilePadding +
          index * (cell + DIAGRAM_SPACE.iconGap),
        pods[index].x,
        `${key}: "${label}" must sit under ${pods[index].title}`
      );
    });
  }
});

test('every slot label fits the unit tile it names', () => {
  for (const key of CONFIGS) {
    for (const density of DENSITIES) {
      for (const tile of poolRow(corporateScene(density, configOf(key)))) {
        for (const label of tile.slots ?? []) {
          assert.ok(
            [...label].length * LABEL_CHAR <= slotLabelRoom(tile),
            `${key} at ${density}: "${label}" is wider than its ${Math.round(
              slotLabelRoom(tile)
            )}px room inside the unit`
          );
        }
      }
    }
  }
});

// The trunk to the fan's bus drops through the zone's caption band on the spine, so the
// caption has to end before it — otherwise a request lane cuts through the zone's name.
test('the zone caption ends before the lane that crosses its band', () => {
  const scene = corporateScene('desktop');
  const caption = scene.regions[0].label;
  assert.ok(caption, 'the desktop names its zone');
  const captionWidth = [...caption.text].length * LABEL_CHAR;
  assert.ok(
    caption.x + captionWidth + 16 <= scene.width / 2,
    `the caption (${Math.round(caption.x + captionWidth)}px) reaches the spine at ${scene.width / 2}`
  );
});

test('the stage sits on one spine, and every row is centred on the canvas axis', () => {
  for (const density of DENSITIES) {
    const scene = corporateScene(density);
    const stage = ['Gateway', 'Load balance'].map((title) => {
      const tile = scene.tiles.find((candidate) => candidate.title === title);
      assert.ok(tile);
      return tile;
    });
    const axis = stage[0].x + stage[0].width / 2;
    assert.equal(
      stage[1].x + stage[1].width / 2,
      axis,
      'the stage sits on one spine'
    );
    // The spine is the canvas axis itself, at both densities: the fleet's columns and
    // the caller's door are measured from it.
    assert.equal(axis, scene.width / 2, 'the composition is centred');
    // No row pulls the drawing off centre: the canvas axis is the composition's axis.
    const rows = new Map<number, StackTile[]>();
    for (const tile of scene.tiles) {
      rows.set(tile.y, [...(rows.get(tile.y) ?? []), tile]);
    }
    for (const [y, row] of rows) {
      const left = Math.min(...row.map((tile) => tile.x));
      const right = Math.max(...row.map((tile) => tile.x + tile.width));
      assert.equal(
        (left + right) / 2,
        scene.width / 2,
        `the row at y ${y} is centred`
      );
    }
  }
});

test('the replica row leaves a floor inside its zone', () => {
  for (const density of DENSITIES) {
    const scene = corporateScene(density);
    const namespace = scene.regions[0];
    const row = scene.tiles.filter((tile) => isPod(tile.title));
    const bottom = Math.max(...row.map((tile) => tile.y + tile.height));
    assert.ok(
      namespace.y + namespace.height - bottom >= 16,
      'a cache lane needs a floor below the pods'
    );
    const left = Math.min(...row.map((tile) => tile.x));
    const right = Math.max(...row.map((tile) => tile.x + tile.width));
    // The replicas are a fleet inside a zone, not the zone's own edge: a pod flush
    // with the wall reads as the wall itself.
    assert.ok(
      left - namespace.x >= 16 && namespace.x + namespace.width - right >= 16,
      `${density}: the replicas keep a margin from the zone walls`
    );
    for (const pod of row) {
      assert.ok(
        pod.y + pod.height <= namespace.y + namespace.height,
        `${pod.title} stays inside the zone`
      );
    }
  }
});

// A request must land on the replica it was routed to, not on a boundary above it: the
// phone's band carries the fan, so the arms own it and the three heads reach the row.
test('the phone fan lands on the replicas it routes to', () => {
  for (const key of CONFIGS) {
    const scene = corporateScene('mobile', configOf(key));
    const pods = scene.tiles.filter((tile) => isPod(tile.title));
    const podTop = pods[0].y;
    const landings: number[] = [];
    for (const lane of scene.lanes) {
      const runs = verticalRunsOf(lane.d);
      const last = runs[runs.length - 1];
      if (last && last.to === podTop) landings.push(last.x);
    }
    assert.deepEqual(
      landings.sort((a, b) => a - b),
      pods.map((pod) => pod.x + pod.width / 2),
      `${key}: a request stops short of its replica`
    );
  }
});

// A caption is a name, not a target: a lane through it reads as text painted on the
// arrow. The phone keeps its band for the fan and draws no caption at all.
test('no lane crosses a zone caption', () => {
  for (const density of DENSITIES) {
    const scene = corporateScene(density);
    for (const region of scene.regions) {
      if (!region.label) continue;
      const caption = noteBox({ ...region.label, anchor: 'start' });
      for (const lane of scene.lanes) {
        for (const run of verticalRunsOf(lane.d)) {
          const crosses =
            run.x >= caption.x &&
            run.x <= caption.x + caption.width &&
            run.to >= caption.y &&
            run.from <= caption.y + caption.height;
          assert.ok(
            !crosses,
            `${density}: the lane at x ${run.x} cuts "${region.label.text}"`
          );
        }
      }
    }
  }
});

// The marker is 12 units long, so a run that ends with one must keep a stem: a head
// glued to a bus reads as a comb, not a flow. 32 = the head plus a 20px stem, which is
// the shortest run the phone's 32px hops can give.
test('every arrow keeps a stem long enough to read', () => {
  const head = DIAGRAM_MARKER.size * DIAGRAM_STROKE.connector;
  const shortest = head + 20;
  for (const density of DENSITIES) {
    for (const key of CONFIGS) {
      const scene = corporateScene(density, configOf(key));
      for (const lane of scene.lanes) {
        const parts = lane.d.trim().split(/\s+/);
        // A run lands on a box's top or bottom edge; a horizontal arrival is checked
        // by the lane's own geometry, not by this stem rule.
        if (parts[parts.length - 2] !== 'V') continue;
        const runs = verticalRunsOf(lane.d);
        const last = runs[runs.length - 1];
        assert.ok(
          last.to - last.from >= shortest,
          `${key} at ${density}: the run at x ${last.x} is ${
            last.to - last.from
          } long, too short for its ${head}px head`
        );
      }
    }
  }
});

/** Where a lane's head actually points: the kit retracts the painted path by the
    marker's own length, so the retracted endpoint is the tip's position. */
function paintedTip(d: string) {
  const trimmed = trimPathEnd(d, DIAGRAM_ARROW_TIP_TRIM + STACK_TIP_INSET);
  const numbers = trimmed.match(/-?\d*\.?\d+/g) ?? [];
  return { x: Number(numbers.at(-2)), y: Number(numbers.at(-1)) };
}

/** Air between a point and a box; 0 when the point is inside it. */
function gapToBox(
  point: { x: number; y: number },
  box: { x: number; y: number; width: number; height: number }
) {
  const dx = Math.max(box.x - point.x, 0, point.x - (box.x + box.width));
  const dy = Math.max(box.y - point.y, 0, point.y - (box.y + box.height));
  return Math.hypot(dx, dy);
}

// A lane's endpoint is a box's edge and the box strokes its frame centred on that edge,
// so a tip left on the endpoint paints inside the frame — the head reads as entering the
// tile. Every figure here ends its lanes on edges, so every tip must stop outside the
// frame it aims at, by at least the frame's own half.
test('every head stops outside the box it lands on', () => {
  const halfFrame = STACK_STROKE.surface / 2;
  const scenes: [string, StackScene][] = DENSITIES.flatMap((density) => [
    ...CONFIGS.map((key): [string, StackScene] => [
      `${key} at ${density}`,
      corporateScene(density, configOf(key)),
    ]),
    [`personal at ${density}`, personalScene(density)],
  ]);
  for (const [label, scene] of scenes) {
    // Zones are containers a lane must cross; the boxes a lane LANDS on are tiles, and
    // the store is one in every sense but its row.
    const boxes = [...scene.tiles, ...scene.stores];
    for (const lane of scene.lanes) {
      const tip = paintedTip(lane.d);
      const nearest = Math.min(...boxes.map((box) => gapToBox(tip, box)));
      assert.ok(
        nearest >= halfFrame,
        `${label}: the head of "${lane.d}" stops ${nearest.toFixed(
          2
        )} from a frame, inside its ${halfFrame}px stroke`
      );
    }
  }
});
