import { describe, expect, it } from "@jest/globals";
import { parseNumber } from "./parse-number";

/**
 * parseNumber turns the text of one table cell into the number to plot,
 * or null when the cell holds no value.
 *
 * Each group below is one rule, with the cells that show it.
 */
describe("Reading a number from a table cell", () => {
  it.each([
    ["2.09", 2.09],
    ["42", 42],
    ["0", 0],
    ["-3.5", -3.5],
  ])("a plain number is read as it is: %j → %d", (cellText, expected) => {
    expect(parseNumber(cellText)).toBe(expected);
  });

  // An empty cell is not zero: plotted as 0 it would drag the line to the
  // bottom of the graph for a value the table never gave.
  it.each([[""], ["   "], ["Paris"], ["—"], ["n/a"]])(
    "a cell without a number holds no value: %j → null",
    (cellText) => {
      expect(parseNumber(cellText)).toBeNull();
    },
  );
});
