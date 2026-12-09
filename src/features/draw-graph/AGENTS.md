# draw-graph

Draws a column as a line graph.

- **In:** a `NumericColumn`. **Out:** the picture as an SVG string.
- **Public:** `drawGraph(column)` from `index.ts`.

## Files

| File | Its one job |
| --- | --- |
| `draw-graph.ts` | Puts the parts of the picture together; the title |
| `layout.ts` | The size of the picture, margins and colours |
| `scale.ts` | Where a row and a value fall; the round levels and their labels |
| `axes.ts` | The level lines, the value labels, the row labels |
| `line.ts` | Which points a line may join (it breaks at a gap) |
| `xml.ts` | Makes text from a web page safe to write into SVG |

## Rules of this folder

- The output is SVG text, on purpose: a test reads it back and checks
  where each point is. Do not draw to a canvas or return an image here;
  turning SVG into PNG is `save-image`.
- Every element a test needs has a `class`: `title`, `point`, `line`,
  `grid`, `value-label`, `row-label`, `row-axis-title`. Keep them.
- Any text that comes from the page goes through `escapeXml`.
- Do not use `Math.min(...values)`: a very long column overflows the call
  stack. Loop.
- A `null` value draws no point and breaks the line. Never join across it.

## Testing

Tests parse the SVG with cheerio in XML mode and compare positions
("a larger value is higher up"), not exact pixels, unless the pixel is the
point of the test.
