import * as cheerio from "cheerio";
import { describe, expect, it } from "@jest/globals";
import { drawGraph } from "./draw-graph";

/**
 * drawGraph turns a column into a line graph, as SVG. The picture is text,
 * so these tests read it back and check where things were drawn.
 */

// Reads the drawing back as a document that can be searched.
const drawingOf = (header: string, values: (number | null)[], unit: string | null = null) =>
  cheerio.load(drawGraph({ header, values, unit }), { xml: true });

// Where the points were drawn, in the order they appear in the picture.
// In SVG, y grows downwards: a smaller y is higher up.
const pointsOf = ($: cheerio.CheerioAPI) =>
  $("circle.point")
    .toArray()
    .map((point) => ({ x: Number($(point).attr("cx")), y: Number($(point).attr("cy")) }));

// The points each line passes through, one list per line.
const linesOf = ($: cheerio.CheerioAPI) =>
  $("polyline.line")
    .toArray()
    .map((line) =>
      ($(line).attr("points") ?? "").split(" ").map((pair) => {
        const [x, y] = pair.split(",").map(Number);
        return { x, y };
      }),
    );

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

  describe("places one point for each value", () => {
    const points = pointsOf(drawingOf("Mark", [1.5, 2.1, 1.2]));
    const [first, second, third] = points;

    it("draws as many points as there are values", () => {
      expect(points).toHaveLength(3);
    });

    it("puts the rows from left to right, evenly spaced", () => {
      expect(second!.x).toBeGreaterThan(first!.x);
      expect(third!.x - second!.x).toBeCloseTo(second!.x - first!.x);
    });

    it("puts a larger value higher up", () => {
      expect(second!.y).toBeLessThan(first!.y);
      expect(third!.y).toBeGreaterThan(first!.y);
    });

    it("keeps the distance between heights in proportion to the values", () => {
      // 2.1 is 0.9 above 1.2, and 1.5 is 0.3 above it: three times as far.
      expect(third!.y - second!.y).toBeCloseTo(3 * (third!.y - first!.y));
    });

    it("keeps every point inside the picture", () => {
      expect(points).not.toHaveLength(0);
      for (const { x, y } of points) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(960);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(540);
      }
    });

    it("joins the points with one line", () => {
      expect(linesOf(drawingOf("Mark", [1.5, 2.1, 1.2]))).toEqual([points]);
    });
  });

  // A row without a value keeps its place. Drawing straight across it would
  // claim a value the table does not give.
  describe("breaks the line at a row without a value", () => {
    const $ = drawingOf("Mark", [1.46, 1.485, null, 1.6, 1.62]);
    const points = pointsOf($);
    const lines = linesOf($);

    it("draws no point for that row", () => {
      expect(points).toHaveLength(4);
    });

    it("leaves the place of that row empty", () => {
      const columnWidth = points[1]!.x - points[0]!.x;

      expect(points[2]!.x - points[1]!.x).toBeCloseTo(2 * columnWidth);
    });

    it("draws a separate line on each side of it", () => {
      expect(lines).toEqual([points.slice(0, 2), points.slice(2)]);
    });

    it("draws a value that stands alone as a point without a line", () => {
      const alone = drawingOf("Mark", [1.46, null, 1.6, null, 1.62]);

      expect(pointsOf(alone)).toHaveLength(3);
      expect(linesOf(alone)).toEqual([]);
    });
  });

  describe("draws a column that leaves nothing to compare", () => {
    it("puts a single value in the middle of the picture", () => {
      const $ = drawingOf("Mark", [2.09]);

      expect(pointsOf($)).toEqual([{ x: 510, y: 270 }]);
      expect(linesOf($)).toEqual([]);
    });

    it("draws values that are all the same as a level line at mid height", () => {
      const points = pointsOf(drawingOf("Mark", [5, 5, 5]));

      expect(points.map((point) => point.y)).toEqual([270, 270, 270]);
    });
  });

  // A long table must not be too much for the program. 200,000 rows is far
  // more than any page, and enough to show a limit if there is one.
  it("draws a column of 200,000 values", () => {
    const values = Array.from({ length: 200_000 }, (_, row) => row % 100);

    expect(pointsOf(drawingOf("Count", values))).toHaveLength(200_000);
  });

  // Without a scale the picture shows a shape but no values.
  describe("labels the value axis so the values can be read off", () => {
    const textsOf = ($: cheerio.CheerioAPI, selector: string) =>
      $(selector)
        .toArray()
        .map((label) => $(label).text());

    // Levels at the exact lowest and highest value read "1.46, 1.618, 1.775".
    // Round levels can be read at a glance, and a point between two of them
    // can be judged by eye.
    it("labels round levels, from just above the highest value to just below the lowest", () => {
      const labels = textsOf(drawingOf("Mark", [1.46, 1.8, 2.09]), "text.value-label");

      expect(labels).toEqual(["2.2", "2", "1.8", "1.6", "1.4"]);
    });

    it("draws each level at the height of the value it names", () => {
      const $ = drawingOf("Mark", [1.4, 2.2]);
      const [lowest, highest] = pointsOf($);
      const levelHeights = $("line.grid")
        .toArray()
        .map((line) => Number($(line).attr("y1")));

      expect(levelHeights.at(0)).toBe(highest!.y);
      expect(levelHeights.at(-1)).toBe(lowest!.y);
    });

    it("writes large levels with thousands separators", () => {
      const labels = textsOf(drawingOf("Population", [1_000_000, 8_232_000_000]), "text.value-label");

      expect(labels).toEqual([
        "10,000,000,000",
        "7,500,000,000",
        "5,000,000,000",
        "2,500,000,000",
        "0",
      ]);
    });

    // Arithmetic on decimals leaves tails: three steps of 0.2 come out as
    // 0.6000000000000001. Written in full it would run off the picture.
    it("writes a level without a tail of digits", () => {
      const labels = textsOf(drawingOf("Mark", [0.3, 1.1]), "text.value-label");

      expect(labels).toEqual(["1.2", "1", "0.8", "0.6", "0.4", "0.2"]);
    });

    // Labels that all read the same tell the reader nothing. Each range
    // needs as many digits as it takes to tell its levels apart.
    it.each([
      ["large values that differ by one", [1_000_001, 1_000_005]],
      ["values that differ by two", [123_456, 123_458]],
      ["very small values", [0.00001, 0.00002]],
      ["values that differ in the sixth decimal", [2.000001, 2.000002]],
    ])("gives every level its own label for %s", (_name, values) => {
      const labels = textsOf(drawingOf("Value", values), "text.value-label");

      expect(new Set(labels).size).toBe(labels.length);
      expect(labels.length).toBeGreaterThanOrEqual(4);
    });

    it("uses the values themselves as the outer levels when they are round", () => {
      const labels = textsOf(drawingOf("Mark", [1.4, 2.2]), "text.value-label");

      expect(labels).toEqual(["2.2", "2", "1.8", "1.6", "1.4"]);
    });

    it.each([
      ["a narrow range", [1.46, 2.09]],
      ["a wide range", [3, 9_870]],
      ["negative values", [-42.5, -3.1]],
      ["values on both sides of zero", [-7, 12]],
    ])("keeps the number of levels between four and seven for %s", (_name, values) => {
      const labels = textsOf(drawingOf("Value", values), "text.value-label");

      expect(labels.length).toBeGreaterThanOrEqual(4);
      expect(labels.length).toBeLessThanOrEqual(7);
    });

    // The labels end at the left edge of the plot and grow leftwards. A long
    // one such as "10,000,000,000" must not run off the picture, so the plot
    // has to make room for it. Eight units is a generous width for one
    // character at this size.
    it.each([
      ["billions", [1_000_000, 8_232_000_000]],
      ["many decimals", [0.000001234, 0.000001239]],
      ["large negative values", [-98_765_432_100, -1_000]],
    ])("keeps the whole of every label inside the picture for %s", (_name, values) => {
      const $ = drawingOf("Value", values);
      const labels = $("text.value-label").toArray();

      for (const label of labels) {
        const rightEnd = Number($(label).attr("x"));
        expect($(label).attr("text-anchor")).toBe("end");
        expect(rightEnd - $(label).text().length * 8).toBeGreaterThanOrEqual(0);
      }
      // And the points start to the right of the labels.
      expect(pointsOf($)[0]!.x).toBeGreaterThan(Number($(labels[0]).attr("x")));
    });
  });

  describe("labels the row axis so a point can be traced back to its row", () => {
    const rowLabelsOf = (rowCount: number) => {
      const $ = drawingOf("Mark", Array(rowCount).fill(1.5));
      return $("text.row-label")
        .toArray()
        .map((label) => ({ text: $(label).text(), x: Number($(label).attr("x")) }));
    };

    it("numbers the rows from 1, each label under its own point", () => {
      const $ = drawingOf("Mark", [1.46, 1.485, 1.524]);
      const labels = $("text.row-label")
        .toArray()
        .map((label) => ({ text: $(label).text(), x: Number($(label).attr("x")) }));

      expect(labels.map((label) => label.text)).toEqual(["1", "2", "3"]);
      expect(labels.map((label) => label.x)).toEqual(pointsOf($).map((point) => point.x));
    });

    it("says what the axis counts", () => {
      expect(drawingOf("Mark", [1, 2])("text.row-axis-title").text()).toBe("Row in the table");
    });

    // A label under every one of 241 rows would be an unreadable smear.
    it.each([[11], [20], [30], [40], [57], [100], [241], [5000]])(
      "labels at most 10 of %d rows, the first and the last among them",
      (rowCount) => {
        const labels = rowLabelsOf(rowCount).map((label) => label.text);

        expect(labels.length).toBeLessThanOrEqual(10);
        expect(labels.at(0)).toBe("1");
        expect(labels.at(-1)).toBe(String(rowCount));
      },
    );

    // The last row always gets a label. The regular label before it must
    // not be so close that the two numbers run into each other.
    it.each([[23], [30], [58], [110]])(
      "keeps the labels of %d rows apart",
      (rowCount) => {
        const places = rowLabelsOf(rowCount).map((label) => label.x);
        const gaps = places.slice(1).map((x, index) => x - places[index]!);

        expect(Math.min(...gaps)).toBeGreaterThan(40);
      },
    );
  });

  // The step that removes control characters from a cell may not be the
  // only way a header reaches this function. A character that XML does not
  // allow would make the whole picture unreadable.
  it("leaves characters that a picture cannot hold out of the title", () => {
    const $ = drawingOf("Ma\u0001rk\u001b", [1, 2]);

    expect($("text.title").text()).toBe("Mark");
  });

  // A number without a unit is half a statement: 2.09 what? 10,518 what?
  describe("says what the values are measured in", () => {
    it.each([
      ["Mark", "m", "Mark (m)"],
      ["Time", "seconds", "Time (seconds)"],
      ["Budget", "US$", "Budget (US$)"],
    ])("adds the unit to the title: %j in %j → %j", (header, unit, title) => {
      expect(drawingOf(header, [1, 2], unit)("text.title").text()).toBe(title);
    });

    // Many headers already say it: "Length (km)", "Height m".
    it.each([
      ["Length (km)", "km"],
      ["Height m", "m"],
      ["Change in %", "%"],
      ["Revenue USD (in billions)", "USD"],
    ])("does not repeat a unit the header already names: %j", (header, unit) => {
      expect(drawingOf(header, [1, 2], unit)("text.title").text()).toBe(header);
    });
  });
});
