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

  describe("reads a cell as the reader of the page sees it", () => {
    const onlyCell = (cellHtml: string) =>
      readTables(`<table><tr><th>Mark</th></tr><tr><td>${cellHtml}</td></tr></table>`)[0]
        ?.rows[0]?.[0];

    // Wikipedia puts the style sheet of its fraction template inside the
    // first cell that uses it. On the challenge page that is the first Mark.
    it("leaves out a style sheet or a script placed inside the cell", () => {
      expect(onlyCell("<style>.frac{white-space:nowrap}</style>1.46 m")).toBe("1.46 m");
      expect(onlyCell("<script>track(7)</script>1.46 m")).toBe("1.46 m");
    });

    // A header such as "Mark[a]" would otherwise put the marker in the title
    // of the graph and in the name of the image file.
    it("leaves a footnote marker out of a header", () => {
      const html = `<table><tr><th>Mark<sup class="reference">[a]</sup></th></tr><tr><td>1</td></tr></table>`;

      expect(readTables(html)[0]?.headers).toEqual(["Mark"]);
    });

    // A hidden sort key such as "07000" makes the column sort correctly. It
    // is not shown, and read as text it would turn "7 m" into "070007 m".
    it("leaves out text that is hidden on the page", () => {
      expect(onlyCell('<span style="display:none">07000</span>7 m')).toBe("7 m");
      expect(onlyCell('<span style="display: none;">07000</span>7 m')).toBe("7 m");
      expect(onlyCell("<span hidden>0042</span>42")).toBe("42");
    });

    it("joins the lines of a cell with single spaces", () => {
      expect(onlyCell("1.46 m<br>(4 ft 9 in)\n")).toBe("1.46 m (4 ft 9 in)");
      expect(onlyCell("1.46&nbsp;m")).toBe("1.46 m");
    });

    // A list or several paragraphs in one cell are shown on separate lines.
    // Glued together, "1" and "2" would be read as the number 12.
    it("keeps the blocks of a cell apart", () => {
      expect(onlyCell("<ul><li>1</li><li>2</li></ul>")).toBe("1 2");
      expect(onlyCell("<div>3</div><div>4</div>")).toBe("3 4");
      expect(onlyCell("<p>5</p><p>6</p>")).toBe("5 6");
    });

    // Control characters show nothing on the page, but they are not allowed
    // in a picture or in the name of a file.
    it("leaves out control characters", () => {
      expect(onlyCell("Ma&#1;rk&#27;")).toBe("Mark");
    });
  });

  // A cell may cover several rows or columns. Unless it is repeated in each
  // place it covers, the cells after it land under the wrong header.
  describe("keeps every cell under its own header", () => {
    it("repeats a cell that spans several rows in each of those rows", () => {
      const html = `
        <table>
          <tr><th>Venue</th><th>Mark</th></tr>
          <tr><td rowspan="2">London</td><td>1.46 m</td></tr>
          <tr><td>1.485 m</td></tr>
          <tr><td>Paris</td><td>1.524 m</td></tr>
        </table>`;

      expect(readTables(html)[0]?.rows).toEqual([
        ["London", "1.46 m"],
        ["London", "1.485 m"],
        ["Paris", "1.524 m"],
      ]);
    });

    it("repeats a cell that spans several columns in each of those columns", () => {
      const html = `
        <table>
          <tr><th>Athlete</th><th>Indoor</th><th>Outdoor</th></tr>
          <tr><td>Nancy Voorhees</td><td colspan="2">1.46 m</td></tr>
        </table>`;

      expect(readTables(html)[0]?.rows).toEqual([["Nancy Voorhees", "1.46 m", "1.46 m"]]);
    });

    // A page can ask for a cell a million columns wide. Taken at its word,
    // one such cell would fill the memory of the machine.
    it("limits how far a single cell can span", () => {
      const html = `
        <table>
          <tr><th>Mark</th></tr>
          <tr><td colspan="1000000" rowspan="1000000">1.46 m</td></tr>
        </table>`;

      expect(readTables(html)[0]?.rows[0]?.length).toBeLessThanOrEqual(1000);
    });
  });

  // Many tables put a group name above the names of its columns, as in
  // "GDP" above "2023" and "2024". The second row is part of the header: read
  // as data, "2023" would become the first point of the graph.
  describe("reads a header that takes more than one row", () => {
    it("names each column by the header cells above it, top to bottom", () => {
      const html = `
        <table>
          <tr><th rowspan="2">Country</th><th colspan="2">GDP</th></tr>
          <tr><th>2023</th><th>2024</th></tr>
          <tr><td>France</td><td>10</td><td>20</td></tr>
        </table>`;

      expect(readTables(html)).toEqual([
        { headers: ["Country", "GDP 2023", "GDP 2024"], rows: [["France", "10", "20"]] },
      ]);
    });

    // Wikipedia writes the title of some tables as a header cell across
    // the whole width. It names the table, not any one column.
    it("leaves a title that spans the whole table out of the column names", () => {
      const html = `
        <table>
          <tr><th colspan="3">Climate data for Kew Gardens</th></tr>
          <tr><th>Month</th><th>Jan</th><th>Feb</th></tr>
          <tr><th>Record high °C</th><td>17.2</td><td>21.2</td></tr>
        </table>`;

      expect(readTables(html)).toEqual([
        { headers: ["Month", "Jan", "Feb"], rows: [["Record high °C", "17.2", "21.2"]] },
      ]);
    });

    // A navigation box is a table whose only header is its title. Its cells
    // are lists of links, not data.
    it("skips a table whose only header is such a title", () => {
      const html = `
        <table>
          <tr><th colspan="2">List of chemical elements</th></tr>
          <tr><td>1</td><td>Hydrogen</td></tr>
        </table>`;

      expect(readTables(html)).toEqual([]);
    });
  });
});
