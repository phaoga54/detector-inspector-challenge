import { parseNumber } from "../parse-number";
import type { NumericColumn, Table } from "../../shared/table";

/**
 * Returns the column to plot from the tables of a page, or null when no
 * column holds numbers.
 *
 * The column with the most numbers wins, because it gives the fullest graph.
 * Between equals the first one wins: the earlier table, then the column
 * further left.
 */
export function chooseNumericColumn(tables: Table[]): NumericColumn | null {
  let best: NumericColumn | null = null;

  for (const column of tables.flatMap(numericColumnsOf)) {
    // Strictly more, so that an earlier column keeps its place on a tie.
    if (best === null || countNumbers(column) > countNumbers(best)) best = column;
  }
  return best;
}

function numericColumnsOf(table: Table): NumericColumn[] {
  return table.headers
    .map((header, index) => {
      // A row may be shorter than the header row; its missing cells are empty.
      const cells = table.rows.map((row) => (row[index] ?? "").trim());
      return { header, cells, values: cells.map(parseNumber) };
    })
    .filter(({ cells, values }) => isNumeric(cells, values))
    .map(({ header, values }) => ({ header, values }));
}

/**
 * A column is numeric when more than half of its filled cells are numbers.
 *
 * Asking for every cell would lose real columns, where one value is
 * "unknown" or written in words. Asking for any number would pick a column
 * of titles because one of them is "1984". Empty cells are left out of the
 * count: a gap says nothing about what kind of column it is.
 */
function isNumeric(cells: string[], values: (number | null)[]): boolean {
  const filledCells = cells.filter((cell) => cell !== "").length;
  const numbers = values.filter((value) => value !== null).length;
  return numbers > filledCells / 2;
}

function countNumbers(column: NumericColumn): number {
  return column.values.filter((value) => value !== null).length;
}
