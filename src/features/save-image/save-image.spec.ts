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

  // A header comes from a web page and may hold anything. "/" would be read
  // as a folder, and Windows refuses the other characters.
  describe("makes the header safe to use as a file name", () => {
    const nameFor = async (header: string) => basename(await saveImage(folder, header, made, image));

    it.each([
      ["Speed km/h", "Speed km-h"],
      ['Gain <b>: "x"?', "Gain -b-- -x--"],
      ["up\\down|a*b", "up-down-a-b"],
      ["../../outside", "-..-outside"],
    ])("replaces characters a file name cannot hold: %j → %j", async (header, safeHeader) => {
      expect(await nameFor(header)).toBe(`${safeHeader} - 20261207-143005.png`);
      expect(await readdir(folder)).toHaveLength(1);
    });

    it.each([[""], ["   "], ["..."], ["."]])(
      'names a column with the unusable header %j "column"',
      async (header) => {
        expect(await nameFor(header)).toBe("column - 20261207-143005.png");
      },
    );

    // File systems refuse names beyond 255 bytes.
    it("shortens a very long header", async () => {
      const name = await nameFor("x".repeat(500));

      expect(name.length).toBeLessThanOrEqual(120);
      expect(name).toMatch(/ - 20261207-143005\.png$/);
    });

    it("keeps brackets, spaces and letters of any alphabet", async () => {
      expect(await nameFor("Length (km) Höhe 高さ")).toBe(
        "Length (km) Höhe 高さ - 20261207-143005.png",
      );
    });
  });

  // The time in the name is exact to the second. Two runs within the same
  // second would pick the same name, and the second would silently replace
  // the image of the first.
  describe("never replaces an image that is already there", () => {
    it("adds a number to the name when it is taken", async () => {
      const first = await saveImage(folder, "Mark", made, Buffer.from("first"));
      const second = await saveImage(folder, "Mark", made, Buffer.from("second"));
      const third = await saveImage(folder, "Mark", made, Buffer.from("third"));

      expect([first, second, third].map((path) => basename(path))).toEqual([
        "Mark - 20261207-143005.png",
        "Mark - 20261207-143005 (2).png",
        "Mark - 20261207-143005 (3).png",
      ]);
      expect((await readFile(first)).toString()).toBe("first");
      expect((await readFile(second)).toString()).toBe("second");
      expect((await readFile(third)).toString()).toBe("third");
    });

    it("gives each of several saves at the same moment a file of its own", async () => {
      const paths = await Promise.all(
        ["a", "b", "c", "d", "e"].map((content) => saveImage(folder, "Mark", made, Buffer.from(content))),
      );

      expect(new Set(paths).size).toBe(5);
      expect(await readdir(folder)).toHaveLength(5);
    });
  });
});
