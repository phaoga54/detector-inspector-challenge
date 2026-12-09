import type { NumericColumn } from "../../shared/table";
import { rowAxis, valueAxis } from "./axes";
import { HEIGHT, LINE_COLOUR, TEXT_COLOUR, WIDTH } from "./layout";
import { unbrokenRuns } from "./line";
import { scaleFor } from "./scale";
import { escapeXml } from "./xml";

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
    `<text class="title" x="${WIDTH / 2}" y="36" text-anchor="middle" font-size="22" font-weight="bold">${escapeXml(titleOf(column))}</text>`,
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
 * The header of the column, followed by its unit: "Mark (m)".
 *
 * Many headers name the unit already, as "Length (km)" and "Height m" do.
 * The header is compared word by word, because "Mark" contains an "m" but
 * does not name metres.
 */
function titleOf({ header, unit }: NumericColumn): string {
  const wordsOfHeader = header.split(/[\s()[\],]+/);
  return unit === null || wordsOfHeader.includes(unit) ? header : `${header} (${unit})`;
}
