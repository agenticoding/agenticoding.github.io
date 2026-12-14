import React, { useId, useState } from 'react';

import { Chip, ChipGroup } from './FigureChips';
import { DiagramArrow, DiagramArrowMarkers } from './DiagramArrow';
import { DiagramTile } from './DiagramTile';
import { GearNode } from './GearNode';
import { ResponsiveDiagram } from './ResponsiveDiagram';
import { TokenArrowTrain } from './TokenArrowTrain';
import { tileToneVars } from './diagramTileLayout.ts';
import {
  CACHE_MOVES,
  configKey,
  corporateScene,
  DEFAULT_CONFIG,
  personalScene,
  ROUTING,
  STACK_CONFIGS,
  STACK_ICON_SIZE,
  STACK_STROKE,
  STACK_TIP_INSET,
  type CacheMove,
  type ConfigKey,
  type RoutingPolicy,
  type StackConfig,
  type StackDensity,
  type StackNote,
  type StackRegion,
  type StackScene,
  type StackTile,
} from './inferenceStackModel.ts';
import {
  gearStarts,
  gearTurnCss,
  leadGearTurn,
  PERSONAL_TRAIN_TIMING,
  personalTrains,
  stackTrains,
  STACK_TRAIN_STAGGER,
  STACK_TRAIN_TIMING,
  type StackTrain,
} from './inferenceStackMotion.ts';
import styles from './InferenceStackDiagram.module.css';

// Two reference self-hosting stacks, one figure kit: the same layer vocabulary
// (hardware → runtime + model → protocol → security → load balancing) drawn at two
// sizes. The corporate variant presents routing and cache movement as two independent
// choices, so every pair stays reachable; the chips switch copy, notes, the pods' state
// and the cache path on one figure. The cache axis never repartitions the fleet: a peer
// move needs whole devices, but it never makes one device a prefill worker for good.
//
// Motion spec (DESIGN_SYSTEM § Motion Justification Requirement):
// - Story loop — a caller's request crosses the gateway and the load balancer and
//   lands on a replica's top edge; that landing drops the same units into the device
//   the replica is bound to. A transfer adds the router's own second dispatch to a peer
//   replica, and the cache blocks leave once BOTH devices are bound, because a
//   move is a rendezvous: the destination registers before the source writes or the
//   source's peer reads.
// - Semantic meaning — a token unit is a request (one call, so the dispatch carries the
//   same units); the plain filled squares are KV cache blocks, never tokens. A pool gear
//   is a device doing work, not a loading state.
// - Reader benefit — each policy's sentence is backed by the path it exercises, and each
//   gear answers its OWN last arrival: the prefill device turns on its request, the
//   decode device on the blocks, and a device no train feeds stands still.
// - Static fallback — lanes, labels and notes tell the full story; motion only
//   adds the traffic and the turn, so the figure is complete with animation off.
// - Loop coherence — at most five trains per deployment (three callers in flight, the
//   device drop their landing produced, and the cache block the tier fetches — the
//   only cell where all five read at once), one 6.2s cycle, 1.8s phase steps, all
//   riding the routes the figure already draws; every train and every block leaves on
//   the arrival that caused it, and each gear's keyframe is generated from that same
//   millisecond, so a device cannot turn before its own traffic lands.
// - Rejection test — every route is a claim its deployment's sentence makes; nothing
//   moves for decoration.

export type StackVariant = 'personal' | 'corporate';

const ARIA_LABEL = {
  personal:
    'Personal self-hosting: your devices call one runtime that loads a quantized GGUF model on one machine. The runtime listens on 127.0.0.1 only, so nothing off-host can connect; one process serves every request, with no gateway, no load balancer and no proxy in front of it.',
} as const;

/** Deployment-aware aria: the label names both choices, so a screen reader hears the
    whole architecture before the chips are read. */
const CORPORATE_ARIA: Record<ConfigKey, string> = {
  'affinity:local':
    'Corporate self-hosting with conversation affinity and a pod-local cache: a browser, a CLI and an agent reach a gateway that owns authentication, keys, rate limits and audit; a prefix-aware load balancer fans out to a fleet of serving pods in an accelerator pool, one whole device per replica, and two conversations are each routed to the replica holding their prefix cache.',
  'roundrobin:local':
    'Corporate self-hosting with round-robin routing and no cache movement: stateless calls — embeddings, classifiers, rerankers, one-shot prompts — carry no cache to keep, so one card is sliced into three MIG instances and the load balancer spreads calls from every caller evenly across them.',
  'affinity:transfer':
    "Corporate self-hosting with conversation affinity and KV transfer over one accelerator pool: chat traffic outgrows one replica, so the router keeps the conversation's prefix on the replica that holds it and hands the decode to a peer; the blocks cross NVLink or RDMA into that peer's cache, and it generates from them. The roles are per call, not per pool — no replica is a dedicated prefill machine — and each replica claims one whole device.",
  'roundrobin:transfer':
    "Corporate self-hosting with round-robin routing and KV transfer over one accelerator pool: the router places every call freely, one worker prefills and a peer generates, and the blocks cross NVLink or RDMA into the peer's cache. The roles are per call, not per pool, so no replica is a dedicated prefill machine, and each claims one whole device.",
  'affinity:tier':
    'Corporate self-hosting with conversation affinity and a shared cache tier: conversations stay on the replica holding their prefix, a turn that lands cold loads its blocks from a store beside the fleet — node DRAM, NVMe or a cluster store — instead of recomputing, and every replica is bound to one whole device.',
  'roundrobin:tier':
    'Corporate self-hosting with round-robin routing and a shared cache tier: no replica keeps a local cache, calls spread evenly over three MIG slices, and blocks load from a store of node DRAM, NVMe or a cluster store beside the fleet instead of being recomputed.',
};

// Only the tones the lanes use; tiles read their own tone. Cyan is a tile hue here —
// no lane is painted cyan, so no cyan marker is emitted.
const LANE_TONES = ['neutral', 'violet'] as const;

const ROUTING_IDS = Object.keys(ROUTING) as RoutingPolicy[];
const CACHE_IDS = Object.keys(CACHE_MOVES) as CacheMove[];

export default function InferenceStackDiagram({
  variant,
}: {
  variant: StackVariant;
}) {
  const [config, setConfig] = useState<StackConfig>(DEFAULT_CONFIG);
  const corporate = variant === 'corporate';
  const select = (patch: Partial<StackConfig>) =>
    setConfig((current) => ({ ...current, ...patch }));
  // One figure per density: the scene, the trains that ride it and the cycle they run
  // on belong to the same variant, so no scene can mount another figure's motion.
  const figure = (density: StackDensity) =>
    corporate
      ? {
          scene: corporateScene(density, config),
          trains: stackTrains(config, density),
          cycleMs: STACK_TRAIN_TIMING.cycleMs,
        }
      : {
          scene: personalScene(density),
          trains: personalTrains(density),
          cycleMs: PERSONAL_TRAIN_TIMING.cycleMs,
        };
  // The controls are chrome BELOW the canvas: they sit in the canvas's own measure,
  // rails first and the sentence under them, but they never stand between the reader
  // and the drawing. WHY: the frame's first viewport belongs to the figure
  // (DESIGN_SYSTEM § Diagram Sizing); a 97px rail above it — 281px on a phone — pushes
  // the canvas out of a 900px window before a single box is read.
  return (
    <div className={styles.container}>
      <ResponsiveDiagram
        breakpoint="40rem"
        mode="container"
        ariaLabel={
          corporate ? CORPORATE_ARIA[configKey(config)] : ARIA_LABEL.personal
        }
        desktop={<Scene id={`${variant}-desktop`} {...figure('desktop')} />}
        mobile={<Scene id={`${variant}-mobile`} {...figure('mobile')} />}
      />
      {corporate && <ModeControls config={config} onSelect={select} />}
    </div>
  );
}

function ModeControls({
  config,
  onSelect,
}: {
  config: StackConfig;
  onSelect: (patch: Partial<StackConfig>) => void;
}) {
  return (
    <div className={styles.modeControls}>
      <div className={styles.modeRails}>
        <ChipGroup label="Routing" note="which replica answers">
          {ROUTING_IDS.map((id) => (
            <Chip
              key={id}
              label={ROUTING[id].chip}
              selected={config.routing === id}
              onSelect={() => onSelect({ routing: id })}
            />
          ))}
        </ChipGroup>
        <ChipGroup label="Cache movement" note="when the cache must move">
          {CACHE_IDS.map((id) => (
            <Chip
              key={id}
              label={CACHE_MOVES[id].chip}
              selected={config.cache === id}
              onSelect={() => onSelect({ cache: id })}
            />
          ))}
        </ChipGroup>
      </div>
      <p className={styles.modeSentence} aria-live="polite">
        {STACK_CONFIGS[configKey(config)].sentence}
      </p>
    </div>
  );
}

function Scene({
  id,
  scene,
  trains,
  cycleMs,
}: {
  id: string;
  scene: StackScene;
  trains: readonly StackTrain[];
  cycleMs: number;
}) {
  const sceneId = useId().replace(/:/g, '');
  // Only a figure that carries trains has anything to answer: a gear turns because a
  // train landed ON it (a device) or left FROM it (the caller's own machine), so each
  // keyframe is its own. One stylesheet per role and scene (two figures can share one
  // page), and a gear no train reaches gets no class at all.
  const gearBase = trains.length > 0 ? `stackGear${sceneId}` : undefined;
  const deviceTurns = gearBase ? gearStarts(trains).map(asGearTurn) : [];
  // The lead gear marks the box that does the work, so the box's own top edge is what
  // tells the gear which arrivals feed it.
  const leadTile = scene.tiles.find((tile) => tile.leadMark === 'gear');
  const leadTurn =
    gearBase && leadTile
      ? leadGearTurn(trains, leadTile.y, cycleMs)
      : undefined;
  const leadsWithGear = leadTile !== undefined;
  const deviceClass = (index: number) =>
    gearBase && deviceTurns[index] !== undefined
      ? `${gearBase}d-${index}`
      : undefined;
  return (
    <svg
      className={styles.diagram}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      /* The canvas is the render scale: capped at its own width, the 11/13px ramp
         draws at its true size; narrower viewports still shrink it. */
      style={{ maxWidth: scene.width }}
      aria-hidden="true"
    >
      {gearBase && deviceTurns.some((turn) => turn !== undefined) && (
        <style>{gearTurnCss(`${gearBase}d`, deviceTurns, cycleMs)}</style>
      )}
      {gearBase && leadsWithGear && leadTurn !== undefined && (
        <style>{gearTurnCss(`${gearBase}l`, [leadTurn], cycleMs)}</style>
      )}
      <DiagramArrowMarkers prefix={id} tones={LANE_TONES} />
      {scene.regions.map((region) => (
        <Region key={`${region.x}-${region.y}`} region={region} />
      ))}
      {scene.lanes.map((lane) => (
        <DiagramArrow
          key={lane.d}
          d={lane.d}
          markerIdPrefix={id}
          tone={lane.tone}
          tipInset={STACK_TIP_INSET}
        />
      ))}
      <Trains id={id} trains={trains} cycleMs={cycleMs} />
      {scene.stores.map((store) => (
        <StackTileNode key={store.title} tile={store} />
      ))}
      {scene.tiles.map((tile) => (
        <StackTileNode
          key={tile.title}
          tile={tile}
          deviceGearClassName={deviceClass}
          leadGearClassName={
            gearBase && leadsWithGear && leadTurn !== undefined
              ? `${gearBase}l-0`
              : undefined
          }
        />
      ))}{' '}
      {scene.notes.map((note) => (
        <Note key={`${note.text}-${note.y}`} note={note} />
      ))}
    </svg>
  );
}

/** A device's gear answers its own last arrival and keeps turning: the pool turns for
    the rest of the cycle, because a serving fleet never goes idle. */
function asGearTurn(start: number | undefined) {
  return start === undefined ? undefined : { start };
}

/** A stack box, or the cache store beside the fleet: one renderer, so the store cannot
    drift from the kit's anatomy. A pool tile's cells are its devices, so each draws a
    gear; the caller's own machine leads with one. Both inherit the kit's reserved
    column, so the art moves with the copy. */
function StackTileNode({
  tile,
  deviceGearClassName,
  leadGearClassName,
}: {
  tile: StackTile;
  deviceGearClassName?: (index: number) => string | undefined;
  leadGearClassName?: string;
}) {
  return (
    <DiagramTile
      {...tile}
      iconSize={STACK_ICON_SIZE}
      fill={tile.opaque ? 'var(--surface-raised)' : undefined}
      weight={STACK_STROKE.surface}
      iconRender={
        tile.leadMark === 'gear'
          ? (box) => <GearNode {...box} className={leadGearClassName} />
          : undefined
      }
      slotRender={
        tile.slotMark === 'device'
          ? (box, index) => (
              <GearNode {...box} className={deviceGearClassName?.(index)} />
            )
          : undefined
      }
    />
  );
}

/** Trains render under the tiles, so a request visibly enters the gateway and the
    load balancer and leaves them further down: each tile hides the token for the
    width of the hop it owns, and the route reappears in the gap below. Motion never
    paints over copy — which is why a device drop starts on the replica's own bottom
    edge instead of running through the tile. */
function Trains({
  id,
  trains,
  cycleMs,
}: {
  id: string;
  trains: readonly StackTrain[];
  cycleMs: number;
}) {
  return (
    <>
      {trains.map((train) => (
        <TokenArrowTrain
          key={`${train.kind}-${train.delayMs}`}
          d={train.d}
          /* A request and its drop carry their chips on a lane one berth beside the
             route (`trainLane`), so they never cover the line, the entry heads or the
             zone caption. The kit's lane offset stays off: it is ONE chord shift for
             the whole polyline, which is what put the chips on the route in the first
             place. */
          tokenPathD={train.kind === 'block' ? undefined : train.lane}
          laneOffsetPx={0}
          tokens={train.tokens}
          timing={{
            cycleMs,
            fadeMs: STACK_TRAIN_TIMING.fadeMs,
            repeat: STACK_TRAIN_TIMING.repeat,
            travelMs: train.travelMs,
            startDelayMs: train.delayMs,
          }}
          stagger={STACK_TRAIN_STAGGER}
          tone="violet"
          stroke={
            tileToneVars(train.kind === 'block' ? 'violet' : 'neutral').accent
          }
          markerId={`${id}-train-${train.kind}-${train.delayMs}`}
          drawRoute={train.drawRoute}
        />
      ))}
    </>
  );
}

function Region({ region }: { region: StackRegion }) {
  const { x, y, width, height, label } = region;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={0}
        ry={0}
        fill="var(--visual-bg-neutral)"
        stroke="var(--border-default)"
        strokeWidth={STACK_STROKE.boundary}
        vectorEffect="non-scaling-stroke"
      />
      {/* A zone may be drawn unnamed: its band carries request lanes instead. */}
      {label && (
        <text
          className={styles.regionLabel}
          x={label.x}
          y={label.y}
          fill="var(--text-muted)"
        >
          {label.text}
        </text>
      )}
    </g>
  );
}

function Note({ note }: { note: StackNote }) {
  return (
    <text
      className={styles.laneLabel}
      x={note.x}
      y={note.y}
      textAnchor={note.anchor ?? 'start'}
      fill="var(--text-muted)"
    >
      {note.text}
    </text>
  );
}
