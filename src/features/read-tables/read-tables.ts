import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { Table } from "../../shared/table";

/**
 * Turns the HTML of a page into its tables: for each one, the text of the
 * header cells and the text of the cells in each row.
 */
export function readTables(html: string): Table[] {
  const $ = cheerio.load(html);

  const textsOf = (row: Element | undefined) =>
    $(row)
      .children("th, td")
      .toArray()
      .map((cell) => $(cell).text().trim());

  /** The rows of this table, without the rows of any table inside it. */
  const rowsOf = (table: Element) =>
    $(table)
      .find("tr")
      .toArray()
      .filter((row) => $(row).closest("table").is(table))
      // Wikipedia leaves an empty <tr> after some header rows. It shows
      // nothing on the page, so it is not a row of the table.
      .filter((row) => $(row).children("th, td").length > 0);

  // A header row is made only of header cells. A body row may start with
  // one too (<th scope="row">), so one header cell is not enough.
  const isHeaderRow = (row: Element) => {
    const cells = $(row).children("th, td");
    return cells.length > 0 && cells.filter("td").length === 0;
  };

  return $("table")
    .toArray()
    .flatMap((table) => {
      const rows = rowsOf(table);
      const headerIndex = rows.findIndex(isHeaderRow);
      // No header row: the table lays out a notice box, not data.
      if (headerIndex === -1) return [];

      return [
        {
          headers: textsOf(rows[headerIndex]),
          rows: rows.slice(headerIndex + 1).map(textsOf),
        },
      ];
    });
}
