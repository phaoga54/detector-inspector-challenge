import { parseNumber } from "../parse-number";
import type { NumericColumn, Table } from "../../shared/table";

/**
 * Returns the column to plot from the tables of a page.
 */
export function chooseNumericColumn(tables: Table[]): NumericColumn | null {
  for (const table of tables) {
    for (const [index, header] of table.headers.entries()) {
      const values = table.rows.map((row) => parseNumber(row[index] ?? ""));
      if (values.every((value) => value !== null)) return { header, values };
    }
  }
  return null;
}
