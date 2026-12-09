import { writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Writes the image into the folder and returns the path of the file.
 *
 * The file is named after the column it shows and the moment it was made:
 * "Mark - 20261207-143005.png".
 */
export async function saveImage(
  folder: string,
  header: string,
  madeAt: Date,
  image: Buffer,
): Promise<string> {
  const path = join(folder, `${header} - ${timestamp(madeAt)}.png`);
  await writeFile(path, image);
  return path;
}

/** The local date and time as "YYYYMMDD-HHmmss", which sorts by age. */
function timestamp(date: Date): string {
  const twoDigits = (part: number) => String(part).padStart(2, "0");
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(twoDigits).join("");
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(twoDigits).join("");
  return `${day}-${time}`;
}
