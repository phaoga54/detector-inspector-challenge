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

  return $("table")
    .toArray()
    .map((table) => {
      const [headerRow, ...bodyRows] = $(table).find("tr").toArray();
      return { headers: textsOf(headerRow), rows: bodyRows.map(textsOf) };
    });
}
