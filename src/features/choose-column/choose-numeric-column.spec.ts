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

    expect(chooseNumericColumn([highJump])).toEqual({
      header: "Mark",
      values: [1.46, 1.485, 1.524],
    });
  });
});
