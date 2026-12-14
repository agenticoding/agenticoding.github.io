/**
 * Frame geometry for the three model-profile sheets. A sheet owns its height and
 * row pitch; every shared coordinate lives here so the trio cannot drift into
 * three frames. Values are the desktop design width; the drawing scales.
 */
export const SHEET = {
  width: 880,
  /** Gutter: identity of the row subject. */
  plotX: 248,
  /** Right edge of every rail and value column. */
  plotRight: 856,
  /** One key row, inside the drawing, above the bands. */
  keyY: 18,
  /** Every band title sits on this line. */
  titleY: 50,
  /** Every band axis sits on this line: title, scale, then evidence. */
  axisY: 64,
  /** Grid starts below the axis, not at it. */
  gridTop: 80,
} as const;

/** Job ticks: one hairline per job, on a fixed pitch, so a job always lands in
 * the same slot down the sheet and two ticks read as "both". */
export const JOB_TICKS = {
  width: 3,
  height: 8,
  pitch: 6,
  /** Left edge of slot 0, in the desktop label gutter. Four slots end at 235,
   * inside the 248px gutter, so a tick never touches a rail. */
  x: 214,
  /** Gap between a phone row's name and its first tick. Wider than the desktop
   * slot gap because the name width here is an estimate, and a row that names
   * its own scale (a rating, or a reversed range) runs long. */
  mobileGap: 14,
} as const;

export const MOBILE_SHEET = {
  width: 360,
  plotX: 8,
  plotRight: 352,
  keyY: 14,
  titleY: 40,
} as const;
