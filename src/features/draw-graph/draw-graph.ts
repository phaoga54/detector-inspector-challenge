import type { NumericColumn } from "../../shared/table";

const WIDTH = 960;
const HEIGHT = 540;

// The rectangle the values are drawn in. The space around it holds the
// title and the axis labels.
const PLOT = { left: 90, right: WIDTH - 30, top: 60, bottom: HEIGHT - 60 };

const LINE_COLOUR = "#1f77b4";

interface Point {
  x: number;
  y: number;
}

/**
 * Draws a column as a line graph and returns the picture as SVG.
 *
 * SVG is text, which makes the drawing easy to test: a test can read back
 * where each point was put. Turning it into an image file is a separate,
 * mechanical step.
 */
export function drawGraph(column: NumericColumn): string {
  const places = placePoints(column.values);
  const points = places.filter((place) => place !== null);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Helvetica, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="white"/>`,
    `<text class="title" x="${WIDTH / 2}" y="36" text-anchor="middle" font-size="22" font-weight="bold">${escapeXml(column.header)}</text>`,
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
 * Gives each value its place in the picture, or null for a row without one.
 *
 * Rows run from left to right in the order of the table. The smallest value
 * sits on the bottom edge of the plot and the largest on the top edge, so
 * the graph uses the whole height whatever the size of the numbers.
 */
function placePoints(values: (number | null)[]): (Point | null)[] {
  const numbers = values.filter((value) => value !== null);
  // Not Math.min(...numbers): spreading a very long column into arguments
  // overflows the call stack.
  let lowest = Infinity;
  let highest = -Infinity;
  for (const number of numbers) {
    if (number < lowest) lowest = number;
    if (number > highest) highest = number;
  }

  // With one row there is no distance between rows, and with equal values
  // there is no distance between heights. Dividing by that zero would place
  // nothing, so such a column is drawn in the middle instead.
  const xOf = (row: number) =>
    values.length === 1
      ? (PLOT.left + PLOT.right) / 2
      : PLOT.left + (row * (PLOT.right - PLOT.left)) / (values.length - 1);

  // SVG counts y from the top, so a larger value gets a smaller y.
  const yOf = (value: number) =>
    highest === lowest
      ? (PLOT.top + PLOT.bottom) / 2
      : PLOT.bottom - ((value - lowest) * (PLOT.bottom - PLOT.top)) / (highest - lowest);

  return values.map((value, row) =>
    value === null ? null : { x: rounded(xOf(row)), y: rounded(yOf(value)) },
  );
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

// Text from the page must not be read as part of the picture's markup.
function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
