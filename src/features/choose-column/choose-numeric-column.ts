import type { NumericColumn, Table } from "../../shared/table";
import { parseNumber } from "../parse-number";
import { countsTheRows } from "./rules/counts-the-rows";
import { holdsYears } from "./rules/holds-years";
import { isNumeric } from "./rules/is-numeric";
import { writtenTheEuropeanWay } from "./rules/written-the-european-way";
import { sharedUnit } from "./shared-unit";

/**
 * Returns the column to plot from the tables of a page, or null when no
 * column holds numbers.
 *
 * A column is a candidate when it passes every rule in ./rules: it is
 * numeric, and it is not a counter, a list of years, or written the
 * European way. Each rule is one file with its reason at the top.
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

function countNumbers(column: NumericColumn): number {
  return column.values.filter((value) => value !== null).length;
}
