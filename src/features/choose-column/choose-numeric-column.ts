import { parseNumber } from "../parse-number";
import type { NumericColumn, Table } from "../../shared/table";

/**
 * Returns the column to plot from the tables of a page.
 */
export function chooseNumericColumn(tables: Table[]): NumericColumn | null {
  for (const table of tables) {
    for (const [index, header] of table.headers.entries()) {
      // A row may be shorter than the header row; its missing cells are empty.
      const cells = table.rows.map((row) => (row[index] ?? "").trim());
      const values = cells.map(parseNumber);
      const filledCells = cells.filter((cell) => cell !== "").length;
      const numbers = values.filter((value) => value !== null).length;
      if (numbers > 0 && numbers === filledCells) return { header, values };
    }
  }
  return null;
}
