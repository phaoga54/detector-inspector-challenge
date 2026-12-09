import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { Table } from "../../shared/table";

// Parts of a cell that the reader of the page never sees as its text:
// style sheets and scripts, and the footnote markers Wikipedia adds as
// <sup class="reference">[1]</sup>.
const NOT_CELL_TEXT = "style, script, sup.reference";

// Characters that show nothing on the page. They are not allowed in an SVG
// picture or in a file name, which is where a header ends up. Tab and line
// break are left for the step that turns all white space into single spaces.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose of this pattern
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;

// The most rows or columns one cell is allowed to cover.
const MAX_SPAN = 1000;

// Elements the page shows on a line of their own.
const BLOCKS = "p, div, li, dd, dt, tr, h1, h2, h3, h4, h5, h6";

/**
 * Turns the HTML of a page into its tables: for each one, the text of the
 * header cells and the text of the cells in each row.
 */
export function readTables(html: string): Table[] {
  const $ = cheerio.load(html);

  /** The text of a cell as it is shown on the page, on one line. */
  function visibleText(cell: Element): string {
    const copy = $(cell).clone();
    copy.find(NOT_CELL_TEXT).remove();
    copy.find("[hidden]").remove();
    copy.find("[style]").filter((_, element) => isHidden($(element).attr("style"))).remove();
    // The page shows these on lines of their own. Without a space in their
    // place, "<li>1</li><li>2</li>" would be read as the number 12.
    copy.find("br").replaceWith(" ");
    copy.find(BLOCKS).before(" ").after(" ");
    return copy.text().replace(CONTROL_CHARACTERS, "").replace(/\s+/g, " ").trim();
  }

  /**
   * Lays the rows out as a grid, one text per column in every row.
   *
   * A cell with rowspan or colspan covers several places in the grid. Its
   * text is written into each of them, so that the cells after it stay
   * under their own headers.
   */
  function layOut(rows: Element[]): string[][] {
    const grid: string[][] = rows.map(() => []);

    rows.forEach((row, rowIndex) => {
      let column = 0;
      for (const cell of $(row).children("th, td").toArray()) {
        // Skip the places already taken by a cell that spans down from a
        // row above.
        while (grid[rowIndex]![column] !== undefined) column++;

        const text = visibleText(cell);
        const lastRow = Math.min(rowIndex + spanOf(cell, "rowspan"), rows.length);
        const lastColumn = column + spanOf(cell, "colspan");
        for (let r = rowIndex; r < lastRow; r++) {
          for (let c = column; c < lastColumn; c++) grid[r]![c] = text;
        }
        column = lastColumn;
      }
    });

    // A place no cell reached is an empty cell.
    return grid.map((row) => Array.from(row, (text) => text ?? ""));
  }

  const spanOf = (cell: Element, attribute: "rowspan" | "colspan") => {
    const span = Number.parseInt($(cell).attr(attribute) ?? "1", 10);
    // A missing or broken value means one. The upper limit keeps a page
    // with colspan="1000000" from filling the memory.
    return Number.isNaN(span) || span < 1 ? 1 : Math.min(span, MAX_SPAN);
  };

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
  const isHeaderRow = (row: Element | undefined) => {
    if (row === undefined) return false;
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

      // The header is the run of header rows that starts there.
      let headerRowCount = 1;
      while (isHeaderRow(rows[headerIndex + headerRowCount])) headerRowCount++;

      const grid = layOut(rows.slice(headerIndex));
      const headerRows = grid.slice(0, headerRowCount).filter((row) => !isTitle(row));
      // Only a title above the cells: a navigation box, not a data table.
      if (headerRows.length === 0) return [];

      return [{ headers: columnNames(headerRows), rows: grid.slice(headerRowCount) }];
    });
}

// Wikipedia hides sort keys with an inline style, written with or without a
// space after the colon.
function isHidden(style: string | undefined): boolean {
  return /display:\s*none/i.test(style ?? "");
}

/**
 * Says whether a header row is the title of the table: one cell that covers
 * the whole width, so every column shows the same text. It names the table,
 * not any one column.
 */
function isTitle(headerRow: string[]): boolean {
  return headerRow.length > 1 && headerRow.every((text) => text === headerRow[0]);
}

/**
 * Names each column by the header cells above it, read from top to bottom:
 * "GDP" above "2023" gives "GDP 2023".
 *
 * A header cell that spans several rows appears once in each of them, and
 * is written once in the name.
 */
function columnNames(headerRows: string[][]): string[] {
  const columnCount = Math.max(...headerRows.map((row) => row.length));

  return Array.from({ length: columnCount }, (_, column) => {
    const parts = headerRows.map((row) => row[column] ?? "");
    return parts.filter((part, index) => part !== "" && part !== parts[index - 1]).join(" ");
  });
}
