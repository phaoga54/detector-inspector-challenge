import { describe, expect, it } from "@jest/globals";
import { chooseNumericColumn } from "./choose-numeric-column";
import type { Table } from "../../shared/table";

/**
 * chooseNumericColumn looks at the tables of a page and returns the one
 * column to plot: its header and its values in row order.
 */

// Builds a table from its header row and its body rows, so each test shows
// the table the way it looks on the page.
const table = (headers: string[], ...rows: string[][]): Table => ({ headers, rows });

describe("Choosing the numeric column to plot", () => {
  it("returns the header and the values of the column that holds numbers", () => {
    const highJump = table(
      ["Athlete", "Mark", "Venue"],
      ["Nancy Voorhees", "1.46 m", "Simsbury"],
      ["Elizabeth Stine", "1.485 m", "Leonia"],
      ["Phyllis Green", "1.524 m", "London"],
    );

    expect(chooseNumericColumn([highJump])).toMatchObject({
      header: "Mark",
      values: [1.46, 1.485, 1.524],
    });
  });

  // The graph breaks its line at a gap. If the gap were dropped, the points
  // after it would shift left and no longer line up with their rows.
  it("keeps an empty cell in its place as a gap", () => {
    const withGap = table(["Mark"], ["1.46 m"], ["1.485 m"], [""], ["1.60 m"]);

    expect(chooseNumericColumn([withGap])?.values).toEqual([1.46, 1.485, null, 1.6]);
  });

  // Wikipedia leaves cells out at the end of a row.
  it("treats a cell missing from a short row as a gap", () => {
    const shortRow = table(["Athlete", "Mark"], ["Nancy Voorhees", "1.46 m"], ["Elizabeth Stine"]);

    expect(chooseNumericColumn([shortRow])?.values).toEqual([1.46, null]);
  });

  // The column with the most numbers gives the fullest graph.
  it("chooses the column with the most numbers when several hold numbers", () => {
    const twoNumericColumns = table(
      ["Wind", "Time"],
      ["", "10.6"],
      ["0.4", "10.4"],
      ["", "10.3"],
    );

    expect(chooseNumericColumn([twoNumericColumns])?.header).toBe("Time");
  });

  it("chooses the leftmost column when several hold the same count of numbers", () => {
    const equalColumns = table(["Height", "Floors"], ["828 m", "163"], ["679 m", "118"]);

    expect(chooseNumericColumn([equalColumns])?.header).toBe("Height");
  });

  it("returns null when no column holds numbers", () => {
    const textAndDates = table(
      ["Country", "Capital", "Founded"],
      ["France", "Paris", "20 May 1922"],
      ["Japan", "Tokyo", "3 June 1925"],
    );

    expect(chooseNumericColumn([textAndDates])).toBeNull();
  });

  describe("when the page has several tables", () => {
    const summary = table(["Record"], ["2.09 m"]);
    const progression = table(["Mark"], ["1.46 m"], ["1.485 m"], ["1.524 m"]);
    const countries = table(["Country"], ["France"], ["Japan"]);

    it("chooses the column with the most numbers across all of them", () => {
      expect(chooseNumericColumn([summary, progression])?.header).toBe("Mark");
    });

    it("skips a table without numbers", () => {
      expect(chooseNumericColumn([countries, progression])?.header).toBe("Mark");
    });

    it("chooses from the earlier table when two columns hold the same count", () => {
      const men = table(["Men"], ["9.58"], ["9.69"]);
      const women = table(["Women"], ["10.49"], ["10.61"]);

      expect(chooseNumericColumn([men, women])?.header).toBe("Men");
    });
  });

  it.each([
    ["a page without tables", []],
    ["a table without rows", [table(["Mark", "Athlete"])]],
  ])("returns null for %s", (_name, tables) => {
    expect(chooseNumericColumn(tables)).toBeNull();
  });

  // Real columns are not clean: a value may be missing, or written in words.
  // The column is numeric when more than half of its filled cells are numbers.
  it("still chooses a column in which a few cells are not numbers", () => {
    const withUnknown = table(["Time"], ["10.6"], ["unknown"], ["10.4"], ["10.3"]);

    expect(chooseNumericColumn([withUnknown])).toMatchObject({
      header: "Time",
      values: [10.6, null, 10.4, 10.3],
    });
  });

  it("does not choose a text column in which a few cells happen to be numbers", () => {
    const bookTitles = table(["Title"], ["1984"], ["Dune"], ["Emma"], ["Ulysses"]);

    expect(chooseNumericColumn([bookTitles])).toBeNull();
  });

  it("does not choose a column in which exactly half of the cells are numbers", () => {
    const halfAndHalf = table(["Notes"], ["12"], ["none"]);

    expect(chooseNumericColumn([halfAndHalf])).toBeNull();
  });

  // "Rank" and "No." are full of numbers and usually stand first, so they
  // would win every time. But they only count the rows: plotted, they give
  // the same straight line for every table.
  describe("does not choose a column that only counts the rows", () => {
    it("skips a rank that goes 1, 2, 3", () => {
      const ranked = table(
        ["Rank", "Length"],
        ["1", "6,650 km"],
        ["2", "6,400 km"],
        ["3", "6,300 km"],
      );

      expect(chooseNumericColumn([ranked])?.header).toBe("Length");
    });

    it("skips a rank in which rows share a place", () => {
      const tied = table(
        ["Rank", "Average"],
        ["1", ".366"],
        ["2", ".358"],
        ["2", ".358"],
        ["4", ".356"],
      );

      expect(chooseNumericColumn([tied])?.header).toBe("Average");
    });

    it("returns null when a counter is the only column with numbers", () => {
      const onlyCounter = table(["No.", "Name"], ["1", "Hydrogen"], ["2", "Helium"]);

      expect(chooseNumericColumn([onlyCounter])).toBeNull();
    });
  });

  // Whole numbers that start at 1 are not always a counter.
  it.each([
    ["whole numbers that grow faster than the rows", ["1", "5", "12"]],
    ["whole numbers that go down", ["3", "2", "1"]],
    ["numbers that are not whole", ["1", "1.5", "2"]],
    ["a single 1", ["1"]],
  ])("still chooses %s", (_name, cells) => {
    const measurements = table(["Goals"], ...cells.map((cell) => [cell]));

    expect(chooseNumericColumn([measurements])?.header).toBe("Goals");
  });

  // German, Dutch or Spanish pages group thousands with a point: "562.764"
  // is more than half a million. One cell cannot show which way it is
  // written, but a column can: "3.782.202" is not a number in the English
  // way. Once a column shows it, every reading of its other cells is wrong.
  describe("does not choose a column written the European way", () => {
    it("skips a column in which a cell has several groups joined by points", () => {
      const germanCities = table(
        ["Stadt", "Einwohnerzahl"],
        ["Berlin", "3.782.202"],
        ["Bielefeld", "338.332"],
        ["Bonn", "335.789"],
        ["Münster", "322.904"],
      );

      expect(chooseNumericColumn([germanCities])).toBeNull();
    });

    it("skips a column in which a cell has a decimal comma after a point", () => {
      const prices = table(["Preis"], ["1.234,50"], ["999.5"], ["875.25"], ["120.75"]);

      expect(chooseNumericColumn([prices])).toBeNull();
    });
  });

  it("still chooses a column of decimals with three digits after the point", () => {
    const marks = table(["Mark"], ["1.485"], ["1.524"], ["1.552"]);

    expect(chooseNumericColumn([marks])?.header).toBe("Mark");
  });

  // "1.2.3" is a version or a section number, with groups of one digit.
  it("still chooses a column next to one that holds section numbers", () => {
    const sections = table(["Section", "Pages"], ["1.2.3", "14"], ["1.2.4", "9"]);

    expect(chooseNumericColumn([sections])?.header).toBe("Pages");
  });

  // A column of years is full of numbers, so it wins on any page that lists
  // things by year. But it says when, not how much: plotted against the row
  // number it is a line going up, whatever the table is about.
  describe("does not choose a column of years", () => {
    it("skips the years and chooses the measurement beside them", () => {
      const films = table(
        ["Year", "Gross"],
        ["1915", "$20,000,000"],
        ["1916", ""],
        ["1917", "$8,000,000"],
        ["1918", "$7,000,000"],
      );

      expect(chooseNumericColumn([films])?.header).toBe("Gross");
    });

    it("skips years that carry a footnote marker", () => {
      const laureates = table(["Year", "Laureate"], ["1901[a]", "Röntgen"], ["1902", "Lorentz"]);

      expect(chooseNumericColumn([laureates])).toBeNull();
    });

    // Four-digit numbers are not always years.
    it.each([
      ["heights written with a unit", ["1,915 m", "1,820 m", "1,640 m"]],
      ["heights written with a bare unit", ["1915 m", "1820 m", "1640 m"]],
      ["amounts beyond the range of years", ["1915", "2500", "3100"]],
      ["amounts with decimals", ["1915.5", "1820.25", "1640.0"]],
      ["a single four-digit number", ["1915"]],
    ])("still chooses %s", (_name, cells) => {
      const measurements = table(["Amount"], ...cells.map((cell) => [cell]));

      expect(chooseNumericColumn([measurements])?.header).toBe("Amount");
    });
  });

  // The graph says what its values are measured in, so the column carries
  // the unit its cells share.
  describe("names the unit of the column", () => {
    const unitOfColumn = (...cells: string[]) =>
      chooseNumericColumn([table(["Value"], ...cells.map((cell) => [cell]))])?.unit;

    it("takes the unit that its values share", () => {
      expect(unitOfColumn("1.46 m", "1.485 m", "1.524 m")).toBe("m");
      expect(unitOfColumn("2:01:39", "2:02:57")).toBe("seconds");
      expect(unitOfColumn("$1,200", "$900 million")).toBe("$");
    });

    it("takes the unit of most values when a few differ", () => {
      expect(unitOfColumn("1.46 m", "1.485 m", "5 ft", "", "1.60 m")).toBe("m");
    });

    it("names no unit when the values are bare numbers", () => {
      expect(unitOfColumn("2.09", "2.10")).toBeNull();
    });

    // "5 ft" and "1.5 m" on one axis would be wrong either way; saying
    // nothing is at least not a false claim.
    it("names no unit when no unit is shared by most values", () => {
      expect(unitOfColumn("1.46 m", "5 ft", "2 yd", "3")).toBeNull();
      expect(unitOfColumn("1.46 m", "5 ft")).toBeNull();
    });
  });
});
