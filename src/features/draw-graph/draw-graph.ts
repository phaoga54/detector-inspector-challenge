import type { NumericColumn } from "../../shared/table";

const WIDTH = 960;
const HEIGHT = 540;

// The rectangle the values are drawn in. The space around it holds the
// title and the axis labels.
const PLOT = { left: 90, right: WIDTH - 30, top: 60, bottom: HEIGHT - 60 };

const LINE_COLOUR = "#1f77b4";
const GRID_COLOUR = "#dddddd";
const TEXT_COLOUR = "#333333";

interface Point {
  x: number;
  y: number;
}

// How many labelled levels the value axis has. More would crowd a picture
// of this size.
const VALUE_LABELS = 5;

// The most labels the row axis has. A label under every one of 241 rows
// would be an unreadable smear.
const MAX_ROW_LABELS = 10;

// The most decimals a label is written with. JavaScript numbers carry about
// fifteen meaningful digits; the limit keeps a label on the picture.
const MOST_DECIMALS = 12;

/** Where a row and a value fall inside the plot. */
interface Scale {
  lowest: number;
  highest: number;
  xOf(row: number): number;
  yOf(value: number): number;
}

/**
 * Draws a column as a line graph and returns the picture as SVG.
 *
 * SVG is text, which makes the drawing easy to test: a test can read back
 * where each point was put. Turning it into an image file is a separate,
 * mechanical step.
 */
export function drawGraph(column: NumericColumn): string {
  const scale = scaleFor(column.values);
  const places = column.values.map((value, row) =>
    value === null ? null : { x: scale.xOf(row), y: scale.yOf(value) },
  );
  const points = places.filter((place) => place !== null);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Helvetica, Arial, sans-serif" fill="${TEXT_COLOUR}">`,
    `<rect width="100%" height="100%" fill="white"/>`,
    `<text class="title" x="${WIDTH / 2}" y="36" text-anchor="middle" font-size="22" font-weight="bold">${escapeXml(column.header)}</text>`,
    ...valueAxis(scale),
    ...rowAxis(scale, column.values.length),
    ...unbrokenRuns(places).map(
      (run) =>
        `<polyline class="line" points="${run.map(({ x, y }) => `${x},${y}`).join(" ")}" fill="none" stroke="${LINE_COLOUR}" stroke-width="2"/>`,
    ),
    ...points.map(
      ({ x, y }) => `<circle class="point" cx="${x}" cy="${y}" r="3" fill="${LINE_COLOUR}"/>`,
    ),
    `</svg>`,
  ].join("\n");
}

/**
 * Works out where rows and values fall inside the plot.
 *
 * Rows run from left to right in the order of the table. The smallest value
 * sits on the bottom edge of the plot and the largest on the top edge, so
 * the graph uses the whole height whatever the size of the numbers.
 */
function scaleFor(values: (number | null)[]): Scale {
  // Not Math.min(...values): spreading a very long column into arguments
  // overflows the call stack.
  let lowest = Infinity;
  let highest = -Infinity;
  for (const value of values) {
    if (value === null) continue;
    if (value < lowest) lowest = value;
    if (value > highest) highest = value;
  }

  return {
    lowest,
    highest,
    // With one row there is no distance between rows, and with equal values
    // there is no distance between heights. Dividing by that zero would
    // place nothing, so such a column is drawn in the middle instead.
    xOf: (row) =>
      rounded(
        values.length === 1
          ? (PLOT.left + PLOT.right) / 2
          : PLOT.left + (row * (PLOT.right - PLOT.left)) / (values.length - 1),
      ),
    // SVG counts y from the top, so a larger value gets a smaller y.
    yOf: (value) =>
      rounded(
        highest === lowest
          ? (PLOT.top + PLOT.bottom) / 2
          : PLOT.bottom - ((value - lowest) * (PLOT.bottom - PLOT.top)) / (highest - lowest),
      ),
  };
}

/** Level lines across the plot, each labelled with its value, top first. */
function valueAxis({ lowest, highest, yOf }: Scale): string[] {
  // Equal values share one level, so one label says it all.
  const levels =
    highest === lowest
      ? [highest]
      : Array.from(
          { length: VALUE_LABELS },
          (_, index) => highest - (index * (highest - lowest)) / (VALUE_LABELS - 1),
        );

  const decimals = decimalsToTellApart((highest - lowest) / (VALUE_LABELS - 1));

  return levels.flatMap((value) => [
    `<line class="grid" x1="${PLOT.left}" y1="${yOf(value)}" x2="${PLOT.right}" y2="${yOf(value)}" stroke="${GRID_COLOUR}"/>`,
    `<text class="value-label" x="${PLOT.left - 10}" y="${yOf(value) + 4}" text-anchor="end" font-size="13">${formatValue(value, decimals)}</text>`,
  ]);
}

/** Row numbers under the plot, counted from 1 as a reader counts them. */
function rowAxis({ xOf }: Scale, rowCount: number): string[] {
  return [
    ...labelledRows(rowCount).map(
      (row) =>
        `<text class="row-label" x="${xOf(row - 1)}" y="${PLOT.bottom + 22}" text-anchor="middle" font-size="13">${row}</text>`,
    ),
    `<text class="row-axis-title" x="${(PLOT.left + PLOT.right) / 2}" y="${HEIGHT - 12}" text-anchor="middle" font-size="14">Row in the table</text>`,
  ];
}

/**
 * Picks the rows that get a label: evenly spaced from the first, and always
 * the last, so the reader can see how many rows there are.
 */
function labelledRows(rowCount: number): number[] {
  // The step that takes MAX_ROW_LABELS labels from the first row to the last.
  const step = Math.max(1, Math.ceil((rowCount - 1) / (MAX_ROW_LABELS - 1)));
  const rows: number[] = [];
  // The regular labels stop half a step short of the last row, so that the
  // label of the last row never runs into the one before it.
  for (let row = 1; row <= rowCount - step / 2; row += step) rows.push(row);
  if (rows.at(-1) !== rowCount) rows.push(rowCount);
  return rows;
}

/**
 * How many decimals a label needs so that two levels this far apart do not
 * read the same: none for a step of 500, two for a step of 0.16, six for a
 * step of 0.0000025.
 */
function decimalsToTellApart(step: number): number {
  if (!(step > 0)) return MOST_DECIMALS;
  // One decimal more than the first digit of the step that is not zero.
  const needed = Math.ceil(-Math.log10(step)) + 1;
  return Math.min(Math.max(needed, 0), MOST_DECIMALS);
}

// "8,232,000,000". Zeros at the end of the decimals are left off.
function formatValue(value: number, decimals: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

/**
 * Splits the points into the stretches that can be joined by a line: rows
 * next to each other that all have a value.
 *
 * A row without a value ends a stretch. A point with no neighbour on either
 * side is left out, because a line needs two ends; it is still drawn as a
 * point.
 */
function unbrokenRuns(places: (Point | null)[]): Point[][] {
  const runs: Point[][] = [[]];
  for (const place of places) {
    if (place === null) runs.push([]);
    else runs.at(-1)!.push(place);
  }
  return runs.filter((run) => run.length > 1);
}

// Three decimals are finer than a pixel and keep the file short.
function rounded(coordinate: number): number {
  return Math.round(coordinate * 1000) / 1000;
}

// XML allows the tab, the line break and the carriage return among the
// control characters, and no others.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose of this pattern
const NOT_ALLOWED_IN_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

// Text from the page must not be read as part of the picture's markup.
function escapeXml(text: string): string {
  return text
    .replace(NOT_ALLOWED_IN_XML, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
