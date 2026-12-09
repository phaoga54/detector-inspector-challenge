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
  const points = placePoints(column.values).filter((place) => place !== null);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Helvetica, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="white"/>`,
    `<text class="title" x="${WIDTH / 2}" y="36" text-anchor="middle" font-size="22" font-weight="bold">${escapeXml(column.header)}</text>`,
    `<polyline class="line" points="${points.map(({ x, y }) => `${x},${y}`).join(" ")}" fill="none" stroke="${LINE_COLOUR}" stroke-width="2"/>`,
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
  const lowest = Math.min(...numbers);
  const highest = Math.max(...numbers);

  const columnWidth = (PLOT.right - PLOT.left) / (values.length - 1);
  const heightPerUnit = (PLOT.bottom - PLOT.top) / (highest - lowest);

  return values.map((value, row) =>
    value === null
      ? null
      : {
          x: rounded(PLOT.left + row * columnWidth),
          // SVG counts y from the top, so a larger value gets a smaller y.
          y: rounded(PLOT.bottom - (value - lowest) * heightPerUnit),
        },
  );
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
