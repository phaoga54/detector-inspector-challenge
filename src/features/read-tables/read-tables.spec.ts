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
    const dataTable = `<table><tr><th>Mark</th></tr><tr><td>1.46 m</td></tr></table>`;

    it("returns no tables for a page without any", () => {
      expect(readTables("<p>No tables here.</p>")).toEqual([]);
    });

    // Wikipedia builds its notice boxes ("This article needs citations")
    // from tables. On the challenge page the first two tables are such boxes.
    it("skips a table that has no row of header cells", () => {
      const noticeBox = `<table><tr><td>This article needs additional citations.</td></tr></table>`;

      expect(readTables(noticeBox + dataTable)).toEqual([
        { headers: ["Mark"], rows: [["1.46 m"]] },
      ]);
    });

    it("takes the first row made only of header cells as the header", () => {
      const html = `
        <table>
          <tr><td colspan="2">Outdoor records</td></tr>
          <tr><th>Mark</th><th>Athlete</th></tr>
          <tr><th scope="row">1.46 m</th><td>Nancy Voorhees</td></tr>
        </table>`;

      expect(readTables(html)).toEqual([
        { headers: ["Mark", "Athlete"], rows: [["1.46 m", "Nancy Voorhees"]] },
      ]);
    });

    it("keeps the rows of a table apart from the rows of a table inside it", () => {
      const html = `
        <table>
          <tr><th>Layout</th></tr>
          <tr><td>${dataTable}</td></tr>
        </table>`;
      const [outer, inner] = readTables(html);

      expect(outer?.headers).toEqual(["Layout"]);
      expect(outer?.rows).toHaveLength(1);
      expect(inner).toEqual({ headers: ["Mark"], rows: [["1.46 m"]] });
    });

    // The challenge page has an empty <tr> after its header row. Read as a
    // row, it would put a gap at the start of the graph.
    it("skips a row that has no cells", () => {
      const html = `
        <table>
          <tr><th>Mark</th></tr>
          <tr></tr>
          <tr><td>1.46 m</td></tr>
        </table>`;

      expect(readTables(html)[0]?.rows).toEqual([["1.46 m"]]);
    });
  });
});
