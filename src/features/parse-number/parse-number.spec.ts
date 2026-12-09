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
});
