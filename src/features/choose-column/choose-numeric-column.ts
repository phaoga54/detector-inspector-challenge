import { parseNumber, unitOf } from "../parse-number";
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
        isNumeric(cells, values) &&
        !countsTheRows(values) &&
        !holdsYears(cells, values) &&
        !writtenTheEuropeanWay(cells),
    )
    .map(({ header, cells, values }) => ({ header, values, unit: sharedUnit(cells) }));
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

// A year as it is written in a table: four digits and nothing else, apart
// from a footnote marker.
const BARE_YEAR = /^\d{4}(?:\s*\[[^\]]*\])*$/;

/**
 * Says whether a column lists years.
 *
 * It is recognised by its values, not by its header: every number is
 * written as four bare digits and lies between 1000 and 2100. A measurement
 * in that range nearly always shows itself by a unit, a thousands separator
 * or a decimal ("1,915 m", "1915.5").
 */
function holdsYears(cells: string[], values: (number | null)[]): boolean {
  const numbers = values.filter((value) => value !== null);
  // One number is not a pattern.
  if (numbers.length < 2) return false;

  return values.every(
    (value, row) =>
      value === null || (BARE_YEAR.test(cells[row]!) && value >= 1000 && value <= 2100),
  );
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

/**
 * Finds the unit that more than half of the values of a column are written
 * with, or null when there is none.
 *
 * Bare numbers count as having no unit, so a column of mostly bare numbers
 * names none. Nor does a column split between units: "m" on the axis of a
 * column half in feet would be a false claim.
 */
function sharedUnit(cells: string[]): string | null {
  const numberCells = cells.filter((cell) => parseNumber(cell) !== null);
  const counts = new Map<string, number>();
  for (const cell of numberCells) {
    const unit = unitOf(cell);
    if (unit !== null) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  }

  for (const [unit, count] of counts) {
    if (count > numberCells.length / 2) return unit;
  }
  return null;
}

function countNumbers(column: NumericColumn): number {
  return column.values.filter((value) => value !== null).length;
}
