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
    .filter(
      ({ cells, values }) =>
        isNumeric(cells, values) && !countsTheRows(values) && !writtenTheEuropeanWay(cells),
    )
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

/**
 * Says whether a column only numbers the rows, as "Rank" and "No." do.
 *
 * Such a column is full of numbers and usually stands first, so it would
 * win every time, and its graph is the same straight line for every table.
 *
 * It is recognised by its values, not by its header, which may be in any
 * language: whole numbers that start at 1, never go down, and never run
 * ahead of the row they are in. Rows that share a place ("1, 2, 2, 4") fit.
 */
function countsTheRows(values: (number | null)[]): boolean {
  const numbers = values.filter((value) => value !== null);
  // One number is not a pattern.
  if (numbers.length < 2 || numbers[0] !== 1) return false;

  let previous = 0;
  return values.every((value, rowIndex) => {
    if (value === null) return true;
    const fits = Number.isInteger(value) && value >= previous && value <= rowIndex + 1;
    previous = value;
    return fits;
  });
}

// "3.782.202": several groups of three digits joined by points.
// "1.234,50": a point between digit groups, then a decimal comma.
const EUROPEAN_NUMBER = /\d{1,3}(?:\.\d{3}){2,}(?!\d)|\d\.\d{3},\d/;

/**
 * Says whether the numbers of a column group their thousands with a point,
 * as German, Dutch or Spanish pages do.
 *
 * One cell cannot show it: "562.764" reads as a decimal. A column can: a
 * cell such as "3.782.202" is not a number written the English way. Once
 * one cell shows it, every reading of the other cells is a thousand times
 * too small, so the whole column is left alone.
 */
function writtenTheEuropeanWay(cells: string[]): boolean {
  return cells.some((cell) => EUROPEAN_NUMBER.test(cell));
}

function countNumbers(column: NumericColumn): number {
  return column.values.filter((value) => value !== null).length;
}
