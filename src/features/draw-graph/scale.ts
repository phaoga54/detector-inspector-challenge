import { LABEL_CHARACTER_WIDTH, LABEL_GAP, NARROWEST_LEFT_MARGIN, PLOT } from "./layout";

// About how many labelled levels the value axis has. Rounding the levels
// may add one or two; more would crowd a picture of this size.
const VALUE_LABELS = 5;

// Arithmetic on decimals is a hair off: 1.4 / 0.2 comes out just under 7.
// This much is forgiven before a value counts as past a level.
const ROUNDING_SLACK = 1e-9;

// The most decimals a label is written with. JavaScript numbers carry about
// fifteen meaningful digits; the limit keeps a label on the picture.
const MOST_DECIMALS = 12;

/** Where a row and a value fall inside the plot. */
export interface Scale {
  /** The values of the labelled levels, top first. */
  levels: number[];
  /** How far apart the levels are; 0 when all values are the same. */
  step: number;
  /** The labels of the levels, in the same order. */
  labels: string[];
  /** Where the plot begins, to the right of the longest label. */
  left: number;
  xOf(row: number): number;
  yOf(value: number): number;
}

/**
 * Works out where rows and values fall inside the plot.
 *
 * Rows run from left to right in the order of the table. The value axis
 * runs between two round levels, the nearest ones that enclose every value,
 * so the graph uses the height of the plot whatever the size of the numbers.
 */
export function scaleFor(values: (number | null)[]): Scale {
  // Not Math.min(...values): spreading a very long column into arguments
  // overflows the call stack.
  let lowest = Infinity;
  let highest = -Infinity;
  for (const value of values) {
    if (value === null) continue;
    if (value < lowest) lowest = value;
    if (value > highest) highest = value;
  }

  const step = roundStep((highest - lowest) / (VALUE_LABELS - 1));
  // With equal values there is no step: one level, at the value itself.
  const bottom = step === 0 ? lowest : Math.floor(lowest / step + ROUNDING_SLACK) * step;
  const top = step === 0 ? highest : Math.ceil(highest / step - ROUNDING_SLACK) * step;
  const levelCount = step === 0 ? 1 : Math.round((top - bottom) / step) + 1;

  const levels = Array.from({ length: levelCount }, (_, index) => top - index * step);
  const decimals = decimalsToTellApart(step);
  const labels = levels.map((level) => formatValue(level, decimals));
  const left = leftEdgeFor(labels);

  return {
    levels,
    step,
    labels,
    left,
    // With one row there is no distance between rows, and with equal values
    // there is no distance between heights. Dividing by that zero would
    // place nothing, so such a column is drawn in the middle instead.
    xOf: (row) =>
      rounded(
        values.length === 1
          ? (left + PLOT.right) / 2
          : left + (row * (PLOT.right - left)) / (values.length - 1),
      ),
    // SVG counts y from the top, so a larger value gets a smaller y.
    yOf: (value) =>
      rounded(
        top === bottom
          ? (PLOT.top + PLOT.bottom) / 2
          : PLOT.bottom - ((value - bottom) * (PLOT.bottom - PLOT.top)) / (top - bottom),
      ),
  };
}

/**
 * Rounds a distance up to the next 1, 2, 2.5 or 5 times a power of ten:
 * 0.1575 becomes 0.2, and 2,057,750,000 becomes 2,500,000,000. Levels that
 * far apart fall on numbers a reader can take in at a glance.
 */
function roundStep(distance: number): number {
  if (!(distance > 0)) return 0;
  const powerOfTen = 10 ** Math.floor(Math.log10(distance));
  const multiple = [1, 2, 2.5, 5, 10].find((m) => m * powerOfTen >= distance * (1 - ROUNDING_SLACK));
  return (multiple ?? 10) * powerOfTen;
}

/**
 * Finds where the plot can begin so that the longest value label fits to
 * its left. "10,000,000,000" needs more room than "2.2".
 */
function leftEdgeFor(labels: string[]): number {
  const longest = Math.max(...labels.map((label) => label.length));
  return Math.max(NARROWEST_LEFT_MARGIN, longest * LABEL_CHARACTER_WIDTH + LABEL_GAP);
}

/**
 * How many decimals a label needs so that two levels this far apart do not
 * read the same: none for a step of 500, two for a step of 0.16, six for a
 * step of 0.0000025.
 */
function decimalsToTellApart(step: number): number {
  if (!(step > 0)) return MOST_DECIMALS;
  // One decimal more than the first digit of the step that is not zero.
  const needed = Math.ceil(-Math.log10(step)) + 1;
  return Math.min(Math.max(needed, 0), MOST_DECIMALS);
}

// "8,232,000,000". Zeros at the end of the decimals are left off.
function formatValue(value: number, decimals: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

// Three decimals are finer than a pixel and keep the file short.
function rounded(coordinate: number): number {
  return Math.round(coordinate * 1000) / 1000;
}
