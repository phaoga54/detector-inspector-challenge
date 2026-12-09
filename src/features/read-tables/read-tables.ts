import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import type { Table } from "../../shared/table";
import { columnNames, isTitle } from "./column-names";
import { layOut } from "./table-grid";

/**
 * Turns the HTML of a page into its data tables: for each one, the name of
 * every column and the text of the cells in each row.
 *
 * This file decides which <table> elements are data tables and where their
 * header ends. The work on single cells, on spanning cells and on header
 * names is in the files beside it.
 */
export function readTables(html: string): Table[] {
  const $ = cheerio.load(html);

  return $("table")
    .toArray()
    .flatMap((table) => {
      const rows = rowsOf($, table);
      const headerIndex = rows.findIndex((row) => isHeaderRow($, row));
      // No header row: the table lays out a notice box, not data.
      if (headerIndex === -1) return [];

      // The header is the run of header rows that starts there.
      let headerRowCount = 1;
      while (isHeaderRow($, rows[headerIndex + headerRowCount])) headerRowCount++;

      const grid = layOut($, rows.slice(headerIndex));
      const headerRows = grid.slice(0, headerRowCount).filter((row) => !isTitle(row));
      // Only a title above the cells: a navigation box, not a data table.
      if (headerRows.length === 0) return [];

      return [{ headers: columnNames(headerRows), rows: grid.slice(headerRowCount) }];
    });
}

/** The rows of this table, without the rows of any table inside it. */
function rowsOf($: CheerioAPI, table: Element): Element[] {
  return (
    $(table)
      .find("tr")
      .toArray()
      .filter((row) => $(row).closest("table").is(table))
      // Wikipedia leaves an empty <tr> after some header rows. It shows
      // nothing on the page, so it is not a row of the table.
      .filter((row) => $(row).children("th, td").length > 0)
  );
}

// A header row is made only of header cells. A body row may start with one
// too (<th scope="row">), so one header cell is not enough.
function isHeaderRow($: CheerioAPI, row: Element | undefined): boolean {
  if (row === undefined) return false;
  const cells = $(row).children("th, td");
  return cells.length > 0 && cells.filter("td").length === 0;
}
