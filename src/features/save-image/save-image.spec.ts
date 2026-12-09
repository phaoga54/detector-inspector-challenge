import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { saveImage } from "./save-image";

/**
 * saveImage writes the image into a folder, under a name made from the
 * column it shows and the moment it was made.
 */
describe("Saving the image", () => {
  let folder: string;

  // Months count from 0 in JavaScript: 11 is December.
  const made = new Date(2026, 11, 7, 14, 30, 5);
  const image = Buffer.from("the bytes of an image");

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "save-image-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("writes the image into the folder and returns where it is", async () => {
    const path = await saveImage(folder, "Mark", made, image);

    expect(dirname(path)).toBe(folder);
    expect(await readFile(path)).toEqual(image);
    expect(await readdir(folder)).toHaveLength(1);
  });

  it("names the file after the column and the local date and time", async () => {
    const path = await saveImage(folder, "Mark", made, image);

    expect(basename(path)).toBe("Mark - 20261207-143005.png");
  });

  it("writes each part of the date and time with two digits", async () => {
    const path = await saveImage(folder, "Mark", new Date(2026, 0, 2, 3, 4, 5), image);

    expect(basename(path)).toBe("Mark - 20260102-030405.png");
  });
});
