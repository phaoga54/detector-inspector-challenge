import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import { visibleText } from "./cell-text";

// The most rows or columns one cell is allowed to cover.
const MAX_SPAN = 1000;

/**
 * Lays the rows of a table out as a grid, one text per column in every row.
 *
 * A cell with rowspan or colspan covers several places in the grid. Its
 * text is written into each of them, so that the cells after it stay under
 * their own headers.
 */
export function layOut($: CheerioAPI, rows: Element[]): string[][] {
  const grid: string[][] = rows.map(() => []);

  rows.forEach((row, rowIndex) => {
    let column = 0;
    for (const cell of $(row).children("th, td").toArray()) {
      // Skip the places already taken by a cell that spans down from a row
      // above.
      while (grid[rowIndex]![column] !== undefined) column++;

      const text = visibleText($, cell);
      const lastRow = Math.min(rowIndex + spanOf($, cell, "rowspan"), rows.length);
      const lastColumn = column + spanOf($, cell, "colspan");
      for (let r = rowIndex; r < lastRow; r++) {
        for (let c = column; c < lastColumn; c++) grid[r]![c] = text;
      }
      column = lastColumn;
    }
  });

  // A place no cell reached is an empty cell.
  return grid.map((row) => Array.from(row, (text) => text ?? ""));
}

function spanOf($: CheerioAPI, cell: Element, attribute: "rowspan" | "colspan"): number {
  const span = Number.parseInt($(cell).attr(attribute) ?? "1", 10);
  // A missing or broken value means one. The upper limit keeps a page with
  // colspan="1000000" from filling the memory.
  return Number.isNaN(span) || span < 1 ? 1 : Math.min(span, MAX_SPAN);
}
