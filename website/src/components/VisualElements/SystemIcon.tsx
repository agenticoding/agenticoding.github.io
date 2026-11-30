import React from 'react';

/** Monochrome lead icon for a tile whose concept has no OpenMoji glyph that reads on
    both themes, or whose tile carries a semantic hue that OpenMoji's palette cannot
    match (it has no teal, indigo or violet ink). `code` = deterministic code;
    `split` = one call fanned across the replica fleet (load balancing);
    `key` = identity and key enforcement; `container` = one shipping unit (a replica);
    `globe` = the network-facing edge; `store` = a cache store: tiers of media that keep
    blocks; `layers` = the model a runtime holds; `apps` = the client applications that
    call it (a launcher grid, because a callers tile must not wear a device). Ink is
    `currentColor`, so a caller can hand the glyph its tile's accent and the tile's hue
    and its ink agree. */
export type SystemGlyph =
  | 'code'
  | 'split'
  | 'key'
  | 'container'
  | 'globe'
  | 'store'
  | 'layers'
  | 'apps';

/** Cargo cells on the deck, as top-left corners in 24-grid units: rows of 5, 3 and 1,
    each row one cell aft of the row below. Cell 2.25 × 2.19 on a 2.93 pitch, lifted
    0.9 clear of the deck so the straight back stays visible under the stack. */
const CONTAINER_CARGO: ReadonlyArray<readonly [number, number]> = [
  [1.51, 9.19],
  [4.44, 9.19],
  [7.37, 9.19],
  [10.3, 9.19],
  [13.23, 9.19],
  [4.44, 6.4],
  [7.37, 6.4],
  [10.3, 6.4],
  [10.3, 3.61],
];

/** A launcher grid: one cell per client application, as top-left corners in 24-grid
    units. Nine 4.5 × 4.5 cells on a 7.5 pitch span 2.25..21.75, so the grid centres on
    12 and reads as "apps" — a device picture would name the hardware instead. */
const APPS_PITCH = 7.5;
const APPS_CELL = 4.5;
const APPS_CELLS: ReadonlyArray<readonly [number, number]> = [0, 1, 2].flatMap(
  (row) =>
    [0, 1, 2].map(
      (col) => [2.25 + col * APPS_PITCH, 2.25 + row * APPS_PITCH] as const
    )
);

const GLYPHS: Record<SystemGlyph, React.ReactNode> = {
  code: (
    <>
      <rect
        x="1.5"
        y="2.5"
        width="21"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M 6 8.5 L 10 12 L 6 15.5 M 12 16.5 H 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </>
  ),
  // Arms run to x 19..20 so the fan fills the box at the tile's 24px slot; short
  // arms collapsed into an arrowhead there.
  split: (
    <path
      d="M 3 12 H 8 M 8 12 L 19 4 M 8 12 H 20 M 8 12 L 19 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
  ),
  // Ring, shaft, two teeth: reads as the key the gateway's copy names, at 24px.
  key: (
    <>
      <circle
        cx="7.5"
        cy="12"
        r="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M 11.5 12 H 21 M 17 12 V 16 M 20 12 V 14.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </>
  ),
  // Adapted from the Docker mark: the fleet's shipping unit. Trademarked art, so the
  // silhouette is redrawn on the 24 grid and carries no brand colour — the tile's
  // accent is the only ink. It reads by MASS, not by outline: at 24px a stroked hull
  // turns into a basket, a stroked fluke into a lightning bolt (both rejected on
  // screenshot). Anatomy, measured off the mark and not guessed: the body's back rises
  // aft into the fluke's lower lobe (the tail bar that tips up at 22.4, 10.6) and the
  // fin is the upper lobe, so the notch between them exists without a drawn seam. A
  // flat deck running to the stern reads as a boat with a flag; the rise is the whale.
  // The 5+3+1 cargo rides the deck with a hairline gap, so the deck line stays visible.
  container: (
    <>
      <path
        d="M1.45 12.28 H15.85 C16.7 11.5 17.7 10.7 18.85 10.33 C19.6 10.12 20.5 10.1 21.25 10.26 C21.65 10.4 22.3 10.42 22.42 10.6 C22.55 10.8 22.35 11 22.15 11.15 C21.55 11.8 20.85 12.25 20.2 12.45 C19.6 12.62 19.3 12.7 19 12.8 C18.45 13.35 18.1 13.95 17.95 14.35 C17.35 15.75 16.3 16.95 14.75 18.1 C13.15 19.3 11.4 20.05 9.55 20.05 C7.2 20.05 5.05 19.3 3.9 18 C2.7 16.7 1.45 14.65 1.45 12.28 Z"
        fill="currentColor"
      />
      {/* Upper lobe: leaf on the rising back, base buried in the body so no seam shows. */}
      <path
        d="M16.45 12.5 C16.4 10.3 16.75 7.95 17.55 7.42 C18.5 7.95 19.2 9.1 19.35 10.2 L19.5 12.5 Z"
        fill="currentColor"
      />
      {CONTAINER_CARGO.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="2.25"
          height="2.19"
          fill="currentColor"
        />
      ))}
    </>
  ),
  // The meridian shares the circle's poles, so the ink stays inside the 24px box.
  globe: (
    <>
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="4"
        ry="8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M 3.5 12 H 20.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </>
  ),
  // A cylinder: the store holds blocks across tiers of media, so it reads by its stack
  // of bands, not by a box. The middle arcs bulge down, the way a section of a drum does.
  store: (
    <>
      <ellipse
        cx="12"
        cy="6"
        rx="8"
        ry="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M 4 6 V 18 C 4 19.66 7.58 21 12 21 C 16.42 21 20 19.66 20 18 V 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      <path
        d="M 4 12 C 4 13.66 7.58 15 12 15 C 16.42 15 20 13.66 20 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </>
  ),
  // The model is layers: a plate, then the two chevrons under it. Stroked, not filled,
  // because the ink is the tile's accent and three solid bands would read as a menu at
  // 24px. The plate's span sets the chevrons' width, so the stack cannot fan out.
  layers: (
    <>
      <path
        d="M 12 2.5 L 20.5 7 L 12 11.5 L 3.5 7 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      <path
        d="M 3.5 11.5 L 12 16 L 20.5 11.5 M 3.5 16 L 12 20.5 L 20.5 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
    </>
  ),
  // Filled cells, not stroked: at 24px six strokes would close into a box, while nine
  // solid squares read as a launcher at any size. Square corners keep the kit's language.
  apps: (
    <>
      {APPS_CELLS.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={APPS_CELL}
          height={APPS_CELL}
          fill="currentColor"
        />
      ))}
    </>
  ),
};

export function SystemIcon({
  glyph,
  x,
  y,
  size = 32,
  color = 'var(--text-muted)',
}: {
  glyph: SystemGlyph;
  x: number;
  y: number;
  size?: number;
  /** The ink. A tile hands its own accent, so a chromatic tile's glyph carries that
      hue instead of the kit's default gray. */
  color?: string;
}) {
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      color={color}
      aria-hidden="true"
    >
      {GLYPHS[glyph]}
    </svg>
  );
}
