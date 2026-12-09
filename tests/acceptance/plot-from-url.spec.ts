import { mkdtemp, readdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { startFixtureServer, type FixtureServer } from "../support/fixture-server";
import { runProgram } from "../support/run-program";

/**
 * Acceptance tests: one per scenario in docs/bdd-scenarios.md, with the same
 * name. They run the program with "npm start", as a user would.
 */

// Every PNG file starts with these eight bytes.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// A PNG stores its width and height as two 4-byte numbers right after the
// signature and the 8-byte header of its first chunk.
const pngSize = (image: Buffer) => ({
  width: image.readUInt32BE(16),
  height: image.readUInt32BE(20),
});

let pages: FixtureServer;

// The program saves its image in the folder the user runs it from, so each
// test runs it from a new empty folder and looks at what appears there.
let currentFolder: string;

beforeAll(async () => {
  pages = await startFixtureServer();
});

afterAll(async () => {
  await pages.close();
});

beforeEach(async () => {
  // realpath: on macOS the temp folder is reached through a symlink, and the
  // program reports the real path.
  currentFolder = await realpath(await mkdtemp(join(tmpdir(), "table-plotter-")));
});

afterEach(async () => {
  await rm(currentFolder, { recursive: true, force: true });
});

const savedFiles = () => readdir(currentFolder);

describe("Feature: plot a numeric column from a table on a web page", () => {
  describe("There is something to plot", () => {
    it("Scenario: A graph is saved as an image file", async () => {
      // Given a page with a table whose numeric column is headed "Mark"
      const url = pages.urlFor("high-jump.html");

      // When I run the program with the page's URL
      const run = await runProgram(currentFolder, url);

      // Then one PNG image is saved in the current folder
      expect(run).toMatchObject({ exitCode: 0, stderr: "" });
      const files = await savedFiles();
      expect(files).toHaveLength(1);
      const fileName = files[0]!;
      const image = await readFile(join(currentFolder, fileName));
      expect(image.subarray(0, PNG_SIGNATURE.length)).toEqual(PNG_SIGNATURE);
      expect(pngSize(image).width).toBeGreaterThan(0);
      expect(pngSize(image).height).toBeGreaterThan(0);

      // And the image is named after the column and the time it was made,
      //   like "Mark - 20261207-143005.png"
      expect(fileName).toMatch(/^Mark - \d{8}-\d{6}\.png$/);

      // And I am told that the "Mark" column was plotted
      expect(run.stdout).toContain('"Mark"');

      // And I am told where the image was saved
      expect(run.stdout).toContain(join(currentFolder, fileName));
    });
  });

  describe("There is nothing to plot", () => {
    it("Scenario: The page has no table", async () => {
      // Given a page with no table
      const url = pages.urlFor("no-table.html");

      // When I run the program with the page's URL
      const run = await runProgram(currentFolder, url);

      // Then I see an error saying no table was found
      expect(run.stderr).toMatch(/no table/i);
      expect(run.exitCode).not.toBe(0);

      // And no image file is saved
      expect(await savedFiles()).toEqual([]);
    });

    it("Scenario: The table has no numeric column", async () => {
      // Given a page whose only table contains only text
      const url = pages.urlFor("text-only-table.html");

      // When I run the program with the page's URL
      const run = await runProgram(currentFolder, url);

      // Then I see an error saying no numeric column was found
      expect(run.stderr).toMatch(/no numeric column/i);
      expect(run.exitCode).not.toBe(0);

      // And I am told that columns of years or row numbers are not plotted.
      // A user who can see a "Year" column on the page would otherwise take
      // the error for a mistake.
      expect(run.stderr).toMatch(/years or row numbers are not plotted/i);

      // And no image file is saved
      expect(await savedFiles()).toEqual([]);
    });

    it("Scenario: The input is not a URL", async () => {
      // Given the text "not a url"
      const text = "not a url";

      // When I run the program with that text
      const run = await runProgram(currentFolder, text);

      // Then I see an error saying it is not a valid URL
      expect(run.stderr).toMatch(/not a valid url/i);
      expect(run.exitCode).not.toBe(0);

      // And no image file is saved
      expect(await savedFiles()).toEqual([]);
    });

    it("Scenario: The page does not exist", async () => {
      // Given a URL that answers with "404 Not Found"
      const url = pages.urlFor("missing.html");

      // When I run the program with that URL
      const run = await runProgram(currentFolder, url);

      // Then I see an error that includes the status code 404
      expect(run.stderr).toMatch(/404/);
      expect(run.exitCode).not.toBe(0);

      // And no image file is saved
      expect(await savedFiles()).toEqual([]);
    });

    it("Scenario: No URL is given", async () => {
      // Given nothing to pass to the program
      // When I run the program without a URL
      const run = await runProgram(currentFolder);

      // Then I am shown how to run it
      expect(run.stderr).toMatch(/usage: npm start -- <url>/i);
      expect(run.exitCode).not.toBe(0);

      // And no image file is saved
      expect(await savedFiles()).toEqual([]);
    });
  });
});
