import * as cheerio from "cheerio";
import { describe, expect, it } from "@jest/globals";
import { drawGraph } from "./draw-graph";

/**
 * drawGraph turns a column into a line graph, as SVG. The picture is text,
 * so these tests read it back and check where things were drawn.
 */

// Reads the drawing back as a document that can be searched.
const drawingOf = (header: string, values: (number | null)[]) =>
  cheerio.load(drawGraph({ header, values }), { xml: true });

describe("Drawing the graph of a column", () => {
  it("shows the header of the column as the title", () => {
    const $ = drawingOf("Mark", [1.46, 1.485]);

    expect($("text.title").text()).toBe("Mark");
  });

  // A header is text from a web page. Written into the picture unchanged,
  // "<" or "&" would break the picture or change what it draws.
  it("shows a header with special characters as plain text", () => {
    const $ = drawingOf('Gain <b> & "loss"', [1, 2]);

    expect($("text.title").text()).toBe('Gain <b> & "loss"');
    expect($("b")).toHaveLength(0);
  });
});
