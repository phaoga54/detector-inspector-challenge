import { chooseNumericColumn } from "../features/choose-column";
import { drawGraph } from "../features/draw-graph";
import { fetchPage } from "../features/fetch-page";
import { readTables } from "../features/read-tables";
import { saveImage, toPng } from "../features/save-image";
import { UserError } from "../shared/errors";

/** What was plotted and where it was saved, for the message to the user. */
export interface Plot {
  header: string;
  /** How many rows of the column held a value. */
  valueCount: number;
  rowCount: number;
  filePath: string;
}

/**
 * The whole program in one place: each line is one step, and each step is a
 * function with its own tests.
 *
 *     URL → HTML → tables → one numeric column → picture → PNG file
 *
 * The file is written last, after every step that can fail. A run that ends
 * in an error therefore never leaves an image behind.
 */
export async function plotFromUrl(input: string, folder: string, now: Date): Promise<Plot> {
  const html = await fetchPage(input);

  const tables = readTables(html);
  if (tables.length === 0) throw new UserError("No table was found on the page.");

  const column = chooseNumericColumn(tables);
  if (column === null) {
    // The page may well show a "Year" or "Rank" column. Saying that those
    // do not count keeps the user from taking the error for a mistake.
    throw new UserError(
      "No numeric column was found in the tables on the page. Columns of years or row numbers are not plotted.",
    );
  }

  const image = toPng(drawGraph(column));
  const filePath = await saveImage(folder, column.header, now, image);

  return {
    header: column.header,
    valueCount: column.values.filter((value) => value !== null).length,
    rowCount: column.values.length,
    filePath,
  };
}
