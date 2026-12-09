import { describe, expect, it } from "@jest/globals";
import { drawGraph } from "../draw-graph";
import { toPng } from "./to-png";

/**
 * toPng turns an SVG picture into the bytes of a PNG image file.
 */

// Every PNG file starts with these eight bytes.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="100%" height="100%" fill="white"/></svg>`;

describe("Turning the picture into a PNG image", () => {
  it("produces the bytes of a PNG file", () => {
    const image = toPng(picture);

    expect(image.subarray(0, PNG_SIGNATURE.length)).toEqual(PNG_SIGNATURE);
  });

  // A PNG stores its width and height right after the signature and the
  // 8-byte header of its first chunk.
  it("keeps the size of the picture", () => {
    const image = toPng(picture);

    expect(image.readUInt32BE(16)).toBe(960);
    expect(image.readUInt32BE(20)).toBe(540);
  });

  // The two steps were written apart; this is the one place that checks
  // the picture drawn by one is a picture the other accepts.
  it("accepts the picture that drawGraph makes", () => {
    const graph = drawGraph({ header: 'Gain <b> & "loss"\u0001', values: [1.46, null, 2.09], unit: "m" });

    expect(toPng(graph).subarray(0, PNG_SIGNATURE.length)).toEqual(PNG_SIGNATURE);
  });
});
