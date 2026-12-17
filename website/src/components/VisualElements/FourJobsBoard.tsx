import React, { useId } from 'react';
import clsx from 'clsx';

import { EmojiImage } from './ActorNodes';
import InlineEmojiImage from './InlineEmojiImage';
import { DiagramTileSurface } from './DiagramTile';
import { arrivalBeatKeyframes } from './diagramBeat';
import { delayStyle } from './diagramMotion';
import { DIAGRAM_STROKE, DIAGRAM_TOKEN_SIZE } from './diagramScale';
import { TILE_LAYOUT, tileToneVars, wrapSvgText } from './diagramTileLayout';
import { EMOJI } from './emojiAssets';
import { ResponsiveDiagram } from './ResponsiveDiagram';
import { TokenArrowTrain } from './TokenArrowTrain';
import {
  WorkingAgentNode,
  type WorkingAgentActivation,
} from './WorkingAgentNode';
import {
  sessionLayout,
  type LaneSpan,
  type SessionBox,
  type SessionDevice,
} from './FourJobsBoardSession';
import { modalitySignal } from './modalityProfile';
import type { TokenUnitModality } from './TokenUnit';
import type { JobTone } from './benchmarkJobs.ts';
import { JOB_COPY, JOB_TILE, type JobCopy } from './FourJobsBoardCopy.ts';
import shared from './diagram.module.css';
import styles from './FourJobsBoard.module.css';

// The four jobs the chapter compares share a board but not a list of needs: every
// tile names the capabilities the job requires from the model. Colour names the kind
// of work, and never a model — the chapter refuses to crown one. Copy and hue live in
// `FourJobsBoardCopy`, so a test can measure the words against the tile that draws them.

// Motion spec — story loop: a rejected scene pulses while its front plane pushes
// toward the viewer; in each coding tile the engineer's tokens cross to the agent, the
// agent's edit lands on the device, and the gear assembly turns while the work is in
// flight; a ball follows its parabola. Each moving mark shows the pace
// of its own job, never a model. Reader benefit: the rhythm of the work is what a
// static drawing cannot state. Static fallback: every tile reads complete with all
// animation disabled. Loop coherence: one 6400ms clock, so the tiles beat together
// without ranking each other. Rejection test: drop the motion and the job loses its
// rhythm.
const CYCLE_MS = 6400;
const TILE_HEIGHT = 216;
const TILE_WIDTH = JOB_TILE.desktopWidth;
const TILE_PAD = TILE_LAYOUT.padding;
const COLUMN_GAP = 16;
const ROW_GAP = 24;
const ART_TOP = 56;
/** The rule that closes the art band and opens the requirement list. */
const RULE_Y = 124;
const ROW_PITCH = TILE_HEIGHT + ROW_GAP;
/** Gutter between the board edge and the outermost tile. */
const BOARD_PAD = 4;
/** Phone card art width, matching the desktop tile's inner art band. */
const MOBILE_ART_WIDTH = JOB_TILE.mobileWidth - TILE_PAD * 2;
const MOBILE_ART_HEIGHT = RULE_Y - ART_TOP;

// A neutral dash, not a verdict glyph: the rows are a list of capabilities, so no
// row passes or fails. The dash is drawn, not typed, so it stays a mark.
const REQUIREMENT_DASH = 'M 5 8 H 11';
/** Lifts the dash's box so it centres on the 13px line's cap height. */
const DASH_RISE = 12;
const REQUIREMENT_FIRST_Y = 150;
const REQUIREMENT_PITCH = 22;

const DESKTOP_VIEWBOX = `0 0 ${BOARD_PAD * 2 + 2 * TILE_WIDTH + COLUMN_GAP} ${
  BOARD_PAD * 2 + 2 * TILE_HEIGHT + ROW_GAP
}`;

type Box = { x: number; y: number; width: number; height: number };
type Job = JobCopy;

// Screen readers get the list a sighted reader sees: every requirement, grouped by
// job. The chapter's audio narration summarises this figure instead of reading it.
function spokenBriefing() {
  const intro = 'Four jobs and what each requires of the model.';
  const jobs = JOB_COPY.map((job) => `${job.title}: ${job.needs.join('; ')}.`);
  return [intro, ...jobs].join(' ');
}

const ARIA_LABEL = spokenBriefing();

export default function FourJobsBoard() {
  return (
    <ResponsiveDiagram
      className={styles.container}
      breakpoint="740px"
      mode="container"
      ariaLabel={ARIA_LABEL}
      desktop={<DesktopBoard />}
      mobile={<MobileBoard />}
    />
  );
}

// Keyframes are generated per figure instance: their percentages depend on this
// figure's cycle, so they cannot be shared through a stylesheet.
function useBeatName() {
  return `jobs-beat-${useId().replace(/:/g, '')}`;
}

// Keyframe names reach the elements through inline `animation-name`: a CSS module
// hashes its own keyframe references, which would not match these generated blocks.
const FACE_KEYFRAMES = {
  face: 'jobs-face-travel',
  edge: 'jobs-edge-stretch',
} as const;

// The design tile's one 3D lever. In an axonometric projection a camera move or a
// scale change would break the projection, and nothing in this row overlaps, so a
// translate along the depth diagonal has no cue to sell it as depth — it reads as a
// slide. What remains is the extrusion itself: the marked front plane travels toward
// the viewer and the cube lengthens behind it, so the depth axis is stated by volume.
const DEPTH = 10;
/** How far the marked front plane travels toward the viewer at the apex. */
const FACE_TRAVEL = 4;
/** A depth edge measured along its own 45° run. */
const DEPTH_RUN = DEPTH * Math.SQRT2;

const CUBE_SIZE = 30;
const CUBE_Y = 18;
/** Painted width of one candidate: its front square plus the extrusion. */
const CUBE_INK_WIDTH = CUBE_SIZE + DEPTH;
/** Air on each side of the row. The row is centred at rest — the base pose is where
    the loop rests longest — so the apex leans a few units into the margin. */
const CUBE_INSET = 22;

/** Two passes per clock: base at 0/50/100, furthest at 25/75. The front plane keeps
    its shape and only translates, so the depth edges stretch instead — in a frame
    rotated onto the depth axis, anchored at the far corner they hang from. */ function faceTravelKeyframes() {
  const lean = `${-FACE_TRAVEL}px, ${FACE_TRAVEL}px`;
  const stretch = (DEPTH + FACE_TRAVEL) / DEPTH;
  return [
    `@keyframes ${FACE_KEYFRAMES.face} {`,
    `0%, 50%, 100% { transform: translate(0, 0); }`,
    `25%, 75% { transform: translate(${lean}); }`,
    `}`,
    `@keyframes ${FACE_KEYFRAMES.edge} {`,
    `0%, 50%, 100% { transform: scaleX(1); }`,
    `25%, 75% { transform: scaleX(${stretch}); }`,
    `}`,
  ].join('\n');
}

function MotionDefs({ beatName }: { beatName: string }) {
  return (
    <style>
      {arrivalBeatKeyframes(beatName, CYCLE_MS)}
      {faceTravelKeyframes()}
    </style>
  );
}

function desktopBoxes(): Box[] {
  return JOB_COPY.map((_, index) => ({
    x: BOARD_PAD + (index % 2) * (TILE_WIDTH + COLUMN_GAP),
    y: BOARD_PAD + Math.floor(index / 2) * ROW_PITCH,
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
  }));
}

function DesktopBoard() {
  const beatName = useBeatName();
  const boxes = desktopBoxes();
  return (
    <svg
      className={styles.diagram}
      viewBox={DESKTOP_VIEWBOX}
      aria-hidden="true"
    >
      <MotionDefs beatName={beatName} />
      {JOB_COPY.map((job, index) => (
        <JobTile
          key={job.id}
          job={job}
          box={boxes[index]}
          beatName={beatName}
        />
      ))}
    </svg>
  );
}

function MobileBoard() {
  const beatName = useBeatName();
  return (
    <>
      <MotionDefs beatName={beatName} />
      <ul className={styles.mobileBoard}>
        {JOB_COPY.map((job) => (
          <MobileJobCard key={job.id} job={job} beatName={beatName} />
        ))}
      </ul>
    </>
  );
}

function MobileJobCard({ job, beatName }: { job: Job; beatName: string }) {
  const color = tileToneVars(job.tone);
  return (
    <li className={styles.mobileCard} style={{ borderTopColor: color.stroke }}>
      <div className={styles.mobileCardHead}>
        <InlineEmojiImage asset={job.icon} size={24} />
        <p className={styles.mobileTitle}>{job.title}</p>
      </div>
      <svg
        className={styles.mobileArt}
        viewBox={`0 0 ${MOBILE_ART_WIDTH} ${MOBILE_ART_HEIGHT}`}
        aria-hidden="true"
      >
        {job.id === 'design' ? (
          <DesignArt width={MOBILE_ART_WIDTH} beatName={beatName} />
        ) : null}
        {job.id === 'explain' ? <ExplainArt width={MOBILE_ART_WIDTH} /> : null}
        {job.id === 'backend' ? (
          <BackendSessionArt
            width={MOBILE_ART_WIDTH}
            tone={job.tone}
            beatName={beatName}
          />
        ) : null}
        {job.id === 'frontend' ? (
          <FrontendSessionArt
            width={MOBILE_ART_WIDTH}
            tone={job.tone}
            beatName={beatName}
          />
        ) : null}
      </svg>
      <ul className={styles.mobileNeeds}>
        {job.needs.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
    </li>
  );
}

function JobTile({
  job,
  box,
  beatName,
}: {
  job: Job;
  box: Box;
  beatName: string;
}) {
  const color = tileToneVars(job.tone);
  const [title] = wrapSvgText(
    job.title,
    box.width - TILE_PAD * 2 - JOB_TILE.titleInset,
    JOB_TILE.titleSize,
    1
  );
  return (
    <g>
      <DiagramTileSurface
        {...box}
        tone={job.tone}
        fill="var(--surface-raised)"
        weight={DIAGRAM_STROKE.thin}
      />
      <line
        x1={box.x + 1}
        y1={box.y + 1.5}
        x2={box.x + box.width - 1}
        y2={box.y + 1.5}
        stroke={color.stroke}
        strokeWidth={3}
        className={styles.stroke}
      />
      <EmojiImage
        asset={job.icon}
        x={box.x + TILE_PAD}
        y={box.y + 17}
        size={24}
      />
      <text
        x={box.x + TILE_PAD + 34}
        y={box.y + 36}
        className={styles.tileTitle}
        fontSize={JOB_TILE.titleSize}
        fill="var(--text-heading)"
      >
        {title}
      </text>
      <TileArt job={job} box={box} beatName={beatName} />
      <TileRule box={box} />
      <Requirements job={job} box={box} />
    </g>
  );
}

// A divider, not a cell wall: it runs padding to padding and carries no mark.
function TileRule({ box }: { box: Box }) {
  return (
    <line
      x1={box.x + TILE_PAD}
      y1={box.y + RULE_Y}
      x2={box.x + box.width - TILE_PAD}
      y2={box.y + RULE_Y}
      stroke="var(--border-subtle)"
      className={styles.stroke}
    />
  );
}

// The footer is the teaching payload: the capabilities the job needs from the model.
// All rows share one ink and one neutral dash; the chapter measures them later, so
// no row is a verdict.
function Requirements({ job, box }: { job: Job; box: Box }) {
  return (
    <g>
      {job.needs.map((need, index) => (
        <RequirementRow
          key={need}
          box={box}
          baseline={REQUIREMENT_FIRST_Y + index * REQUIREMENT_PITCH}
          text={need}
        />
      ))}
    </g>
  );
}

function RequirementRow({
  box,
  baseline,
  text,
}: {
  box: Box;
  baseline: number;
  text: string;
}) {
  const y = box.y + baseline - DASH_RISE;
  return (
    <g>
      <path
        d={REQUIREMENT_DASH}
        transform={`translate(${box.x + TILE_PAD} ${y})`}
        stroke="var(--text-muted)"
        strokeWidth={DIAGRAM_STROKE.default}
        strokeLinecap="round"
        fill="none"
      />
      <text
        x={box.x + JOB_TILE.needInset}
        y={box.y + baseline}
        className={styles.requirement}
        fontSize={JOB_TILE.needSize}
        fill="var(--text-body)"
      >
        {text}
      </text>
    </g>
  );
}

function crossPath(x: number, y: number, size: number) {
  return `M ${x} ${y} L ${x + size} ${y + size} M ${x + size} ${y} L ${x} ${y + size}`;
}

function TileArt({
  job,
  box,
  beatName,
}: {
  job: Job;
  box: Box;
  beatName: string;
}) {
  const width = box.width - TILE_PAD * 2;
  return (
    <g transform={`translate(${box.x + TILE_PAD} ${box.y + ART_TOP})`}>
      {job.id === 'design' ? (
        <DesignArt width={width} beatName={beatName} />
      ) : null}
      {job.id === 'explain' ? <ExplainArt width={width} /> : null}
      {job.id === 'backend' ? (
        <BackendSessionArt width={width} tone={job.tone} beatName={beatName} />
      ) : null}
      {job.id === 'frontend' ? (
        <FrontendSessionArt width={width} tone={job.tone} beatName={beatName} />
      ) : null}
    </g>
  );
}

// Both top-row beats ride one loop, offset so the two tiles never pulse together.
function beatStyle(beatName: string, delayMs: number) {
  return {
    animationName: beatName,
    animationDuration: `${CYCLE_MS}ms`,
    ...delayStyle(delayMs),
  };
}

// Three candidate scenes; the middle one is rejected. The cross belongs to the
// middle cube's FRONT face: centred on the cube's optical box it drifts into the
// top face and reads as a mark over the row.
// Story loop: the three candidates move as one board — same phase, same clock — and
// only each front plane travels, so every extrusion lengthens behind it. The cross
// alone says which candidate is rejected; motion must never be the mark, or the row
// would read as "one live scene and two stills". Reader benefit: the depth axis is
// stated by volume instead of implied by a static iso grid. Rejection test: with the
// travel gone nothing marks the scene as a space; with it gone the drawing is still
// complete.
function DesignArt({ width, beatName }: { width: number; beatName: string }) {
  // The row is centred on its ink, not on the cube's front square: the extrusion and
  // the travelling front plane both stick out, and only the ink gives equal air.
  const step = (width - CUBE_INK_WIDTH - CUBE_INSET * 2) / 2;
  const cubes = [CUBE_INSET, CUBE_INSET + step, CUBE_INSET + step * 2];
  const marked = 1;
  return (
    <g>
      {cubes.map((x, index) => (
        <Cube key={x} x={x} y={CUBE_Y} size={CUBE_SIZE}>
          {index === marked ? (
            <g
              className={clsx(shared.arrivalBeat, shared.arrivalBeatSvg)}
              style={beatStyle(beatName, 0)}
            >
              <RejectCross
                cx={x + CUBE_SIZE / 2}
                cy={CUBE_Y + CUBE_SIZE / 2}
                size={20}
              />
            </g>
          ) : null}
        </Cube>
      ))}
    </g>
  );
}

function RejectCross({
  cx,
  cy,
  size,
}: {
  cx: number;
  cy: number;
  size: number;
}) {
  const half = size / 2;
  return (
    <path
      d={crossPath(cx - half, cy - half, size)}
      stroke="var(--text-body)"
      strokeWidth={1.5}
      fill="none"
    />
  );
}

// Every cube's front plane carries its own cross if it has one, so children ride the
// travelling group. All cubes share one markup shape; only the cross differs.
// Each edge lives in a frame rotated 135° at its far corner: local +X then points at
// the viewer, and the line's own start is its bbox corner — which is where a
// `transform-box: fill-box` scale must hold still.
function Cube({
  x,
  y,
  size,
  children,
}: {
  x: number;
  y: number;
  size: number;
  children?: React.ReactNode;
}) {
  const anchors = [
    { x: x + DEPTH, y: y - DEPTH },
    { x: x + size + DEPTH, y: y - DEPTH },
    { x: x + size + DEPTH, y: y + size - DEPTH },
  ];
  return (
    <g className={styles.stroke}>
      <rect
        x={x + DEPTH}
        y={y - DEPTH}
        width={size}
        height={size}
        fill="none"
        stroke="var(--border-default)"
      />
      {anchors.map((anchor) => (
        <g
          key={`${anchor.x}-${anchor.y}`}
          transform={`translate(${anchor.x} ${anchor.y}) rotate(135)`}
        >
          <g
            className={styles.edgeStretch}
            style={{ animationName: FACE_KEYFRAMES.edge }}
          >
            <line
              x1={0}
              y1={0}
              x2={DEPTH_RUN}
              y2={0}
              stroke="var(--text-body)"
            />
          </g>
        </g>
      ))}
      <g
        className={styles.faceTravel}
        style={{ animationName: FACE_KEYFRAMES.face }}
      >
        <rect
          x={x}
          y={y}
          width={size}
          height={size}
          fill="var(--surface-raised)"
          stroke="var(--text-body)"
        />
        {children}
      </g>
    </g>
  );
}

// The law over its shape: the arch is the drawing, the ball the one mark that moves
// along it, and the label sits on the same axis the arch is centred on.
function ExplainArt({ width }: { width: number }) {
  const arc = arcGeometry(width);
  return (
    <g>
      <text
        x={width / 2}
        y={FORMULA_Y}
        textAnchor="middle"
        className={styles.formula}
        fill="var(--text-heading)"
      >
        v = gt
      </text>
      <path
        d={`M ${arc.left - 8} ${GROUND_Y} H ${arc.left + arc.span + 8}`}
        stroke="var(--border-default)"
        strokeWidth={1.5}
        strokeDasharray="3 5"
        fill="none"
        className={styles.stroke}
      />
      <path
        d={arc.path}
        fill="none"
        stroke="var(--text-body)"
        strokeWidth={1.5}
        className={styles.stroke}
      />
      <ArcBall arc={arc} />
    </g>
  );
}

const BALL_R = 4.5;
const GROUND_Y = 57;
// The label owns the band above the apex, so the arch drops until the apex clears
// the label and the ground line still holds a margin over the requirement rule.
const ARC_APEX_Y = 27;
/** Baseline of the law, centred over the arch. */
const FORMULA_Y = 12;

// The arch is centred, so the space it frees is equal on both sides. The ends are
// inset by the ball radius, so the traveler never reaches the tile's padding.
function arcGeometry(width: number) {
  const span = Math.round(width * 0.7);
  const left = (width - span) / 2;
  const start = { x: left + BALL_R, y: GROUND_Y };
  const control = { x: left + span / 2, y: 2 * ARC_APEX_Y - GROUND_Y };
  const end = { x: left + span - BALL_R, y: GROUND_Y };
  return {
    span,
    left,
    start,
    control,
    end,
    path: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,
  };
}

type Point = { x: number; y: number };
type Arc = ReturnType<typeof arcGeometry>;

// A point on the quadratic the ball rides. Used for the resting twin, which must
// land on the drawn curve with motion off.
function quadPoint(a: Point, b: Point, c: Point, t: number): Point {
  const m = 1 - t;
  return {
    x: m * m * a.x + 2 * m * t * b.x + t * t * c.x,
    y: m * m * a.y + 2 * m * t * b.y + t * t * c.y,
  };
}

// v = gt: speed starts at zero and grows linearly, so the share of the run covered
// by time t is t squared. Uniform time steps sampled through the curve keep that
// profile in plain cx/cy value lists — no timing attribute an engine may ignore.
const TIMING_STEPS = 24;
const TIME_STEPS = Array.from(
  { length: TIMING_STEPS + 1 },
  (_, i) => i / TIMING_STEPS
);
/** The run fills most of the pass; the ball then holds at the arch's far end while
    it fades, so it never disappears short of where the curve lands. Two passes per
    clock: a single 6400ms pass crawls, and a crawl hides the ramp the law describes. */
const RUN_SHARE = 0.96;
const MOTION_MS = CYCLE_MS / 2;
const MOTION_KEY_TIMES = [...TIME_STEPS.map((t) => t * RUN_SHARE), 1]
  .map((t) => t.toFixed(4))
  .join(';');

function sampleRun(arc: Arc, axis: 'x' | 'y') {
  const path = TIME_STEPS.map((t) =>
    quadPoint(arc.start, arc.control, arc.end, t * t)[axis].toFixed(1)
  );
  const last = path[path.length - 1];
  return [...path, last].join(';');
}

// Reduced motion hides the traveler and shows the resting twin, so the tile never
// moves with motion off. The window fades the ball in as the run starts and out as
// it leaves the far end of the arch, never before.
function ArcBall({ arc }: { arc: Arc }) {
  const rest = quadPoint(arc.start, arc.control, arc.end, 0.5);
  return (
    <>
      <circle
        cx={rest.x}
        cy={rest.y}
        r={BALL_R}
        fill="var(--surface-raised)"
        stroke="var(--text-body)"
        strokeWidth={1.5}
        className={styles.ballStatic}
      />
      <g className={styles.ballMotion} opacity="0" aria-hidden="true">
        <circle
          r={BALL_R}
          fill="var(--surface-raised)"
          stroke="var(--text-body)"
          strokeWidth={1.5}
        >
          <animate
            attributeName="cx"
            values={sampleRun(arc, 'x')}
            keyTimes={MOTION_KEY_TIMES}
            dur={`${MOTION_MS}ms`}
            repeatCount="indefinite"
          />
          <animate
            attributeName="cy"
            values={sampleRun(arc, 'y')}
            keyTimes={MOTION_KEY_TIMES}
            dur={`${MOTION_MS}ms`}
            repeatCount="indefinite"
          />
        </circle>
        <animate
          attributeName="opacity"
          values="0;1;1;0"
          keyTimes="0;0.015;0.96;1"
          dur={`${MOTION_MS}ms`}
          repeatCount="indefinite"
        />
      </g>
    </>
  );
}

// ── The two interactive sessions ───────────────────────────────────────────────
// Both coding jobs are one shape: an engineer talks with an agent, and the agent
// edits a device. The cast is the book's own — the operator emoji, the working
// agent with its spinning gears, the token units, and the thing the work lands
// on — so a reader who has met another chapter's figure needs no legend.
//
// Three actors and two lane pairs share one 68px band. The agent takes the tile's
// centre, so one loop tells the whole relay in order: the ask crosses to the agent,
// the agent's edit crosses to the device, the device answers, the answer crosses
// back. The band's height is not the constraint (the agent needs 46 of the 68px);
// the width is, which is why the node is scaled and each leg holds a sample of the
// traffic rather than a queue.
//
// Every leg carries the same number of units, so the four trains read symmetric
// around the agent: a leg is a sample of the traffic, never a queue.
//
// Between the agent and the device the units are the agent's own work: a tool call
// leads every edit leg as the book's call token (`code`), beside the patch it lands
// and the payload a call carries, and the device hands back its log, its render, or
// its artifact. The pitch — not the list length — decides how many units are in
// view, so a fourth unit would crowd the lane instead of lengthening it.
//
// The tiles differ by device and by the modalities they accept, which is how the
// chapter splits the work: the backend card takes text only and edits through
// tools, while frontend work also takes a reference image and now and then a screen
// recording. Both lanes carry the book's token vocabulary, so one figure cannot
// invent a private glyph.

// The horizontal budget lives in `FourJobsBoardSession`, where the geometry test
// reads it without a DOM.

const OPERATOR_SIZE = 32;
/** Centred on the two lanes below. */
const OPERATOR_Y = 18;
/** Rails sit close to the band's edges so their tokens, which ride beside each
    rail, stay inside the 68px band. */
const REQUEST_Y = 24;
const RESPONSE_Y = 46;
/** Dense tier: small enough that a few units read as traffic, large enough that each
    silhouette separates (square, circle, octagon, capsule, triangle). */
const TOKEN_SIZE = DIAGRAM_TOKEN_SIZE.dense;
/** One loop, four phases, three units each: the trains hold the same count, so no
    lane looks busier than another. A phase may start while the one before it fades
    out, and a step keeps the units apart at either tile width — the tightest is the
    edit leg's 22px pitch on the phone's rack, against a 12px unit. */
const RELAY = {
  ask: { startMs: 0, stepMs: 325, travelMs: 1000 },
  edit: { startMs: 1500, stepMs: 220, travelMs: 800 },
  result: { startMs: 2800, stepMs: 220, travelMs: 800 },
  answer: { startMs: 4100, stepMs: 420, travelMs: 1300 },
} as const;
const TOKEN_FADE_MS = 260;
const DEVICE_Y = 12;
const DEVICE_HEIGHT = 44;
const DEVICE_INSET = 3;
/** The change lands as the last edit unit arrives (1500 + 2×220 + 800), and the beat
    frames it. Both tiles offset from the design tile's beat at 0, so no two tiles
    ever pulse together. */
const DEVICE_BEAT_MS = 2740;

/** The agent's robot size. The gear satellites scale with it. */
const AGENT_SIZE = 48;
/** The robot renders at the operator's size, so the two actors read at one weight.
    The gears ride ~15% wider than the robot, well inside `SESSION_ART.agentWidth`. */
const AGENT_SCALE = OPERATOR_SIZE / AGENT_SIZE;
/** The node's origin is the robot's ink centre, so this centres the robot on the band. */
const AGENT_Y = 34;
/** Turns for the working middle of the clock, then holds. A delay would shift the
    gear's SMIL iteration off the board's clock, so it starts at zero. */
const AGENT_SPIN: WorkingAgentActivation = {
  activeMs: 4600,
  cycleMs: CYCLE_MS,
  delayMs: 0,
};

function BackendSessionArt({
  width,
  tone,
  beatName,
}: {
  width: number;
  tone: JobTone;
  beatName: string;
}) {
  return (
    <SessionArt
      width={width}
      tone={tone}
      beatName={beatName}
      device="rack"
      tokens={{
        ask: ['text', 'text', 'text'],
        edit: ['code', 'text', 'generic'],
        result: ['text', 'generic', 'text'],
        answer: ['text', 'text', 'text'],
      }}
    />
  );
}

function FrontendSessionArt({
  width,
  tone,
  beatName,
}: {
  width: number;
  tone: JobTone;
  beatName: string;
}) {
  return (
    <SessionArt
      width={width}
      tone={tone}
      beatName={beatName}
      device="phone"
      tokens={{
        ask: ['image', 'text', 'video'],
        edit: ['code', 'text', 'generic'],
        result: ['image', 'text', 'generic'],
        answer: ['text', 'text', 'image'],
      }}
    />
  );
}

// The relay in order: the ask runs out to the agent, the edit runs on to the device,
// the result comes back to the agent, the answer comes back to the operator. Arrows
// tell the direction, so no lane needs a label.
function SessionArt({
  width,
  tone,
  beatName,
  device,
  tokens,
}: {
  width: number;
  tone: JobTone;
  beatName: string;
  device: SessionDevice;
  tokens: SessionTokens;
}) {
  const box = sessionLayout(width, device);
  return (
    <g>
      <EmojiImage
        asset={EMOJI.operator}
        x={0}
        y={OPERATOR_Y}
        size={OPERATOR_SIZE}
      />
      <SessionLanes box={box} tone={tone} tokens={tokens} />
      <SessionAgent x={box.agentX} />
      <SessionDevice
        kind={device}
        x={box.deviceX}
        width={box.deviceWidth}
        beatName={beatName}
      />
    </g>
  );
}

/** The four legs of the relay, one per lane. */
type SessionTokens = {
  ask: readonly TokenUnitModality[];
  edit: readonly TokenUnitModality[];
  result: readonly TokenUnitModality[];
  answer: readonly TokenUnitModality[];
};

type LaneSpec = {
  key: string;
  d: string;
  tokens: readonly TokenUnitModality[];
  startMs: number;
  stepMs: number;
  travelMs: number;
  orientation: 'above' | 'below';
  dashed?: boolean;
};

/** One table for all four lanes, so a leg cannot take another leg's phase. */
function sessionLanes(
  { left, right }: SessionBox,
  tokens: SessionTokens
): LaneSpec[] {
  return [
    {
      key: 'ask',
      d: outward(left, REQUEST_Y),
      tokens: tokens.ask,
      ...RELAY.ask,
      orientation: 'above',
    },
    {
      key: 'edit',
      d: outward(right, REQUEST_Y),
      tokens: tokens.edit,
      ...RELAY.edit,
      orientation: 'above',
    },
    {
      key: 'result',
      d: homeward(right, RESPONSE_Y),
      tokens: tokens.result,
      ...RELAY.result,
      orientation: 'below',
      dashed: true,
    },
    {
      key: 'answer',
      d: homeward(left, RESPONSE_Y),
      tokens: tokens.answer,
      ...RELAY.answer,
      orientation: 'below',
      dashed: true,
    },
  ];
}

function outward({ from, to }: LaneSpan, y: number) {
  return `M ${from} ${y} H ${to}`;
}

function homeward({ from, to }: LaneSpan, y: number) {
  return `M ${to} ${y} H ${from}`;
}

function SessionLanes({
  box,
  tone,
  tokens,
}: {
  box: SessionBox;
  tone: JobTone;
  tokens: SessionTokens;
}) {
  return (
    <g>
      {sessionLanes(box, tokens).map((lane) => (
        <SessionLane key={lane.key} tone={tone} {...lane} />
      ))}
    </g>
  );
}

/** Scaled from the robot's size, so the gears follow it without shrinking the lanes. */
function SessionAgent({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} ${AGENT_Y}) scale(${AGENT_SCALE})`}>
      <WorkingAgentNode x={0} y={0} size={AGENT_SIZE} activation={AGENT_SPIN} />
    </g>
  );
}

// One lane of tokens, on the board's clock. The tokens ride beside their rail —
// above the request, below the answer — so the line stays unbroken and the two
// groups never collide in the band's middle.
function SessionLane({
  d,
  tokens,
  tone,
  startMs,
  travelMs,
  stepMs,
  orientation,
  dashed,
}: {
  d: string;
  tokens: readonly TokenUnitModality[];
  tone: JobTone;
  startMs: number;
  travelMs: number;
  stepMs: number;
  orientation: 'above' | 'below';
  /** The answer returns over a broken rail: direction alone is hard to read at
      this size, and a dashed rail also says the work comes back in pieces. */
  dashed?: boolean;
}) {
  return (
    <TokenArrowTrain
      d={d}
      tokens={tokens.map((modality) => ({
        modality,
        signal: modalitySignal(modality),
      }))}
      tone={tone}
      stroke={tileToneVars(tone).stroke}
      timing={{
        cycleMs: CYCLE_MS,
        travelMs,
        fadeMs: TOKEN_FADE_MS,
        repeat: 'loop',
        startDelayMs: startMs,
      }}
      stagger={{ mode: 'fixedStep', stepMs }}
      size={TOKEN_SIZE}
      laneOrientation={orientation}
      strokeWidth={DIAGRAM_STROKE.default}
      pathClassName={dashed ? styles.dashedLane : undefined}
    />
  );
}

function SessionDevice({
  kind,
  x,
  width,
  beatName,
}: {
  kind: SessionDevice;
  x: number;
  width: number;
  beatName: string;
}) {
  return (
    <g
      className={clsx(shared.arrivalBeat, shared.arrivalBeatSvg)}
      style={beatStyle(beatName, DEVICE_BEAT_MS)}
    >
      {kind === 'rack' ? (
        <Rack x={x} width={width} />
      ) : (
        <Phone x={x} width={width} />
      )}
    </g>
  );
}

const RACK_BAYS = 3;
const BAY_HEIGHT = 9;
const BAY_PITCH = 13;
/** One bay takes the change, so the eye has one place to look. */
const CHANGED_BAY = 1;

function Rack({ x, width }: { x: number; width: number }) {
  return (
    <g className={styles.stroke}>
      <rect
        x={x}
        y={DEVICE_Y}
        width={width}
        height={DEVICE_HEIGHT}
        fill="var(--surface-raised)"
        stroke="var(--border-default)"
      />
      {Array.from({ length: RACK_BAYS }, (_, index) => {
        const y = DEVICE_Y + DEVICE_INSET + index * BAY_PITCH;
        return (
          <g key={y}>
            <rect
              x={x + DEVICE_INSET}
              y={y}
              width={width - DEVICE_INSET * 2}
              height={BAY_HEIGHT}
              fill={
                index === CHANGED_BAY
                  ? 'var(--text-body)'
                  : 'var(--border-subtle)'
              }
            />
          </g>
        );
      })}
    </g>
  );
}

const PHONE_SCREEN_INSET = 3;
const PHONE_CHANGE_Y = 15;
const PHONE_CHANGE_HEIGHT = 14;

function Phone({ x, width }: { x: number; width: number }) {
  const inner = width - PHONE_SCREEN_INSET * 2;
  return (
    <g className={styles.stroke}>
      <rect
        x={x}
        y={DEVICE_Y}
        width={width}
        height={DEVICE_HEIGHT}
        fill="var(--surface-raised)"
        stroke="var(--text-body)"
        strokeWidth={1.5}
      />
      <rect
        x={x + PHONE_SCREEN_INSET}
        y={DEVICE_Y + PHONE_SCREEN_INSET}
        width={inner}
        height={DEVICE_HEIGHT - PHONE_SCREEN_INSET * 2}
        fill="var(--surface-raised)"
        stroke="var(--border-default)"
      />
      <rect
        x={x + PHONE_SCREEN_INSET}
        y={DEVICE_Y + PHONE_CHANGE_Y}
        width={inner}
        height={PHONE_CHANGE_HEIGHT}
        fill="var(--text-body)"
      />
      <line
        x1={x + width / 2 - 4}
        y1={DEVICE_Y + DEVICE_HEIGHT - 6}
        x2={x + width / 2 + 4}
        y2={DEVICE_Y + DEVICE_HEIGHT - 6}
        stroke="var(--border-default)"
      />
    </g>
  );
}
