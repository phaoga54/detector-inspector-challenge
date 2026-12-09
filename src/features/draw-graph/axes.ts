import { GRID_COLOUR, HEIGHT, LABEL_GAP, PLOT } from "./layout";
import type { Scale } from "./scale";

// The most labels the row axis has. A label under every one of 241 rows
// would be an unreadable smear.
const MAX_ROW_LABELS = 10;

/** Level lines across the plot, each labelled with its value, top first. */
export function valueAxis({ levels, labels, left, yOf }: Scale): string[] {
  return levels.flatMap((value, index) => [
    `<line class="grid" x1="${left}" y1="${yOf(value)}" x2="${PLOT.right}" y2="${yOf(value)}" stroke="${GRID_COLOUR}"/>`,
    `<text class="value-label" x="${left - LABEL_GAP}" y="${yOf(value) + 4}" text-anchor="end" font-size="13">${labels[index]}</text>`,
  ]);
}

/** Row numbers under the plot, counted from 1 as a reader counts them. */
export function rowAxis({ xOf, left }: Scale, rowCount: number): string[] {
  return [
    ...labelledRows(rowCount).map(
      (row) =>
        `<text class="row-label" x="${xOf(row - 1)}" y="${PLOT.bottom + 22}" text-anchor="middle" font-size="13">${row}</text>`,
    ),
    `<text class="row-axis-title" x="${(left + PLOT.right) / 2}" y="${HEIGHT - 12}" text-anchor="middle" font-size="14">Row in the table</text>`,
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
