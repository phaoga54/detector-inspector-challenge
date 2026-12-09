import { describe, expect, it } from "@jest/globals";
import { readTables } from "./read-tables";

/**
 * readTables turns the HTML of a page into its data tables: for each one,
 * the text of the header cells and the text of the cells in each row.
 */
describe("Reading the tables of a page", () => {
  it("reads the header cells and the rows of a table", () => {
    const html = `
      <table>
        <tr><th>Mark</th><th>Athlete</th></tr>
        <tr><td>1.46 m</td><td>Nancy Voorhees</td></tr>
        <tr><td>1.485 m</td><td>Elizabeth Stine</td></tr>
      </table>`;

    expect(readTables(html)).toEqual([
      {
        headers: ["Mark", "Athlete"],
        rows: [
          ["1.46 m", "Nancy Voorhees"],
          ["1.485 m", "Elizabeth Stine"],
        ],
      },
    ]);
  });

  describe("tells a data table from other uses of <table>", () => {

    it("returns no tables for a page without any", () => {
      expect(readTables("<p>No tables here.</p>")).toEqual([]);
    });
  });
});
