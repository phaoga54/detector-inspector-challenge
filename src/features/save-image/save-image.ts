import { writeFile } from "node:fs/promises";
import { join } from "node:path";

// Characters that a file name cannot hold on Windows, macOS or Linux, plus
// the control characters.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose of this pattern
const NOT_FOR_FILE_NAMES = /[<>:"/\\|?*\u0000-\u001f]/g;

// Room for the header in the name. File systems stop at 255 bytes, and a
// letter outside ASCII takes up to four of them.
const MAX_HEADER_LENGTH = 60;

/**
 * Writes the image into the folder and returns the path of the file.
 *
 * The file is named after the column it shows and the moment it was made:
 * "Mark - 20261207-143005.png". If that name is taken, a number is added:
 * "Mark - 20261207-143005 (2).png". An image that is already there is never
 * replaced.
 */
export async function saveImage(
  folder: string,
  header: string,
  madeAt: Date,
  image: Buffer,
): Promise<string> {
  const name = `${safeForFileName(header)} - ${timestamp(madeAt)}`;

  for (let copy = 1; ; copy++) {
    const path = join(folder, copy === 1 ? `${name}.png` : `${name} (${copy}).png`);
    try {
      // "wx" makes the write fail when the file exists. Looking first and
      // writing after would leave a moment in which another run could take
      // the name.
      await writeFile(path, image, { flag: "wx" });
      return path;
    } catch (error) {
      if (!isNameTaken(error)) throw error;
    }
  }
}

// Recognised by its code, not with "instanceof Error": an error made inside
// Node's own code is not always an instance of the Error the calling code
// sees, for example under a test runner.
function isNameTaken(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "EEXIST";
}

/** The header comes from a web page, so it is made safe before use. */
function safeForFileName(header: string): string {
  const safe = header
    .replace(NOT_FOR_FILE_NAMES, "-")
    // Windows drops dots and spaces from the ends of a name, and a name
    // that starts with dots points at another folder.
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, MAX_HEADER_LENGTH)
    .trim();
  return safe === "" ? "column" : safe;
}

/** The local date and time as "YYYYMMDD-HHmmss", which sorts by age. */
function timestamp(date: Date): string {
  const twoDigits = (part: number) => String(part).padStart(2, "0");
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(twoDigits).join("");
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(twoDigits).join("");
  return `${day}-${time}`;
}
