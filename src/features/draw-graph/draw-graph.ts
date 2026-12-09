import type { NumericColumn } from "../../shared/table";

const WIDTH = 960;
const HEIGHT = 540;

/**
 * Draws a column as a line graph and returns the picture as SVG.
 *
 * SVG is text, which makes the drawing easy to test: a test can read back
 * where each point was put. Turning it into an image file is a separate,
 * mechanical step.
 */
export function drawGraph(column: NumericColumn): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Helvetica, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="white"/>`,
    `<text class="title" x="${WIDTH / 2}" y="36" text-anchor="middle" font-size="22" font-weight="bold">${escapeXml(column.header)}</text>`,
    `</svg>`,
  ].join("\n");
}

// Text from the page must not be read as part of the picture's markup.
function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
